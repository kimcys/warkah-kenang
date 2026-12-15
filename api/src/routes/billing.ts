import { maskEmail } from "../lib/security";
import { localChipTest } from "../lib/payments/local-test";
import { displayNames } from "../../../shared/event-kinds";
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

  // "Someone is about to pay": with payment done by hand (WhatsApp and a bank transfer) the app sees nothing else, so tapping the
  // WhatsApp button tells the staff to expect a message. Once per wedding, package and day, whatever the number of taps.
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
        intro: "Pelanggan ini baru membuka mesej WhatsApp untuk naik taraf. Jangkakan mesej dan bayaran; aktifkan pakej selepas pembayaran diterima. / This customer just opened the WhatsApp upgrade message. Expect a message and a payment, then activate the package.",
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
    const whatsapp = /^\d{8,15}$/.test(c.env.CONTACT_WHATSAPP ?? "") ? c.env.CONTACT_WHATSAPP! : null;
    return c.json({
      // online: a payment provider is set up, so the app can send the couple to pay. Otherwise payment is manual: they WhatsApp us.
      payment: { online: providerConfigured(c.env), whatsapp, ...(c.env.PAYMENT_MODE==="chip-test"?{testMode:true,provider:"chip"}:{}) },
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
    return c.json({ order: orderView(order), entitlement: entitlementView(await getEntitlement(db, wedding.id)), ...(localChipTest(c.env)?{payment:{testMode:true}}:{}) });
  });

  // Local CHIP sandbox cannot receive a public callback. The signed-in OWNER can ask
  // the server to retrieve the recorded purchase directly; no browser status is trusted.
  billing.post("/orders/:id/refresh", requireUser, async c=>{
    if(!localChipTest(c.env))return c.json({error:"not_found"},404);
    const db=c.env.DB,now=c.get("now"),user=c.get("user");
    const order=await db.prepare("SELECT * FROM orders WHERE id = ?").bind(c.req.param("id")).first<OrderRow>();
    const wedding=order?await ownedWedding(db,user,order.wedding_id):null;
    if(!order||!wedding)return c.json({error:"not_found"},404);
    if(!(await allow(db,`chip-refresh:${order.id}`,60,60_000,now)))return c.json({error:"rate_limited"},429);
    if(order.provider!=="chip")return c.json({error:"wrong_provider"},409);
    let result="unchanged";
    if(order.status==="pending"&&order.provider_ref){
      const provider=getProvider(c.env);
      if(provider.name!=="chip"||!provider.allowTest||!provider.retrievePayment)return c.json({error:"payment_not_configured"},503);
      let verified;
      try{verified=await provider.retrievePayment(order.provider_ref);}catch{return c.json({error:"provider_unreachable"},502);}
      if(!verified||verified.orderId!==order.id||verified.providerRef!==order.provider_ref)return c.json({error:"payment_mismatch"},502);
      if(!verified.isTest)return c.json({error:"test_payment_required"},409);
      result=await applyPayment(db,verified,JSON.stringify({source:"local-chip-retrieve",...verified}),true,now);
    }
    const current=await db.prepare("SELECT * FROM orders WHERE id = ?").bind(order.id).first<OrderRow>();
    return c.json({order:orderView(current!),entitlement:entitlementView(await getEntitlement(db,wedding.id)),payment:{testMode:true},result});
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
    if (result === "granted") {
      // A confirmed online payment: tell the staff who paid what (the package is already switched on).
      const info = await c.env.DB
        .prepare("SELECT o.id AS order_id, o.amount_sen, o.sku, w.partner1, w.partner2, u.email FROM orders o JOIN weddings w ON w.id = o.wedding_id JOIN users u ON u.id = w.owner_user_id WHERE o.id = ?")
        .bind(verified.orderId)
        .first<{ order_id: string; amount_sen: number; sku: string; partner1: string; partner2: string; email: string }>();
      if (info) await c.get("notifyAdmins")({
        kind: "admin_payment", ref: info.order_id,
        content: adminNoticeEmail({
          kind: "admin_payment", title: `Bayaran diterima RM${(info.amount_sen / 100).toFixed(2)}: ${displayNames(info.partner1, info.partner2)}`,
          intro: "Bayaran dalam talian telah disahkan dan pakej sudah diaktifkan secara automatik. / An online payment was confirmed and the package was activated automatically.",
          rows: [["Nama / Name", displayNames(info.partner1, info.partner2)], ["Akaun / Account", info.email], ["Jumlah / Amount", `RM${(info.amount_sen / 100).toFixed(2)}`], ["Pakej / Package", info.sku.replace(/^package:/, "")], ["Pesanan / Order", info.order_id]],
          buttonUrl: `${c.env.PUBLIC_ORIGIN.replace(/\/$/, "")}/app/admin`, buttonLabel: "Buka panel admin"
        })
      });
    }
    return c.json({ ok: true, result });
  });

  return billing;
}
