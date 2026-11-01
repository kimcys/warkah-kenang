import { env } from "cloudflare:test";
import { afterEach, describe, expect, it } from "vitest";
import { PACKAGES } from "../../shared/packages";
import { createApp } from "../src/index";
import { grantPackage } from "../src/lib/entitlements";
import { FakeProvider } from "../src/lib/payments/fake";
import { harness, uniq } from "./helpers";

class StrictFake extends FakeProvider {
  override readonly allowTest = false;
}

type H = ReturnType<typeof harness>;
const originalPenuhPrice = PACKAGES.penuh.priceSen;
afterEach(() => void (PACKAGES.penuh.priceSen = originalPenuhPrice));

async function setup(h: H) {
  const cookie = await h.signIn(`pay-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana" }, cookie));
  return { cookie, wedding };
}
const checkout = (h: H, cookie: string, weddingId: string, pkg: string) => h.call("POST", "/api/billing/checkout", { weddingId, package: pkg }, cookie);
const webhook = (h: H, body: object) => h.call("POST", "/api/billing/webhook/fake", body);
const paid = (order: { id: string; amountSen: number }, extra: object = {}) => ({ orderId: order.id, status: "paid", amountSen: order.amountSen, ...extra });
const entitlementOf = (id: string) => env.DB.prepare("SELECT package, access_days, photo_cap FROM entitlements WHERE wedding_id = ?").bind(id).first<any>();

describe("checkout", () => {
  it("requires sign-in, ownership and a valid body", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    expect((await checkout(h, "", wedding.id, "foto")).status).toBe(401);
    const stranger = await h.signIn(`s-${uniq()}@example.com`);
    expect((await checkout(h, stranger, wedding.id, "foto")).status).toBe(404);
    expect((await checkout(h, cookie, wedding.id, "gold")).status).toBe(400);
    expect((await h.call("POST", "/api/billing/checkout", { weddingId: wedding.id, package: "foto", amountSen: 1 }, cookie)).status).toBe(400);
  });

  it("charges the list price from preview and sends the provider our own callback URL", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    const res = await checkout(h, cookie, wedding.id, "foto");
    expect(res.status).toBe(201);
    const body = await h.json(res);
    expect(body.order).toMatchObject({ package: "foto", amountSen: 7900, status: "pending", currency: "MYR" });
    expect(body.checkoutUrl).toContain("fake-pay.invalid");
    const call = (h.payments as FakeProvider).calls[0];
    expect(call.callbackUrl).toBe(`${env.PUBLIC_ORIGIN}/api/billing/webhook/fake`);
    expect(call.amountSen).toBe(7900);
    expect(call.email).toMatch(/^pay-/);
  });

  it("reuses the unpaid checkout instead of creating another", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    const a = await h.json(await checkout(h, cookie, wedding.id, "foto"));
    const second = await checkout(h, cookie, wedding.id, "foto");
    expect(second.status).toBe(200);
    const b = await h.json(second);
    expect(b.reused).toBe(true);
    expect(b.order.id).toBe(a.order.id);
    expect((h.payments as FakeProvider).calls).toHaveLength(1);
  });

  it("never leaves two payable checkouts after simultaneous clicks", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    const results = await Promise.all([1, 2, 3, 4].map(() => checkout(h, cookie, wedding.id, "foto")));
    for (const r of results) expect([200, 201, 409]).toContain(r.status);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE wedding_id = ? AND status = 'pending'").bind(wedding.id).first<{ n: number }>();
    expect(n?.n).toBe(1);
  });

  it("replaces an unpaid checkout older than 24 hours", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    const a = await h.json(await checkout(h, cookie, wedding.id, "foto"));
    h.clock.now += 25 * 3_600_000;
    const b = await h.json(await checkout(h, cookie, wedding.id, "foto"));
    expect(b.order.id).not.toBe(a.order.id);
    const old = await env.DB.prepare("SELECT status FROM orders WHERE id = ?").bind(a.order.id).first<any>();
    expect(old.status).toBe("expired");
  });

  it("will not sell an unpriced package, or one the wedding already has", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    PACKAGES.penuh.priceSen = null;
    const res = await checkout(h, cookie, wedding.id, "penuh");
    expect(res.status).toBe(400);
    expect(await h.json(res)).toEqual({ error: "not_for_sale" });
    expect((await checkout(h, cookie, wedding.id, "preview")).status).toBe(400);
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    const again = await checkout(h, cookie, wedding.id, "foto");
    expect(again.status).toBe(409);
    expect(await h.json(again)).toEqual({ error: "not_an_upgrade" });
  });

  it("charges only the difference when upgrading", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    const body = await h.json(await checkout(h, cookie, wedding.id, "penuh"));
    expect(body.order.amountSen).toBe(14900 - 7900);
  });

  it("marks the order failed and lets the user retry when the provider is down", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    const provider = h.payments as FakeProvider;
    const real = provider.createCheckout.bind(provider);
    provider.createCheckout = async () => { throw new Error("down"); };
    const res = await checkout(h, cookie, wedding.id, "foto");
    expect(res.status).toBe(502);
    expect(await h.json(res)).toEqual({ error: "payment_failed" });
    provider.createCheckout = real;
    expect((await checkout(h, cookie, wedding.id, "foto")).status).toBe(201);
  });

  it("fails closed without payment credentials and creates no order", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    const real = createApp({ email: () => ({ send: async () => ({ id: null }) }), now: () => h.clock.now });
    const res = await real.request("https://kenang.test/api/billing/checkout", { method: "POST", headers: { "Content-Type": "application/json", Cookie: cookie }, body: JSON.stringify({ weddingId: wedding.id, package: "foto" }) }, env);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "payment_not_configured" });
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE wedding_id = ?").bind(wedding.id).first<{ n: number }>();
    expect(n?.n).toBe(0);
  });
});

describe("payment webhook", () => {
  async function ordered(h: H) {
    const { cookie, wedding } = await setup(h);
    const { order } = await h.json(await checkout(h, cookie, wedding.id, "foto"));
    return { cookie, wedding, order };
  }

  it("grants the package once the payment is confirmed", async () => {
    const h = harness();
    const { cookie, wedding, order } = await ordered(h);
    expect((await entitlementOf(wedding.id)).package).toBe("preview");
    const res = await webhook(h, paid(order));
    expect(res.status).toBe(200);
    expect(await h.json(res)).toEqual({ ok: true, result: "granted" });
    expect(await entitlementOf(wedding.id)).toEqual({ package: "foto", access_days: 14, photo_cap: null });
    const billing = await h.json(await h.call("GET", `/api/billing/weddings/${wedding.id}`, undefined, cookie));
    expect(billing.pendingPayment).toBeNull();
    expect(billing.orders[0]).toMatchObject({ status: "paid" });
    expect(billing.entitlement.package).toBe("foto");
  });

  it("ignores a redelivered callback", async () => {
    const h = harness();
    const { wedding, order } = await ordered(h);
    await webhook(h, paid(order));
    const before = await env.DB.prepare("SELECT paid_at FROM orders WHERE id = ?").bind(order.id).first<any>();
    h.clock.now += 5000;
    const again = await h.json(await webhook(h, paid(order)));
    expect(again.result).toBe("duplicate");
    const after = await env.DB.prepare("SELECT paid_at FROM orders WHERE id = ?").bind(order.id).first<any>();
    expect(after.paid_at).toBe(before.paid_at);
    const events = await env.DB.prepare("SELECT COUNT(*) AS n FROM payment_events WHERE order_id = ?").bind(order.id).first<{ n: number }>();
    expect(events?.n).toBe(1);
    expect((await entitlementOf(wedding.id)).package).toBe("foto");
  });

  it("does not grant when the paid amount is wrong, and leaves a note", async () => {
    const h = harness();
    const { wedding, order } = await ordered(h);
    const res = await h.json(await webhook(h, paid(order, { amountSen: 100 })));
    expect(res.result).toBe("amount_mismatch");
    expect((await entitlementOf(wedding.id)).package).toBe("preview");
    const row = await env.DB.prepare("SELECT status, note FROM orders WHERE id = ?").bind(order.id).first<any>();
    expect(row.status).toBe("pending");
    expect(row.note).toMatch(/^amount_mismatch/);
  });

  it("does not grant on a different currency", async () => {
    const h = harness();
    const { wedding, order } = await ordered(h);
    expect((await h.json(await webhook(h, paid(order, { currency: "USD" })))).result).toBe("amount_mismatch");
    expect((await entitlementOf(wedding.id)).package).toBe("preview");
  });

  it("rejects test-mode payments when the provider does not allow them", async () => {
    const h = harness({ payments: new StrictFake() });
    const { cookie, wedding } = await setup(h);
    const { order } = await h.json(await checkout(h, cookie, wedding.id, "foto"));
    const res = await h.call("POST", "/api/billing/webhook/fake", paid(order, { isTest: true }));
    expect((await h.json(res)).result).toBe("test_rejected");
    expect((await entitlementOf(wedding.id)).package).toBe("preview");
    const live = await h.call("POST", "/api/billing/webhook/fake", paid(order, { isTest: false, eventId: "live-1" }));
    expect((await h.json(live)).result).toBe("granted");
  });

  it("acknowledges a payment for an order it has never seen", async () => {
    const h = harness();
    const res = await webhook(h, { orderId: crypto.randomUUID(), status: "paid", amountSen: 7900 });
    expect(res.status).toBe(200);
    expect((await h.json(res)).result).toBe("unknown_order");
  });

  it("still honours a payment that arrives after the checkout expired", async () => {
    const h = harness();
    const { cookie, wedding, order } = await ordered(h);
    h.clock.now += 25 * 3_600_000;
    await checkout(h, cookie, wedding.id, "foto"); // expires the first order
    const res = await h.json(await webhook(h, paid(order)));
    expect(res.result).toBe("granted");
    expect((await entitlementOf(wedding.id)).package).toBe("foto");
  });

  it("never downgrades a wedding that already has a higher package", async () => {
    const h = harness();
    const { wedding, order } = await ordered(h);
    await grantPackage(env.DB, wedding.id, "penuh", h.clock.now);
    const res = await h.json(await webhook(h, paid(order)));
    expect(res.result).toBe("no_upgrade");
    expect((await entitlementOf(wedding.id)).package).toBe("penuh");
    const row = await env.DB.prepare("SELECT status, note FROM orders WHERE id = ?").bind(order.id).first<any>();
    expect(row).toMatchObject({ status: "paid" });
    expect(row.note).toMatch(/paid_but_no_upgrade/);
  });

  it("marks failed and refunded orders without touching the package", async () => {
    const h = harness();
    const { wedding, order } = await ordered(h);
    expect((await h.json(await webhook(h, { orderId: order.id, status: "failed" }))).result).toBe("failed");
    expect((await env.DB.prepare("SELECT status FROM orders WHERE id = ?").bind(order.id).first<any>()).status).toBe("failed");

    const h2 = harness();
    const second = await ordered(h2);
    await webhook(h2, paid(second.order));
    const res = await h2.json(await webhook(h2, { orderId: second.order.id, status: "refunded" }));
    expect(res.result).toBe("refunded");
    const row = await env.DB.prepare("SELECT status, note FROM orders WHERE id = ?").bind(second.order.id).first<any>();
    expect(row).toEqual({ status: "refunded", note: "refund_needs_review" });
    expect((await entitlementOf(second.wedding.id)).package).toBe("foto");
    expect((await entitlementOf(wedding.id)).package).toBe("preview");
  });

  it("answers 401 for an unauthenticated callback, 404 for another provider, 502 when the provider is unreachable", async () => {
    const h = harness();
    expect((await h.call("POST", "/api/billing/webhook/fake", { nonsense: true })).status).toBe(401);
    expect((await h.call("POST", "/api/billing/webhook/chip", {})).status).toBe(404);
    (h.payments as FakeProvider).verifyWebhook = async () => { throw new Error("network"); };
    expect((await h.call("POST", "/api/billing/webhook/fake", {})).status).toBe(502);
  });

  it("lets only the owner see billing, and shows an unpaid checkout as pending", async () => {
    const h = harness();
    const { cookie, wedding } = await ordered(h);
    const stranger = await h.signIn(`x-${uniq()}@example.com`);
    expect((await h.call("GET", `/api/billing/weddings/${wedding.id}`, undefined, stranger)).status).toBe(404);
    const mine = await h.json(await h.call("GET", `/api/billing/weddings/${wedding.id}`, undefined, cookie));
    expect(mine.pendingPayment).toMatchObject({ package: "foto", amountSen: 7900, status: "pending" });
    expect(mine.pendingPayment.checkoutUrl).toContain("fake-pay.invalid");
  });
});

describe("offers", () => {
  const offerOf = (b: any, pkg: string) => b.offers.find((o: any) => o.package === pkg);

  it("lists what a free wedding can buy, with exact amounts and what each includes", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    const b = await h.json(await h.call("GET", `/api/billing/weddings/${wedding.id}`, undefined, cookie));
    expect(b.offers.map((o: any) => o.package)).toEqual(["foto", "penuh"]);
    expect(offerOf(b, "foto")).toMatchObject({ label: "Warkah Satu Majlis", listPriceSen: 7900, amountSen: 7900, eventSlots: 1, photoCap: null, videoMaxSeconds: 15, accessDays: 14, flags: { video: true, boomerang: true, zip: true } });
    expect(offerOf(b, "penuh")).toMatchObject({ label: "Warkah Dua Majlis", listPriceSen: 14900, amountSen: 14900, eventSlots: 2, flags: { video: true, boomerang: true, zip: true, strip3: true, reel: true } });
  });

  it("charges only the difference for the higher package once the mid one is owned, and offers nothing at the top", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    const mid = await h.json(await h.call("GET", `/api/billing/weddings/${wedding.id}`, undefined, cookie));
    expect(mid.offers.map((o: any) => o.package)).toEqual(["penuh"]);
    expect(offerOf(mid, "penuh")).toMatchObject({ listPriceSen: 14900, amountSen: 7000 });
    await grantPackage(env.DB, wedding.id, "penuh", h.clock.now);
    expect((await h.json(await h.call("GET", `/api/billing/weddings/${wedding.id}`, undefined, cookie))).offers).toEqual([]);
  });

  it("does not offer a package that is not for sale, and the offered amount is the one checkout charges", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    PACKAGES.penuh.priceSen = null;
    expect((await h.json(await h.call("GET", `/api/billing/weddings/${wedding.id}`, undefined, cookie))).offers.map((o: any) => o.package)).toEqual(["foto"]);
    PACKAGES.penuh.priceSen = originalPenuhPrice;
    const b = await h.json(await h.call("GET", `/api/billing/weddings/${wedding.id}`, undefined, cookie));
    for (const o of b.offers) {
      const fresh = harness();
      const w = await setup(fresh);
      const { order } = await fresh.json(await checkout(fresh, w.cookie, w.wedding.id, o.package));
      expect(order.amountSen, o.package).toBe(o.amountSen);
    }
  });
});

describe("order lookup (where the payment provider sends the couple back to)", () => {
  it("shows the owner their order, with its wedding and the package they have now", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    const { order } = await h.json(await checkout(h, cookie, wedding.id, "foto"));
    const pending = await h.json(await h.call("GET", `/api/billing/orders/${order.id}`, undefined, cookie));
    expect(pending.order).toMatchObject({ id: order.id, weddingId: wedding.id, package: "foto", status: "pending", amountSen: 7900 });
    expect(pending.order.checkoutUrl).toContain("fake-pay.invalid");
    expect(pending.entitlement.package).toBe("preview");

    await webhook(h, paid(order));
    const done = await h.json(await h.call("GET", `/api/billing/orders/${order.id}`, undefined, cookie));
    expect(done.order.status).toBe("paid");
    expect(done.order.checkoutUrl).toBeUndefined(); // only an unpaid order carries a payment link
    expect(done.entitlement).toMatchObject({ package: "foto", accessDays: 14 });
  });

  it("answers 404 to anyone else, to an unknown id, and 401 when signed out", async () => {
    const h = harness();
    const { cookie, wedding } = await setup(h);
    const { order } = await h.json(await checkout(h, cookie, wedding.id, "foto"));
    const stranger = await h.signIn(`o-${uniq()}@example.com`);
    expect((await h.call("GET", `/api/billing/orders/${order.id}`, undefined, stranger)).status).toBe(404);
    expect((await h.call("GET", "/api/billing/orders/nope", undefined, cookie)).status).toBe(404);
    expect((await h.call("GET", `/api/billing/orders/${order.id}`)).status).toBe(401);
  });
});
