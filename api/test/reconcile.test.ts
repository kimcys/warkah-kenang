import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { reconcileScheduled } from "../src/index";
import { ChipProvider } from "../src/lib/payments/chip";
import type { EmailMessage } from "../src/lib/email";
import { grantTestAdmin, harness, uniq } from "./helpers";

const MIN = 60_000, HOUR = 3_600_000;

/** A stand-in for CHIP Collect's API: purchases are created by the checkout and read back by id, and a test can change their status. */
function mockChip(opts: { allowTest?: boolean } = {}) {
  const purchases = new Map<string, { id: string; reference: string; status: string; is_test: boolean; purchase: { total: number; currency: string } }>();
  let reads = 0, down = false;
  const f = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input instanceof Request ? input.url : input));
    if (init?.method === "POST" && url.pathname.endsWith("/purchases/")) {
      const body = JSON.parse(String(init.body));
      const id = crypto.randomUUID();
      purchases.set(id, { id, reference: body.reference, status: "created", is_test: false, purchase: { total: body.purchase.products[0].price, currency: body.purchase.currency } });
      return Response.json({ id, checkout_url: `https://gate.chip-in.asia/p/${id}/` });
    }
    const m = url.pathname.match(/\/purchases\/([^/]+)\/$/);
    if (m) {
      reads++;
      if (down) return new Response("busy", { status: 503 });
      const p = purchases.get(m[1]);
      return p ? Response.json(p) : new Response("", { status: 404 });
    }
    return new Response("", { status: 404 });
  };
  const provider = new ChipProvider({ apiKey: "test-key", brandId: "brand", allowTest: opts.allowTest ?? false, fetch: f as typeof fetch });
  const ofOrder = (orderId: string) => [...purchases.values()].find((p) => p.reference === orderId)!;
  return { provider, purchases, ofOrder, reads: () => reads, setDown: (v: boolean) => { down = v; } };
}

async function setup() {
  const chip = mockChip();
  const h = harness({ payments: chip.provider });
  const adminEmail = `staff-${uniq()}@example.com`;
  await h.signIn(adminEmail);
  await grantTestAdmin(adminEmail);
  const email = `payer-${uniq()}@example.com`;
  const cookie = await h.signIn(email);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" }, cookie));
  await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis Resepsi" }, cookie);
  const res = await h.call("POST", "/api/billing/checkout", { weddingId: wedding.id, package: "foto" }, cookie);
  expect(res.status).toBe(201);
  const { order } = await h.json(res);
  const deps = { email: () => ({ send: async (m: EmailMessage) => (h.sent.push(m), { id: `rc-${h.sent.length}` }) }), payments: () => chip.provider, pushFetch: (async () => new Response(null, { status: 201 })) as typeof fetch };
  const run = (at = h.clock.now + 10 * MIN) => reconcileScheduled(env, at, deps);
  const state = async () => (await h.json(await h.call("GET", `/api/billing/orders/${order.id}`, undefined, cookie)));
  const receipts = () => h.sent.filter((m) => m.to === email && m.tags?.some((t) => t.value === "payment_receipt"));
  const staffNotices = () => h.sent.filter((m) => m.to === adminEmail && m.tags?.some((t) => t.value === "admin_payment"));
  return { h, chip, cookie, email, wedding, order, run, state, receipts, staffNotices };
}

