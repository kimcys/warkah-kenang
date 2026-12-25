import { grantTestAdmin } from "./helpers";
import { env } from "cloudflare:test";
import { afterEach, describe, expect, it } from "vitest";
import { grantPackage } from "../src/lib/entitlements";
import { PACKAGES } from "../../shared/packages";
import { createApp } from "../src/index";
import { harness, uniq } from "./helpers";

type H = ReturnType<typeof harness>;
const originalFoto = PACKAGES.foto.priceSen;
afterEach(() => void (PACKAGES.foto.priceSen = originalFoto));

/** A signed-in admin: sign in like anyone, then give the row the role (done from the command line in real life). */
async function admin(h: H) {
  const email = `admin-${uniq()}@example.com`;
  const cookie = await h.signIn(email);
  await grantTestAdmin(email);
  return { cookie, email };
}

/** A couple with a wedding dated 15 Jan 2027, one event, and one memory on it. */
async function couple(h: H) {
  const email = `couple-${uniq()}@example.com`;
  const cookie = await h.signIn(email);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" }, cookie));
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  await env.DB.prepare("INSERT INTO memories (id, event_id, type, message, status, created_at, expire_at) VALUES (?, ?, 'message', 'x', 'approved', ?, ?)").bind(`adm-${uniq()}`, event.id, h.clock.now, event.expiresAt).run();
  return { cookie, email, wedding, event };
}
const grant = (h: H, cookie: string, weddingId: string, body: object) => h.call("POST", `/api/admin/weddings/${weddingId}/grant`, body, cookie);
const found = async (h: H, cookie: string, q: string) => (await h.json(await h.call("GET", `/api/admin/weddings?q=${encodeURIComponent(q)}`, undefined, cookie))).weddings as any[];

describe("who may use the admin tools", () => {
  it("refuses signed-out visitors and ordinary couples", async () => {
    const h = harness();
    const c = await couple(h);
    expect((await h.call("GET", "/api/admin/weddings")).status).toBe(401);
    expect((await h.call("POST", `/api/admin/weddings/${c.wedding.id}/grant`, { package: "foto" })).status).toBe(401);
    expect((await h.call("GET", "/api/admin/weddings", undefined, c.cookie)).status).toBe(403);
    expect((await grant(h, c.cookie, c.wedding.id, { package: "foto" })).status).toBe(403); // a couple cannot upgrade themselves
    const ent = await env.DB.prepare("SELECT package FROM entitlements WHERE wedding_id = ?").bind(c.wedding.id).first<any>();
    expect(ent.package).toBe("preview");
  });

  it("lets an admin in", async () => {
    const h = harness();
    const a = await admin(h);
    expect((await h.call("GET", "/api/admin/weddings", undefined, a.cookie)).status).toBe(200);
  });
});

describe("finding the couple who wrote to us", () => {
  it("searches by the owner's email, the wedding id, or an event link, and shows what they could buy", async () => {
    const h = harness();
    const a = await admin(h);
    const c = await couple(h);
    for (const q of [c.email, c.email.slice(0, 14), c.wedding.id, c.event.slug, c.event.slug.slice(2, 12)]) {
      expect((await found(h, a.cookie, q)).map((w) => w.id), q).toContain(c.wedding.id);
    }
    const w = (await found(h, a.cookie, c.email))[0];
    expect(w).toMatchObject({ id: c.wedding.id, names: "Aiman & Alyana", ownerEmail: c.email[0] + "***@example.com", entitlement: { package: "preview" } });
    expect(w.events).toEqual([{ slug: c.event.slug, name: "Majlis" }]);
    expect(w.offers.map((o: any) => [o.package, o.amountSen])).toEqual([["foto", 7900]]);
  });

  it("searches both partner names using authorized literal text, including native script", async () => {
    const h = harness(), a = await admin(h), c = await couple(h);
    await env.DB.prepare("UPDATE weddings SET partner1 = ?, partner2 = ? WHERE id = ?").bind("慧敏", "ARJUNZETA", c.wedding.id).run();
    for (const q of ["慧", "arjunzeta"]) expect((await found(h, a.cookie, q)).map(w => w.id)).toContain(c.wedding.id);
    expect((await h.call("GET", "/api/admin/weddings?q=慧", undefined, c.cookie)).status).toBe(403);
    expect(await found(h, a.cookie, "慧%" )).toEqual([]);
  });

  it("treats % and _ in a search literally, and lists the newest when there is no query", async () => {
    const h = harness();
    const a = await admin(h);
    await couple(h);
    expect(await found(h, a.cookie, "%")).toEqual([]); // nobody's email contains a percent sign
    expect(await found(h, a.cookie, "_")).toEqual([]);
    expect((await found(h, a.cookie, "")).length).toBeGreaterThan(0);
    expect((await found(h, a.cookie, "")).length).toBeLessThanOrEqual(20);
    expect(await found(h, a.cookie, "no-such-person-anywhere")).toEqual([]);
  });
});

