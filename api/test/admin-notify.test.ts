import { env } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";
import { createApp } from "../src/index";
import type { EmailMessage } from "../src/lib/email";
import { FakeProvider } from "../src/lib/payments/fake";
import { harness, uniq } from "./helpers";

type H = ReturnType<typeof harness>;
const makeAdmin = (email: string) => env.DB.prepare("INSERT INTO users (id, email, role, created_at) VALUES (?, ?, 'admin', ?) ON CONFLICT(email) DO UPDATE SET role = 'admin'").bind(crypto.randomUUID(), email, 1).run();
const staff = (h: H) => h.sent.filter((m) => /Pendaftaran baharu|Mahu naik taraf|Bayaran diterima/.test(m.subject));
const register = (h: H, cookie: string, extra: object = {}) => h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-03-20", venue: "Dewan Seri", ...extra }, cookie);

describe("telling the admins about a new free sign-up", () => {
  it("emails every admin once, with the couple, their account, the date and a link to the admin page, and nobody else", async () => {
    const h = harness();
    const a1 = `adm1-${uniq()}@example.com`, a2 = `adm2-${uniq()}@example.com`;
    await makeAdmin(a1); await makeAdmin(a2);
    const owner = `couple-${uniq()}@example.com`;
    const cookie = await h.signIn(owner);
    const before = h.sent.length;
    const res = await register(h, cookie);
    expect(res.status).toBe(201);
    const mails = h.sent.slice(before) as EmailMessage[];
    const toAdmins = mails.filter((m) => [a1, a2].includes(m.to));
    expect(toAdmins.map((m) => m.to).sort()).toEqual([a1, a2].sort());
    expect(mails.some((m) => m.to === owner)).toBe(false); // the couple is not told
    const m = toAdmins[0];
    expect(m.subject).toBe("Pendaftaran baharu (percuma): Aiman & Alyana");
    for (const part of [m.text, m.html!]) {
      expect(part).not.toContain(owner);
      expect(part).toContain("c***@example.com");
      expect(part).toContain("20.03.2027");
      expect(part).toContain("Dewan Seri");
    }
    expect(m.text).toContain(`${env.PUBLIC_ORIGIN}/app/admin`);
    expect(m.tags).toEqual([{ name: "kind", value: "admin_new_wedding" }]);
  });

  it("escapes what the couple typed", async () => {
    const h = harness();
    await makeAdmin(`adm-${uniq()}@example.com`);
    const cookie = await h.signIn(`couple-${uniq()}@example.com`);
    await register(h, cookie, { partner1: "<script>x</script>", venue: "<b>y</b>" });
    const m = staff(h)[0];
    expect(m.html).not.toContain("<script>");
    expect(m.html).toContain("&lt;script&gt;");
    expect(m.subject).not.toMatch(/[\r\n]/);
  });

  it("still registers the couple when there is no admin account, or when the email fails", async () => {
    const quiet = harness();
    await env.DB.prepare("UPDATE users SET role = 'couple' WHERE role = 'admin'").run();
    const cookie = await quiet.signIn(`couple-${uniq()}@example.com`);
    expect((await register(quiet, cookie)).status).toBe(201);
    expect(staff(quiet)).toEqual([]);

    await makeAdmin(`adm-${uniq()}@example.com`);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const inbox: EmailMessage[] = [];
    const app = createApp({
      email: () => ({ send: async (m: EmailMessage) => { if (/Pendaftaran/.test(m.subject)) throw new Error("provider down"); inbox.push(m); return { id: "x" }; } }),
      payments: () => new FakeProvider(), now: () => 1_800_000_000_000
    });
    const call = (path: string, body: unknown, ck?: string) => app.request(`https://kenang.test${path}`, { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "10.9.9.9", ...(ck ? { Cookie: ck } : {}) }, body: JSON.stringify(body) }, env);
    const email = `flaky-${uniq()}@example.com`;
    await call("/api/auth/otp/request", { email });
    const code = inbox[inbox.length - 1].text.match(/\d{6}/)![0];
    const ck = ((await call("/api/auth/otp/verify", { email, code })).headers.get("set-cookie") ?? "").split(";")[0];
    expect((await call("/api/weddings", { partner1: "A", partner2: "B" }, ck)).status).toBe(201); // the staff email failed, the sign-up did not
  });

  it("is told only once per wedding even if the same notice is raised again", async () => {
    const h = harness();
    await makeAdmin(`adm-${uniq()}@example.com`);
    const cookie = await h.signIn(`couple-${uniq()}@example.com`);
    const { wedding } = await h.json(await register(h, cookie));
    const n = staff(h).length;
    const { notifyAdmins } = await import("../src/lib/admin-notify");
    await notifyAdmins(env, () => ({ send: async (m) => (h.sent.push(m as EmailMessage), { id: "again" }) }), { kind: "admin_new_wedding", ref: wedding.id, content: { subject: "Pendaftaran baharu (percuma): again", text: "x", html: "x" } }, 1);
    expect(staff(h)).toHaveLength(n);
  });
});