describe("checking unpaid CHIP checkouts on a schedule (a lost callback)", () => {
  it("switches on a paid order once, with the staff notice and the customer's receipt", async () => {
    const s = await setup();
    await s.run();          // not paid yet: nothing happens
    expect((await s.state()).order.status).toBe("pending");

    s.chip.ofOrder(s.order.id).status = "paid";
    expect((await s.run()).granted).toBeGreaterThanOrEqual(1);
    const after = await s.state();
    expect(after.order.status).toBe("paid");
    expect(after.entitlement.package).toBe("foto");
    expect(s.staffNotices()).toHaveLength(1);
    expect(s.receipts()).toHaveLength(1);
    const receipt = s.receipts()[0];
    expect(receipt.subject).toContain("Warkah Premium");
    expect(receipt.text).toContain("RM79.00");
    expect(receipt.text).toContain("Majlis Resepsi");
    expect(receipt.text).toMatch(/\/admin/);
    expect(receipt.text).not.toMatch(/whatsapp/i);

    // again, and the callback arriving late: nothing more is granted or sent
    await s.run();
    const webhookLate = await s.h.call("POST", "/api/billing/webhook/chip", { id: s.chip.ofOrder(s.order.id).id });
    expect(webhookLate.status).toBe(401);   // unsigned, refused; a signed one would be a duplicate
    expect(s.staffNotices()).toHaveLength(1);
    expect(s.receipts()).toHaveLength(1);
  });

  it("leaves a checkout that is too young or older than 48 hours alone", async () => {
    const s = await setup();
    s.chip.ofOrder(s.order.id).status = "paid";
    const reads = s.chip.reads();
    expect((await s.run(s.h.clock.now + 30_000)).checked).toBe(0);   // the couple may still be on CHIP's page
    expect((await s.run(s.h.clock.now + 49 * HOUR)).checked).toBe(0);
    expect(s.chip.reads()).toBe(reads);
    expect((await s.state()).order.status).toBe("pending");
  });

  it.each([
    ["a wrong amount", (p: any) => { p.purchase.total = 100; }],
    ["a wrong currency", (p: any) => { p.purchase.currency = "USD"; }],
    ["a test payment in production", (p: any) => { p.is_test = true; }]
  ])("does not activate %s", async (_label, change) => {
    const s = await setup();
    const p = s.chip.ofOrder(s.order.id);
    p.status = "paid";
    change(p);
    await s.run();
    const after = await s.state();
    expect(after.entitlement.package).toBe("preview");
    expect(s.receipts()).toHaveLength(0);
    const row = await env.DB.prepare("SELECT note FROM orders WHERE id = ?").bind(s.order.id).first<{ note: string }>();
    expect(row?.note).toMatch(/amount_mismatch|test_payment_rejected/);
  });

  it("marks a checkout CHIP says has failed, and survives CHIP being unreachable", async () => {
    const s = await setup();
    s.chip.setDown(true);
    s.chip.ofOrder(s.order.id).status = "paid";
    await expect(s.run()).resolves.toMatchObject({ granted: 0 });
    s.chip.setDown(false);
    s.chip.ofOrder(s.order.id).status = "expired";
    await s.run();
    expect((await s.state()).order.status).toBe("failed");
  });

  it("does nothing when payments are not set up", async () => {
    await expect(reconcileScheduled(env, Date.now(), { email: () => { throw new Error("no"); }, payments: () => { throw new Error("payment_not_configured"); }, pushFetch: fetch })).resolves.toEqual({ checked: 0, granted: 0 });
  });
});

describe("the owner's return page asks the server to check with CHIP", () => {
  it("activates a paid order from CHIP's own answer, never from what the browser sends", async () => {
    const s = await setup();
    const path = `/api/billing/orders/${s.order.id}/refresh`;
    expect((await s.state()).payment).toEqual({ canConfirm: true });
    // the browser claiming it paid changes nothing
    let r = await s.h.json(await s.h.call("POST", path, { status: "paid", amountSen: 7900 }, s.cookie));
    expect(r.order.status).toBe("pending");
    expect(r.payment).toBeUndefined();

    s.chip.ofOrder(s.order.id).status = "paid";
    r = await s.h.json(await s.h.call("POST", path, undefined, s.cookie));
    expect(r.result).toBe("granted");
    expect(r.entitlement.package).toBe("foto");
    expect(s.receipts()).toHaveLength(1);
    expect(s.staffNotices()).toHaveLength(1);
    expect((await s.state()).payment).toBeUndefined();   // paid: nothing left to check

    // the scheduled check afterwards finds nothing to do for it
    await s.run();
    expect(s.receipts()).toHaveLength(1);
    expect(s.staffNotices()).toHaveLength(1);
  });

  it("is only for the order's owner", async () => {
    const s = await setup();
    const other = await s.h.signIn(`other-${uniq()}@example.com`);
    const reads = s.chip.reads();
    expect((await s.h.call("POST", `/api/billing/orders/${s.order.id}/refresh`, undefined, other)).status).toBe(404);
    expect((await s.h.call("POST", `/api/billing/orders/${s.order.id}/refresh`)).status).toBe(401);
    expect(s.chip.reads()).toBe(reads);
  });
});

describe("a package activated by staff after a bank transfer", () => {
  it("sends the customer a receipt", async () => {
    const h = harness();
    const adminEmail = `staff-${uniq()}@example.com`;
    const admin = await h.signIn(adminEmail);
    await grantTestAdmin(adminEmail);
    const email = `manual-${uniq()}@example.com`;
    const cookie = await h.signIn(email);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Sofea", kind: "birthday", weddingDate: "2027-01-15" }, cookie));
    const res = await h.call("POST", `/api/admin/weddings/${wedding.id}/grant`, { package: "foto", note: "bank transfer" }, admin);
    expect(res.status).toBe(200);
    const receipts = h.sent.filter((m) => m.to === email && m.tags?.some((t) => t.value === "payment_receipt"));
    expect(receipts).toHaveLength(1);
    expect(receipts[0].text).toContain("pasukan Warkah telah mengaktifkan");
    expect(receipts[0].text).toContain("RM79.00");
    expect(receipts[0].html).toContain("Tuan rumah / Host");
  });
});
