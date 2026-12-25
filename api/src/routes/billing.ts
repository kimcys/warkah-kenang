import { maskEmail } from "../lib/security";
import { localChipTest } from "../lib/payments/local-test";
import { displayNames } from "../../../shared/event-kinds";
import { Hono } from "hono";
import * as v from "valibot";
import { confirmOrder } from "../lib/payment-confirm";
import { orderView, applyPayment, offersFor, pendingPayment, quote, startCheckout, type OrderRow } from "../lib/billing";
import { ownedWedding } from "../lib/access";
import { getEntitlement } from "../lib/entitlements";
import type { PaymentProvider } from "../lib/payments";
import { allow } from "../lib/ratelimit";
import { requireUser, type AppEnv } from "../lib/session";
import { readJson } from "../lib/validate";
import { entitlementView } from "../lib/views";
import { adminNoticeEmail } from "../lib/emails";
import { PACKAGES } from "../../../shared/packages";
import { myDate } from "../../../shared/access";

const HOUR = 3_600_000;
const CheckoutSchema = v.strictObject({ weddingId: v.pipe(v.string(), v.minLength(1), v.maxLength(64)), package: v.string() });

export function billingRoutes(getProvider: (env: Cloudflare.Env) => PaymentProvider) {
  const billing = new Hono<AppEnv>();
  const providerConfigured = (env: Cloudflare.Env) => {
    try {
      getProvider(env);
      return true;
    } catch {
      return false;
    }
  };

  billing.post("/checkout", requireUser, async (c) => {
    const db = c.env.DB;
    const user = c.get("user");
    const body = await readJson(c, CheckoutSchema);
    if (!body) return c.json({ error: "invalid_input" }, 400);

    const wedding = await ownedWedding(db, user, body.weddingId);
    if (!wedding) return c.json({ error: "not_found" }, 404);
    const now = c.get("now");
    if (!(await allow(db, `checkout:${user.id}`, 10, HOUR, now))) return c.json({ error: "rate_limited" }, 429);

    const ent = await getEntitlement(db, wedding.id);
    const q = quote(ent?.package ?? "preview", body.package);
    if (!q.ok) return c.json({ error: q.error }, q.error === "invalid_package" ? 400 : q.error === "not_for_sale" ? 400 : 409);
    const provider = getProvider(c.env); // fails closed before anything is created

    const started = await startCheckout(db, provider, { weddingId: wedding.id, email: user.email, target: q.target, amountSen: q.amountSen, origin: c.env.PUBLIC_ORIGIN, ...(localChipTest(c.env)?{callbackOrigin:null}:{}) }, now);
    if (!started.ok) return c.json({ error: started.error }, started.error === "retry_later" ? 409 : started.error === "not_for_sale" ? 400 : 502);
    return c.json({ order: orderView(started.order), checkoutUrl: started.order.checkout_url, reused: started.reused }, started.reused ? 200 : 201);
  });

  // "Someone is about to pay": a customer asked to upgrade, so the staff can expect an email or a payment. Warkah's own contact is
  // email only (hello@warkah.com.my). Once per wedding, package and day, whatever the number of taps.
  billing.post("/upgrade-request", requireUser, async (c) => {
    const db = c.env.DB;
    const user = c.get("user");
    const body = await readJson(c, CheckoutSchema);
    if (!body) return c.json({ error: "invalid_input" }, 400);
    const wedding = await ownedWedding(db, user, body.weddingId);
    if (!wedding) return c.json({ error: "not_found" }, 404);
    const now = c.get("now");
    if (!(await allow(db, `upgrade-request:${user.id}`, 10, HOUR, now))) return c.json({ error: "rate_limited" }, 429);
    const ent = await getEntitlement(db, wedding.id);
    const q = quote(ent?.package ?? "preview", body.package);
    if (!q.ok) return c.json({ error: q.error }, q.error === "not_an_upgrade" ? 409 : 400);
    await c.get("notifyAdmins")({
      kind: "admin_upgrade_request", ref: `${wedding.id}:${q.target}:${myDate(now)}`,
      content: adminNoticeEmail({
        kind: "admin_upgrade_request", title: `Mahu naik taraf: ${displayNames(wedding.partner1, wedding.partner2)}`,
        intro: "Pelanggan ini baru meminta naik taraf. Jangkakan e-mel atau bayaran; aktifkan pakej selepas pembayaran diterima. / This customer just asked to upgrade. Expect an email or a payment, then activate the package.",
        rows: [["Nama / Name", displayNames(wedding.partner1, wedding.partner2)], ["Akaun / Account", maskEmail(user.email)], ["Pakej diminta / Package", `${PACKAGES[q.target].label} (RM${(q.amountSen / 100).toFixed(2)})`]],
        buttonUrl: `${c.env.PUBLIC_ORIGIN.replace(/\/$/, "")}/app/admin`, buttonLabel: "Buka panel admin"
      })
    });
    return c.json({ ok: true }, 202);
  });

  billing.get("/weddings/:id", requireUser, async (c) => {
    const db = c.env.DB;
    const wedding = await ownedWedding(db, c.get("user"), c.req.param("id"));
    if (!wedding) return c.json({ error: "not_found" }, 404);
    const orders = await db.prepare("SELECT * FROM orders WHERE wedding_id = ? ORDER BY created_at DESC LIMIT 50").bind(wedding.id).all<OrderRow>();
    const ent = await getEntitlement(db, wedding.id);
    const events = await db.prepare("SELECT slug, name FROM events WHERE wedding_id = ? AND deleted_at IS NULL ORDER BY created_at").bind(wedding.id).all<{ slug: string; name: string }>();
    return c.json({
      // online: CHIP is set up (CHIP_SECRET_KEY and CHIP_BRAND_ID), so the app can send the couple to pay. Otherwise the Pay button stays off.
      payment: { online: providerConfigured(c.env), ...(c.env.PAYMENT_MODE==="chip-test"?{testMode:true,provider:"chip"}:{}) },
      wedding: { id: wedding.id, partner1: wedding.partner1, partner2: wedding.partner2, events: events.results },
      entitlement: entitlementView(ent),
      offers: offersFor(ent?.package ?? "preview"),
      pendingPayment: await pendingPayment(db, wedding.id, c.get("now")),
      orders: orders.results.map(orderView)
    });
  });

  // Where the payment provider sends the couple back to. The order id comes from the URL, so ownership is checked like anything else.
  billing.get("/orders/:id", requireUser, async (c) => {
    const db = c.env.DB;
    const order = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(c.req.param("id")).first<OrderRow>();
    const wedding = order ? await ownedWedding(db, c.get("user"), order.wedding_id) : null;
    if (!order || !wedding) return c.json({ error: "not_found" }, 404);
    // canConfirm: the return page may ask the server to check a still-unpaid CHIP order with CHIP (POST .../refresh)
    const canConfirm = order.provider === "chip" && order.status === "pending" && providerConfigured(c.env);
    return c.json({ order: orderView(order), entitlement: entitlementView(await getEntitlement(db, wedding.id)), ...(localChipTest(c.env) ? { payment: { testMode: true, canConfirm } } : canConfirm ? { payment: { canConfirm } } : {}) });
  });

  // The owner's return page asks the server to check the payment with CHIP itself: the server reads the purchase it recorded for this
  // order straight from CHIP (lib/payment-confirm.ts) and acts only on that answer, never on anything the browser sends. In production
  // it covers a callback that is late or lost; in the local CHIP sandbox (which cannot receive a public callback) it is the only way in.
  billing.post("/orders/:id/refresh", requireUser, async (c) => {
    const db = c.env.DB, now = c.get("now"), user = c.get("user"), local = localChipTest(c.env);
    const order = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(c.req.param("id")).first<OrderRow>();
    const wedding = order ? await ownedWedding(db, user, order.wedding_id) : null;
    if (!order || !wedding) return c.json({ error: "not_found" }, 404);
    if (!(await allow(db, `chip-refresh:${order.id}`, local ? 60 : 12, 60_000, now))) return c.json({ error: "rate_limited" }, 429);
    if (order.provider !== "chip") return c.json({ error: "wrong_provider" }, 409);
    let result: string = "unchanged";
    if (order.status === "pending" && order.provider_ref) {
      let provider: PaymentProvider;
      try { provider = getProvider(c.env); } catch { return c.json({ error: "payment_not_configured" }, 503); }
      if (provider.name !== "chip" || !provider.retrievePayment || (local && !provider.allowTest)) return c.json({ error: "payment_not_configured" }, 503);
      const outcome = await confirmOrder(db, provider, order, now, { requireTest: local, source: local ? "local-chip-retrieve" : "owner-chip-retrieve" });
      if (!outcome.ok) return c.json({ error: outcome.error }, outcome.error === "test_payment_required" ? 409 : outcome.error === "payment_not_configured" ? 503 : 502);
      result = outcome.result;
      if (result === "granted") await c.get("paymentDone")(order.id, "online");
    }
    const current = await db.prepare("SELECT * FROM orders WHERE id = ?").bind(order.id).first<OrderRow>();
    return c.json({ order: orderView(current!), entitlement: entitlementView(await getEntitlement(db, wedding.id)), ...(local ? { payment: { testMode: true } } : {}), result });
  });

  // Called by the payment provider, not by a browser: no session, no Origin header.
  billing.post("/webhook/:provider", async (c) => {
    const provider = getProvider(c.env);
    if (c.req.param("provider") !== provider.name) return c.json({ error: "not_found" }, 404);

    const raw = await c.req.arrayBuffer(); // the signature covers these exact bytes
    let verified;
    try {
      verified = await provider.verifyWebhook(raw, c.req.raw.headers);
    } catch (err) {
      console.error(err);
      return c.json({ error: "provider_unreachable" }, 502); // not a 2xx, so the provider will retry
    }
    if (!verified) return c.json({ error: "unauthorized" }, 401);

    const result = await applyPayment(c.env.DB, verified, new TextDecoder().decode(raw), provider.allowTest, c.get("now"));
    // A confirmed online payment: tell the staff who paid what (the package is already switched on), and send the customer a receipt.
    if (result === "granted") await c.get("paymentDone")(verified.orderId, "online");
    return c.json({ ok: true, result });
  });

  return billing;
}
