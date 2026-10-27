import type { SessionUser } from "./session";
import { PACKAGE_RANK } from "../../../shared/packages";
import { quote } from "./billing";
import { getEntitlement, grantStatement } from "./entitlements";
import { syncExpiry } from "./events";
import type { WeddingRow } from "./rows";

export type GrantError = "invalid_package" | "not_for_sale" | "not_an_upgrade";

export type GrantResult =
  | { ok: true; orderId: string; amountSen: number; package: string }
  | { ok: false; error: GrantError };

/**
 * Activates a package after the couple paid by hand (bank transfer, arranged over WhatsApp). It does what a confirmed online payment
 * does, and leaves the same trail: a PAID order (provider "manual", with who did it and why), the upgraded entitlement, and every
 * memory's expiry moved to the new window. It can only raise a wedding's package, so doing it twice is refused instead of repeated.
 * The amount is what was actually received; it defaults to the upgrade price but may differ (a discount, a rounding).
 */
export async function grantManually(
  db: D1Database,
  wedding: WeddingRow,
  admin: SessionUser,
  input: { package: string; amountSen?: number; note?: string },
  now: number
): Promise<GrantResult> {
  const current = await getEntitlement(db, wedding.id);
  const q = quote(current?.package ?? "preview", input.package);
  if (!q.ok) return { ok: false, error: q.error };

  const orderId = crypto.randomUUID();
  const amountSen = input.amountSen ?? q.amountSen;
  const note = `manual by ${admin.email}${input.note ? `: ${input.note}` : ""}`;
  const [, recorded] = await db.batch([
    // A checkout that was started online and never finished is superseded by this payment.
    db.prepare("UPDATE orders SET status = 'expired' WHERE wedding_id = ? AND sku = ? AND status = 'pending'").bind(wedding.id, `package:${q.target}`),
    // The payment is recorded only if the wedding is still on a LOWER package, decided inside the same transaction as the grant.
    // Two simultaneous clicks therefore record one payment, not two.
    db
      .prepare(
        "INSERT INTO orders (id, wedding_id, sku, amount_sen, currency, status, provider, idempotency_key, created_at, paid_at, note) " +
          "SELECT ?1, ?2, ?3, ?4, 'MYR', 'paid', 'manual', ?5, ?6, ?6, ?7 " +
          "WHERE (CASE (SELECT package FROM entitlements WHERE wedding_id = ?2) WHEN 'preview' THEN 0 WHEN 'foto' THEN 1 WHEN 'penuh' THEN 2 ELSE 99 END) < ?8"
      )
      .bind(orderId, wedding.id, `package:${q.target}`, amountSen, `manual:${orderId}`, now, note, PACKAGE_RANK[q.target]),
    grantStatement(db, wedding.id, q.target, now, { onlyUpgrade: true })
  ]);
  if (recorded.meta.changes === 0) return { ok: false, error: "not_an_upgrade" }; // someone else upgraded it a moment ago

  await syncExpiry(db, wedding.id);
  return { ok: true, orderId, amountSen, package: q.target };
}
