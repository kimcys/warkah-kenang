import { PACKAGES, PACKAGE_RANK, isPackageId, type PackageId } from "../../../shared/packages";
import { getEntitlement, grantStatement } from "./entitlements";
import { syncExpiry } from "./events";
import type { Checkout, PaymentProvider, VerifiedPayment } from "./payments";

const DAY = 86_400_000;
const FRESH_MS = DAY; // an unpaid checkout is reused for 24 hours, then replaced

export interface OrderRow {
  id: string;
  wedding_id: string;
  sku: string;
  amount_sen: number;
  currency: string;
  status: "pending" | "paid" | "failed" | "refunded" | "expired";
  provider: string;
  provider_ref: string | null;
  idempotency_key: string;
  created_at: number;
  paid_at: number | null;
  checkout_url: string | null;
  note: string | null;
}

export const skuFor = (pkg: PackageId) => `package:${pkg}`;
export const packageOfSku = (sku: string): PackageId | null => {
  const id = sku.startsWith("package:") ? sku.slice(8) : "";
  return isPackageId(id) ? id : null;
};

export type Quote = { ok: true; amountSen: number; target: PackageId } | { ok: false; error: "invalid_package" | "not_for_sale" | "not_an_upgrade" };

/** Upgrade price = target list price minus the list price of what the wedding already has. */
export function quote(currentPackage: string, requested: string): Quote {
  if (!isPackageId(requested)) return { ok: false, error: "invalid_package" };
  const target = PACKAGES[requested];
  if (!target.availableForSale || target.priceSen === null || target.priceSen === 0) return { ok: false, error: "not_for_sale" };
  const current = isPackageId(currentPackage) ? PACKAGES[currentPackage] : PACKAGES.preview;
  if (PACKAGE_RANK[target.id] <= PACKAGE_RANK[current.id]) return { ok: false, error: "not_an_upgrade" };
  return { ok: true, amountSen: target.priceSen - (current.priceSen ?? 0), target: target.id };
}

export type StartResult =
  | { ok: true; order: OrderRow; reused: boolean }
  | { ok: false; error: "retry_later" | "payment_failed" | "not_for_sale" };

const getOrder = (db: D1Database, id: string) => db.prepare("SELECT * FROM orders WHERE id = ?").bind(id).first<OrderRow>();
const pendingFor = (db: D1Database, weddingId: string, sku: string) =>
  db.prepare("SELECT * FROM orders WHERE wedding_id = ? AND sku = ? AND status = 'pending'").bind(weddingId, sku).first<OrderRow>();

/**
 * Returns the wedding's unpaid checkout for this package, creating one only if needed. The unique index on pending
 * orders means a double click or a retry can never leave two payable checkouts for the same upgrade.
 */
export async function startCheckout(
  db: D1Database,
  provider: PaymentProvider,
  args: { weddingId: string; email: string; target: PackageId; amountSen: number; origin: string; callbackOrigin?: string | null },
  now: number
): Promise<StartResult> {
  if (!PACKAGES[args.target]?.availableForSale || !PACKAGES[args.target].priceSen) return { ok: false, error: "not_for_sale" };
  const sku = skuFor(args.target);
  const existing = await pendingFor(db, args.weddingId, sku);
  if (existing) {
    const fresh = now - existing.created_at < FRESH_MS;
    if (fresh && existing.provider === provider.name && existing.amount_sen === args.amountSen && existing.checkout_url) return { ok: true, order: existing, reused: true };
    if (fresh && existing.provider === provider.name && !existing.checkout_url && now - existing.created_at < 60_000) return { ok: false, error: "retry_later" };
    await db.prepare("UPDATE orders SET status = 'expired' WHERE id = ? AND status = 'pending'").bind(existing.id).run();
  }

  const id = crypto.randomUUID();
  try {
    await db
      .prepare("INSERT INTO orders (id, wedding_id, sku, amount_sen, currency, status, provider, idempotency_key, created_at) VALUES (?, ?, ?, ?, 'MYR', 'pending', ?, ?, ?)")
      .bind(id, args.weddingId, sku, args.amountSen, provider.name, `order:${id}`, now)
      .run();
  } catch (err) {
    if (!String((err as Error).message).includes("UNIQUE")) throw err;
    const raced = await pendingFor(db, args.weddingId, sku); // someone else just created it
    return raced?.checkout_url ? { ok: true, order: raced, reused: true } : { ok: false, error: "retry_later" };
  }

  let checkout: Checkout;
  try {
    checkout = await provider.createCheckout({
      orderId: id,
      amountSen: args.amountSen,
      description: `Warkah Kenang: ${PACKAGES[args.target].label}`,
      email: args.email,
      successRedirect: `${args.origin}/app/billing/success?order=${id}`,
      failureRedirect: `${args.origin}/app/billing/failed?order=${id}`,
      callbackUrl: args.callbackOrigin===null?undefined:`${args.callbackOrigin??args.origin}/api/billing/webhook/${provider.name}`
    });
  } catch (err) {
    console.error(err);
    await db.prepare("UPDATE orders SET status = 'failed', note = 'provider_error' WHERE id = ?").bind(id).run();
    return { ok: false, error: "payment_failed" };
  }
  await db.prepare("UPDATE orders SET provider_ref = ?, checkout_url = ? WHERE id = ?").bind(checkout.providerRef, checkout.checkoutUrl, id).run();
  return { ok: true, order: (await getOrder(db, id))!, reused: false };
}