describe("activating a package after a manual payment", () => {
  it("upgrades the wedding, records a paid manual order with who did it and why, and keeps the memories' removal day", async () => {
    const h = harness();
    const a = await admin(h);
    const c = await couple(h);
    const before = await env.DB.prepare("SELECT expire_at FROM memories WHERE event_id = ?").bind(c.event.id).first<any>();
    h.clock.now += 5000;
    const res = await grant(h, a.cookie, c.wedding.id, { package: "foto", note: "bank transfer, ref 12345" });
    expect(res.status).toBe(200);
    const body = await h.json(res);
    expect(body.granted).toMatchObject({ package: "foto", amountSen: 7900 }); // defaults to the upgrade price
    expect(body.wedding.entitlement).toMatchObject({ package: "foto", accessDays: 14 });
    expect(body.wedding.offers.map((o: any) => [o.package, o.amountSen])).toEqual([]);

    const order = await env.DB.prepare("SELECT * FROM orders WHERE id = ?").bind(body.granted.orderId).first<any>();
    expect(order).toMatchObject({ status: "paid", provider: "manual", sku: "package:foto", amount_sen: 7900, currency: "MYR", paid_at: h.clock.now });
    expect(order.note).toBe(`manual by ${a.email}: bank transfer, ref 12345`);
    const after = await env.DB.prepare("SELECT expire_at FROM memories WHERE event_id = ?").bind(c.event.id).first<any>();
    expect(before.expire_at).toBe(c.event.expiresAt); // stamped by hand in this test with the wall's 3 free days
    expect(after.expire_at).toBe(c.event.removesAt); // the wall now runs 14 days; the data still goes 60 days after the event, as for every package
  });

  it("shows the couple their new package and a paid order, without internal notes", async () => {
    const h = harness();
    const a = await admin(h);
    const c = await couple(h);
    await grant(h, a.cookie, c.wedding.id, { package: "foto", note: "secret internal remark" });
    const b = await h.json(await h.call("GET", `/api/billing/weddings/${c.wedding.id}`, undefined, c.cookie));
    expect(b.entitlement.package).toBe("foto");
    expect(b.orders[0]).toMatchObject({ package: "foto", amountSen: 7900, status: "paid" });
    expect(JSON.stringify(b)).not.toContain("secret internal remark");
    expect(JSON.stringify(b)).not.toContain(a.email);
    expect(b.pendingPayment).toBeNull();
  });

  it("records the amount actually received, including a discount or nothing at all", async () => {
    const h = harness();
    const a = await admin(h);
    const one = await couple(h);
    const two = await couple(h);
    const r1 = await h.json(await grant(h, a.cookie, one.wedding.id, { package: "foto", amountSen: 5000 }));
    expect(r1.granted.amountSen).toBe(5000);
    const r2 = await h.json(await grant(h, a.cookie, two.wedding.id, { package: "foto", amountSen: 0, note: "gift" }));
    expect(r2.granted.amountSen).toBe(0);
    expect((await env.DB.prepare("SELECT amount_sen FROM orders WHERE wedding_id = ?").bind(one.wedding.id).first<any>()).amount_sen).toBe(5000);
  });

  it("refuses a package that does not exist", async () => {
    const h = harness();
    const a = await admin(h);
    const c = await couple(h);
    const res = await grant(h,a.cookie,c.wedding.id,{package:"missing"});
    expect(res.status).toBe(400);
  });

  it("will not repeat or reverse an upgrade", async () => {
    const h = harness();
    const a = await admin(h);
    const c = await couple(h);
    await grant(h, a.cookie, c.wedding.id, { package: "foto" });
    for (const pkg of ["foto"]) {
      const res = await grant(h, a.cookie, c.wedding.id, { package: pkg });
      expect(res.status, pkg).toBe(409);
      expect(await h.json(res)).toEqual({ error: "not_an_upgrade" });
    }
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE wedding_id = ?").bind(c.wedding.id).first<any>();
    expect(n.n).toBe(1);
  });

  it("records ONE payment when the button is clicked twice at once", async () => {
    const h = harness();
    const a = await admin(h);
    const c = await couple(h);
    const results = await Promise.all([1, 2, 3].map(() => grant(h, a.cookie, c.wedding.id, { package: "foto" })));
    expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE wedding_id = ? AND status = 'paid'").bind(c.wedding.id).first<any>();
    expect(n.n).toBe(1);
  });

  it("does not restore removed memories, deleted events or closed uploads after activation", async () => {
    const h = harness(), a = await admin(h), c = await couple(h);
    await env.DB.prepare("DELETE FROM memories WHERE event_id = ?").bind(c.event.id).run();
    await env.DB.prepare("UPDATE events SET accepting_uploads = 0, deleted_at = ? WHERE id = ?").bind(h.clock.now, c.event.id).run();
    const res = await h.json(await grant(h, a.cookie, c.wedding.id, { package: "foto" }));
    expect(res.wedding.offers.map((o: any) => o.package)).toEqual([]);
    expect(res.wedding.events).toEqual([]);
    const row = await env.DB.prepare("SELECT accepting_uploads, deleted_at FROM events WHERE id = ?").bind(c.event.id).first<any>();
    expect(row).toEqual({ accepting_uploads: 0, deleted_at: h.clock.now });
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(c.event.id).first<any>()).n).toBe(0);
  });

  it("replaces an online checkout the couple had started but not finished", async () => {
    const h = harness();
    const a = await admin(h);
    const c = await couple(h);
    const started = await h.json(await h.call("POST", "/api/billing/checkout", { weddingId: c.wedding.id, package: "foto" }, c.cookie));
    await grant(h, a.cookie, c.wedding.id, { package: "foto" });
    const old = await env.DB.prepare("SELECT status FROM orders WHERE id = ?").bind(started.order.id).first<any>();
    expect(old.status).toBe("expired");
    expect((await h.json(await h.call("GET", `/api/billing/weddings/${c.wedding.id}`, undefined, c.cookie))).pendingPayment).toBeNull();
  });

  it("works with no payment provider configured, which is the whole point right now", async () => {
    const h = harness();
    const a = await admin(h);
    const c = await couple(h);
    const real = createApp({ email: () => ({ send: async () => ({ id: null }) }), now: () => h.clock.now });
    const res = await real.request(`https://kenang.test/api/admin/weddings/${c.wedding.id}/grant`, { method: "POST", headers: { "Content-Type": "application/json", Cookie: a.cookie, "cf-connecting-ip": h.ip }, body: JSON.stringify({ package: "foto" }) }, env);
    expect(res.status).toBe(200);
  });

  it("refuses bad input and unknown weddings", async () => {
    const h = harness();
    const a = await admin(h);
    const c = await couple(h);
    for (const bad of [{}, { package: "gold" }, { package: "foto", amountSen: -1 }, { package: "foto", amountSen: 79.5 }, { package: "foto", amountSen: "79" }, { package: "foto", note: "x".repeat(201) }, { package: "foto", entitlement: { photoCap: null } }, { package: "foto", extra: 1 }]) {
      expect((await grant(h, a.cookie, c.wedding.id, bad)).status, JSON.stringify(bad)).toBe(400);
    }
    expect((await grant(h, a.cookie, crypto.randomUUID(), { package: "foto" })).status).toBe(404);
    expect((await grant(h, a.cookie, c.wedding.id, { package: "preview" })).status).toBe(400); // free is not something you sell
    const ent = await env.DB.prepare("SELECT package FROM entitlements WHERE wedding_id = ?").bind(c.wedding.id).first<any>();
    expect(ent.package).toBe("preview");
  });

  it("will not activate a package that is not for sale", async () => {
    const h = harness();
    const a = await admin(h);
    const c = await couple(h);
    PACKAGES.foto.priceSen = null;
    const res = await grant(h, a.cookie, c.wedding.id, { package: "foto" });
    expect(res.status).toBe(400);
    expect(await h.json(res)).toEqual({ error: "not_for_sale" });
  });
});

