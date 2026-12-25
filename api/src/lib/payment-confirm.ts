import { displayNames } from "../../../shared/event-kinds";
import { PACKAGES } from "../../../shared/packages";
import { dateLabel, myDate } from "../../../shared/access";
import { notifyAdmins, type AdminNotice } from "./admin-notify";
import { pushAdmins } from "./push";
import { applyPayment, packageOfSku, type OrderRow, type PaymentResult } from "./billing";
import type { EmailSender } from "./email";
import { adminNoticeEmail, paymentReceiptEmail } from "./emails";
import type { PaymentProvider } from "./payments";

const HOUR = 3_600_000;
/** How far back the scheduled check looks for an unpaid CHIP checkout (an older one is replaced when the couple tries again). */
export const RECONCILE_WINDOW_MS = 48 * HOUR;
/** A checkout this young is left alone: the couple is probably still on CHIP's page, and the callback usually arrives within it. */
export const RECONCILE_GRACE_MS = 2 * 60_000;
/** At most this many orders per run, oldest first, so one run stays well inside the cron's time. */
const RECONCILE_BATCH = 50;

export type ConfirmError = "payment_not_configured" | "provider_unreachable" | "payment_mismatch" | "test_payment_required";
export type ConfirmOutcome = { ok: true; result: PaymentResult | "unchanged" } | { ok: false; error: ConfirmError };

/**
 * Asks the payment provider itself what happened to one order's checkout, and acts on that answer exactly as on the callback
 * (applyPayment: the amount, the currency and test mode are checked there, and a repeat is never acted on twice). The answer comes
 * from a server-to-server read with our secret key, so it does not depend on the callback's signature, and nothing the browser sends
 * is ever used: only the purchase id we stored when the checkout was made. Used by the scheduled check (when a callback was lost) and
 * by the owner's return page.
 */
export async function confirmOrder(db: D1Database, provider: PaymentProvider, order: OrderRow, now: number, opts: { requireTest?: boolean; source: string }): Promise<ConfirmOutcome> {
  if (order.status !== "pending" || !order.provider_ref) return { ok: true, result: "unchanged" };
  if (provider.name !== order.provider || !provider.retrievePayment) return { ok: false, error: "payment_not_configured" };
  let verified;
  try {
    verified = await provider.retrievePayment(order.provider_ref);
  } catch (err) {
    console.error("payment check failed", order.id, (err as Error).message);
    return { ok: false, error: "provider_unreachable" };
  }
  if (!verified || verified.orderId !== order.id || verified.providerRef !== order.provider_ref) return { ok: false, error: "payment_mismatch" };
  if (opts.requireTest && !verified.isTest) return { ok: false, error: "test_payment_required" };
  if (verified.status === "pending") return { ok: true, result: "ignored" };   // not paid yet: nothing to record
  const result = await applyPayment(db, verified, JSON.stringify({ source: opts.source, ...verified }), opts.requireTest === true || provider.allowTest, now);
  return { ok: true, result };
}

/**
 * The scheduled backup for lost callbacks: every unpaid checkout with this provider from the last 48 hours is checked with the
 * provider, and a paid one is switched on (with the same notices as the callback, through `onGranted`). Never throws.
 */
export async function reconcilePending(db: D1Database, provider: PaymentProvider, now: number, onGranted: (orderId: string) => Promise<void>): Promise<{ checked: number; granted: number }> {
  let checked = 0, granted = 0;
  try {
    const rows = await db
      .prepare("SELECT * FROM orders WHERE status = 'pending' AND provider = ? AND provider_ref IS NOT NULL AND created_at > ? AND created_at <= ? ORDER BY created_at LIMIT ?")
      .bind(provider.name, now - RECONCILE_WINDOW_MS, now - RECONCILE_GRACE_MS, RECONCILE_BATCH)
      .all<OrderRow>();
    for (const order of rows.results) {
      checked++;
      try {
        const outcome = await confirmOrder(db, provider, order, now, { source: "scheduled-retrieve" });
        if (!outcome.ok) continue;
        if (outcome.result === "granted") {
          granted++;
          await onGranted(order.id);
        }
      } catch (err) {
        console.error("payment reconcile failed for one order", order.id, (err as Error).message);
      }
    }
  } catch (err) {
    console.error("payment reconcile failed", (err as Error).message);
  }
  return { checked, granted };
}

interface OrderInfo {
  order_id: string; wedding_id: string; amount_sen: number; sku: string; paid_at: number | null; partner1: string; partner2: string | null; kind: string | null; email: string; user_id: string;
}

const orderInfo = (db: D1Database, orderId: string) =>
  db
    .prepare(
      "SELECT o.id AS order_id, o.wedding_id, o.amount_sen, o.sku, o.paid_at, w.partner1, w.partner2, w.kind, u.email, u.id AS user_id " +
        "FROM orders o JOIN weddings w ON w.id = o.wedding_id JOIN users u ON u.id = w.owner_user_id WHERE o.id = ?"
    )
    .bind(orderId)
    .first<OrderInfo>();