export type PaymentResult =
  | "granted" | "no_upgrade" | "duplicate" | "already_paid" | "unknown_order" | "amount_mismatch"
  | "test_rejected" | "failed" | "refunded" | "ignored";

/**
 * Acts on a verified payment event. Safe to call many times with the same event (providers redeliver):
 * the event row is recorded first and a processed event is never acted on again. Money is never lost silently: anything
 * odd (wrong amount, test payment, nothing to upgrade) leaves a note on the order for a human to resolve.
 */
export async function applyPayment(db: D1Database, p: VerifiedPayment, rawPayload: string, allowTest: boolean, now: number): Promise<PaymentResult> {
  const order = await getOrder(db, p.orderId);
  await db
    .prepare("INSERT INTO payment_events (provider_event_id, order_id, payload, received_at) VALUES (?, ?, ?, ?) ON CONFLICT(provider_event_id) DO NOTHING")
    .bind(p.eventId, order?.id ?? null, rawPayload.slice(0, 20_000), now)
    .run();
  const event = await db.prepare("SELECT processed_at FROM payment_events WHERE provider_event_id = ?").bind(p.eventId).first<{ processed_at: number | null }>();
  if (event?.processed_at) return "duplicate";

  const markProcessed = db.prepare("UPDATE payment_events SET processed_at = ? WHERE provider_event_id = ?").bind(now, p.eventId);
  const note = (text: string) => db.prepare("UPDATE orders SET note = ? WHERE id = ?").bind(text, p.orderId);

  if (!order) {
    await markProcessed.run();
    return "unknown_order";
  }

  if (p.status === "pending") {
    await markProcessed.run();
    return "ignored";
  }

  if (p.status === "failed") {
    await db.batch([db.prepare("UPDATE orders SET status = 'failed' WHERE id = ? AND status = 'pending'").bind(order.id), markProcessed]);
    return "failed";
  }

  if (p.status === "refunded") {
    await db.batch([db.prepare("UPDATE orders SET status = 'refunded', note = 'refund_needs_review' WHERE id = ? AND status = 'paid'").bind(order.id), markProcessed]);
    return "refunded";
  }

  // paid
  if (order.status === "paid") {
    await markProcessed.run();
    return "already_paid";
  }
  if (p.amountSen !== order.amount_sen || p.currency !== order.currency) {
    await db.batch([note(`amount_mismatch: provider ${p.amountSen} ${p.currency}, order ${order.amount_sen} ${order.currency}`), markProcessed]);
    return "amount_mismatch";
  }
  if (p.isTest && !allowTest) {
    await db.batch([note("test_payment_rejected"), markProcessed]);
    return "test_rejected";
  }

  // Trusted recorded orders intentionally bypass NEW-sale availability. The
  // verified amount/currency above must match the order, not today's quote.
  const target = packageOfSku(order.sku);
  if (!target) {
    await db.batch([note("unknown_sku"), markProcessed]);
    return "ignored";
  }
  // One batch: mark paid, grant (upgrade only), mark the event processed. All or nothing.
  const [, grant] = await db.batch([
    db.prepare("UPDATE orders SET status = 'paid', paid_at = ?, provider_ref = COALESCE(provider_ref, ?) WHERE id = ? AND status != 'paid'").bind(now, p.providerRef, order.id),
    grantStatement(db, order.wedding_id, target, now, { onlyUpgrade: true }),
    markProcessed
  ]);
  const ent = await getEntitlement(db, order.wedding_id);
  if (ent?.package === target && grant.meta.changes > 0) {
    await syncExpiry(db, order.wedding_id); // an upgrade can lengthen every event's window
    return "granted";
  }
  await note("paid_but_no_upgrade: wedding already had an equal or higher package").run();
  return "no_upgrade";
}

export const orderView = (o: OrderRow) => ({
  id: o.id,
  weddingId: o.wedding_id,
  sku: o.sku,
  package: packageOfSku(o.sku),
  amountSen: o.amount_sen,
  currency: o.currency,
  status: o.status,
  createdAt: o.created_at,
  paidAt: o.paid_at,
  ...(o.status === "pending" ? { checkoutUrl: o.checkout_url } : {})
});

/** The "payment unfinished, continue" banner: the newest still-valid unpaid checkout. */
export async function pendingPayment(db: D1Database, weddingId: string, now: number) {
  const o = await db
    .prepare("SELECT * FROM orders WHERE wedding_id = ? AND status = 'pending' AND checkout_url IS NOT NULL AND created_at > ? ORDER BY created_at DESC LIMIT 1")
    .bind(weddingId, now - FRESH_MS)
    .first<OrderRow>();
  return o ? orderView(o) : null;
}

/**
 * What a wedding could buy next, with the exact amount to pay (the upgrade price is the difference to what it already has).
 * The screen shows these as they are; it never works out a price itself.
 */
export function offersFor(currentPackage: string) {
  return (Object.keys(PACKAGES) as PackageId[]).flatMap((id) => {
    const q = quote(currentPackage, id);
    if (!q.ok) return [];
    const p = PACKAGES[id];
    return [{
      package: id,
      label: p.label,
      listPriceSen: p.priceSen,
      compareAtPriceSen: p.compareAtPriceSen,
      amountSen: q.amountSen,
      eventSlots: p.eventSlots,
      photoCap: p.photoCap,
      memoryCap: p.memoryCap,
      videoMaxSeconds: p.videoMaxS,
      voiceMaxSeconds: p.voiceMaxS,
      accessDays: p.accessDays,
      flags: p.flags
    }];
  });
}
