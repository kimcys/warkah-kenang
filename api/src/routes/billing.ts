import { Hono } from "hono";
import * as v from "valibot";
import { orderView, applyPayment, offersFor, pendingPayment, quote, startCheckout, type OrderRow } from "../lib/billing";
import { ownedWedding } from "../lib/access";
import { getEntitlement } from "../lib/entitlements";
import type { PaymentProvider } from "../lib/payments";
import { allow } from "../lib/ratelimit";
import { requireUser, type AppEnv } from "../lib/session";
import { readJson } from "../lib/validate";
import { entitlementView } from "../lib/views";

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

    const started = await startCheckout(db, provider, { weddingId: wedding.id, email: user.email, target: q.target, amountSen: q.amountSen, origin: c.env.PUBLIC_ORIGIN }, now);
    if (!started.ok) return c.json({ error: started.error }, started.error === "retry_later" ? 409 : started.error === "not_for_sale" ? 400 : 502);
    return c.json({ order: orderView(started.order), checkoutUrl: started.order.checkout_url, reused: started.reused }, started.reused ? 200 : 201);
  });

  billing.get("/weddings/:id", requireUser, async (c) => {
    const db = c.env.DB;
    const wedding = await ownedWedding(db, c.get("user"), c.req.param("id"));
    if (!wedding) return c.json({ error: "not_found" }, 404);
    const orders = await db.prepare("SELECT * FROM orders WHERE wedding_id = ? ORDER BY created_at DESC LIMIT 50").bind(wedding.id).all<OrderRow>();
    const ent = await getEntitlement(db, wedding.id);
    const events = await db.prepare("SELECT slug, name FROM events WHERE wedding_id = ? AND deleted_at IS NULL ORDER BY created_at").bind(wedding.id).all<{ slug: string; name: string }>();
    const whatsapp = /^\d{8,15}$/.test(c.env.CONTACT_WHATSAPP ?? "") ? c.env.CONTACT_WHATSAPP! : null;
    return c.json({
      // online: a payment provider is set up, so the app can send the couple to pay. Otherwise payment is manual: they WhatsApp us.
      payment: { online: providerConfigured(c.env), whatsapp },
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
    return c.json({ order: orderView(order), entitlement: entitlementView(await getEntitlement(db, wedding.id)) });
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
    return c.json({ ok: true, result });
  });

  return billing;
}