/** The staff notice for a confirmed online payment (the same words whether the callback or the scheduled check found it). */
export async function paymentAdminNotice(db: D1Database, origin: string, orderId: string): Promise<AdminNotice | null> {
  const info = await orderInfo(db, orderId);
  if (!info) return null;
  return {
    kind: "admin_payment", ref: info.order_id,
    content: adminNoticeEmail({
      kind: "admin_payment", title: `Bayaran diterima RM${(info.amount_sen / 100).toFixed(2)}: ${displayNames(info.partner1, info.partner2)}`,
      intro: "Bayaran dalam talian telah disahkan dan pakej sudah diaktifkan secara automatik. / An online payment was confirmed and the package was activated automatically.",
      rows: [["Nama / Name", displayNames(info.partner1, info.partner2)], ["Akaun / Account", info.email], ["Jumlah / Amount", `RM${(info.amount_sen / 100).toFixed(2)}`], ["Pakej / Package", info.sku.replace(/^package:/, "")], ["Pesanan / Order", info.order_id]],
      buttonUrl: `${origin.replace(/\/$/, "")}/app/admin`, buttonLabel: "Buka panel admin"
    })
  };
}

/**
 * Emails the customer a receipt once their package is on (an online payment, or staff activating a bank transfer). Once per order:
 * the email_log row is claimed first (unique on kind and ref), and released again if the email could not be sent. Never throws.
 */
export async function sendReceipt(env: Cloudflare.Env, getSender: (env: Cloudflare.Env) => EmailSender, orderId: string, via: "online" | "manual", now: number): Promise<void> {
  const db = env.DB;
  let claimed: string | null = null;
  try {
    const info = await orderInfo(db, orderId);
    if (!info) return;
    claimed = crypto.randomUUID();
    const claim = await db
      .prepare("INSERT INTO email_log (id, user_id, kind, ref, provider_id, sent_at) VALUES (?, ?, 'payment_receipt', ?, NULL, ?) ON CONFLICT DO NOTHING")
      .bind(claimed, info.user_id, orderId, now)
      .run();
    if (claim.meta.changes === 0) { claimed = null; return; }   // already sent
    const event = await db.prepare("SELECT slug, name FROM events WHERE wedding_id = ? AND deleted_at IS NULL ORDER BY created_at LIMIT 1").bind(info.wedding_id).first<{ slug: string; name: string }>();
    // the language the customer picked on a device that gets notifications, when there is one; otherwise BM first
    const lang = await db.prepare("SELECT lang FROM push_subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1").bind(info.user_id).first<{ lang: string }>().catch(() => null);
    const origin = (env.PUBLIC_ORIGIN || "https://kenang.warkah.com.my").replace(/\/$/, "");
    const pkg = packageOfSku(info.sku);
    const content = paymentReceiptEmail({
      names: displayNames(info.partner1, info.partner2), eventName: event?.name ?? "", kind: info.kind ?? undefined,
      packageLabel: pkg ? PACKAGES[pkg].label : info.sku.replace(/^package:/, ""), amountSen: info.amount_sen,
      paidOn: dateLabel(myDate(info.paid_at ?? now)), orderId, via, lang: lang?.lang === "en" ? "en" : "ms",
      dashboardUrl: event ? `${origin}/${event.slug}/admin` : `${origin}/app`
    });
    const sent = await getSender(env).send({ to: info.email, ...content }, { idempotencyKey: `payment_receipt-${orderId}` });
    await db.prepare("UPDATE email_log SET provider_id = ? WHERE id = ?").bind(sent.id, claimed).run();
  } catch (err) {
    console.error("payment receipt not sent", orderId, (err as Error).message);
    if (claimed) await db.prepare("DELETE FROM email_log WHERE id = ?").bind(claimed).run().catch(() => {});
  }
}

/**
 * Everything that follows a package switched on by a payment: the staff hear about an online one (staff did a manual one themselves),
 * and the customer gets a receipt. Both are once per order, whoever calls first (the callback, the scheduled check, the return page).
 */
export async function paymentDone(env: Cloudflare.Env, getSender: (env: Cloudflare.Env) => EmailSender, pushFetch: typeof fetch, orderId: string, via: "online" | "manual", now: number): Promise<void> {
  try {
    if (via === "online") {
      const notice = await paymentAdminNotice(env.DB, env.PUBLIC_ORIGIN, orderId);
      if (notice) await notifyAdmins(env, getSender, notice, now, (n) => pushAdmins(env, pushFetch, n, now));
    }
    await sendReceipt(env, getSender, orderId, via, now);
  } catch (err) {
    console.error("payment notices failed", orderId, (err as Error).message);
  }
}