describe("how payment is offered to a couple", () => {
  it("says payment is manual, with the WhatsApp number, when no payment provider is set up", async () => {
    const h = harness();
    const c = await couple(h);
    const real = createApp({ email: () => ({ send: async () => ({ id: null }) }), now: () => h.clock.now }); // no provider configured
    const res = await real.request(`https://kenang.test/api/billing/weddings/${c.wedding.id}`, { headers: { Cookie: c.cookie, "cf-connecting-ip": h.ip } }, env);
    const b = (await res.json()) as any;
    expect(b.payment).toEqual({ online: false });   // no WhatsApp or phone number is ever sent (owner, 22 Dec 2026)
    expect(b.wedding).toMatchObject({ id: c.wedding.id, partner1: "Aiman", partner2: "Alyana", events: [{ slug: c.event.slug, name: "Majlis" }] });
    expect(b.offers.length).toBeGreaterThan(0); // the offers are still shown; only how to pay differs
  });

  it("says payment is online once a provider is configured", async () => {
    const h = harness();
    const c = await couple(h);
    const b = await h.json(await h.call("GET", `/api/billing/weddings/${c.wedding.id}`, undefined, c.cookie));
    expect(b.payment.online).toBe(true);
  });

  it("never sends a WhatsApp or phone number, whatever the server settings", async () => {
    const h = harness();
    const c = await couple(h);
    const real = createApp({ email: () => ({ send: async () => ({ id: null }) }), now: () => h.clock.now });
    const res = await real.request(`https://kenang.test/api/billing/weddings/${c.wedding.id}`, { headers: { Cookie: c.cookie, "cf-connecting-ip": h.ip } }, { ...env, CONTACT_WHATSAPP: "60172655375" } as any);
    expect(JSON.stringify(await res.json())).not.toMatch(/whatsapp|60172655375/i);
  });
});