describe("telling the admins that someone wants to upgrade", () => {
  async function couple(h: H) {
    const cookie = await h.signIn(`up-${uniq()}@example.com`);
    const { wedding } = await h.json(await register(h, cookie));
    return { cookie, wedding };
  }
  const ask = (h: H, cookie: string, weddingId: string, pkg = "foto") => h.call("POST", "/api/billing/upgrade-request", { weddingId, package: pkg }, cookie);

  it("emails the admins once a day per wedding and package, however many times the button is tapped", async () => {
    const h = harness();
    await makeAdmin(`adm-${uniq()}@example.com`);
    const { cookie, wedding } = await couple(h);
    const before = staff(h).filter((m) => /Mahu naik taraf/.test(m.subject)).length;
    expect((await ask(h, cookie, wedding.id)).status).toBe(202);
    expect((await ask(h, cookie, wedding.id)).status).toBe(202);
    const mails = staff(h).filter((m) => /Mahu naik taraf/.test(m.subject));
    expect(mails.length - before).toBeGreaterThanOrEqual(1);
    const mine = mails.filter((m) => m.subject === "Mahu naik taraf: Aiman & Alyana");
    const perAdmin = new Map<string, number>();
    for (const m of mine) perAdmin.set(m.to, (perAdmin.get(m.to) ?? 0) + 1);
    expect([...perAdmin.values()].every((n) => n === 1)).toBe(true);
    expect(mine[0].text).toContain("Warkah Premium");
    expect(mine[0].text).toContain("RM79.00");
    h.clock.now += 24 * 3_600_000 + 1000; // the next day it can be raised again
    await ask(h, cookie, wedding.id);
    expect(staff(h).filter((m) => m.subject === "Mahu naik taraf: Aiman & Alyana").length).toBeGreaterThan(mine.length);
  });

  it("needs sign-in, ownership, and a real upgrade", async () => {
    const h = harness();
    const { cookie, wedding } = await couple(h);
    expect((await ask(h, "", wedding.id)).status).toBe(401);
    const stranger = await h.signIn(`s-${uniq()}@example.com`);
    expect((await ask(h, stranger, wedding.id)).status).toBe(404);
    expect((await ask(h, cookie, wedding.id, "gold")).status).toBe(400);
    expect((await ask(h, cookie, wedding.id, "preview")).status).toBe(400); // not for sale
    await env.DB.prepare("UPDATE entitlements SET package = 'foto' WHERE wedding_id = ?").bind(wedding.id).run();
    expect((await ask(h, cookie, wedding.id, "foto")).status).toBe(409); // already on it
  });
});

describe("telling the admins about an online payment", () => {
  it("emails who paid how much once the payment is confirmed, and not before or twice", async () => {
    const h = harness();
    await makeAdmin(`adm-${uniq()}@example.com`);
    const cookie = await h.signIn(`pay-${uniq()}@example.com`);
    const { wedding } = await h.json(await register(h, cookie));
    const { order } = await h.json(await h.call("POST", "/api/billing/checkout", { weddingId: wedding.id, package: "foto" }, cookie));
    expect(staff(h).filter((m) => /Bayaran diterima/.test(m.subject))).toEqual([]);
    const pay = { orderId: order.id, status: "paid", amountSen: order.amountSen };
    await h.call("POST", "/api/billing/webhook/fake", pay);
    await h.call("POST", "/api/billing/webhook/fake", pay);
    const mails = staff(h).filter((m) => /Bayaran diterima/.test(m.subject));
    expect(mails.length).toBeGreaterThanOrEqual(1);
    const perAdmin = new Map<string, number>();
    for (const m of mails) perAdmin.set(m.to, (perAdmin.get(m.to) ?? 0) + 1);
    expect([...perAdmin.values()].every((n) => n === 1)).toBe(true);
    expect(mails[0].subject).toBe("Bayaran diterima RM79.00: Aiman & Alyana");
    expect(mails[0].text).toContain(order.id);
  });
});
