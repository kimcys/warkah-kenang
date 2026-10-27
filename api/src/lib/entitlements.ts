import { PACKAGES, PACKAGE_RANK, type PackageId } from "../../../shared/packages";
import type { EntitlementRow } from "./rows";

/**
 * The only writer of the entitlements table. Called when a wedding is created (preview) and, later, by the payment
 * webhook and admin tools. No request body can reach it: routes never accept package or limit fields.
 * Inserts only if the wedding exists, so it can sit in a batch behind the wedding insert.
 */
export function grantStatement(
  db: D1Database,
  weddingId: string,
  packageId: PackageId,
  now: number,
  opts: { onlyUpgrade?: boolean } = {}
): D1PreparedStatement {
  const p = PACKAGES[packageId];
  // onlyUpgrade: an existing row is replaced only by a higher package (payments must never downgrade).
  const guard = opts.onlyUpgrade
    ? " WHERE (CASE entitlements.package WHEN 'preview' THEN 0 WHEN 'foto' THEN 1 WHEN 'penuh' THEN 2 ELSE 99 END) < ?11"
    : "";
  const stmt = db
    .prepare(
      "INSERT INTO entitlements (wedding_id, package, event_slots, photo_cap, video_max_s, voice_max_s, frames_cap, access_days, flags_json, expires_at, updated_at) " +
        "SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, NULL, ?10 WHERE EXISTS (SELECT 1 FROM weddings WHERE id = ?1) " +
        "ON CONFLICT(wedding_id) DO UPDATE SET package = excluded.package, event_slots = excluded.event_slots, photo_cap = excluded.photo_cap, " +
        "video_max_s = excluded.video_max_s, voice_max_s = excluded.voice_max_s, frames_cap = excluded.frames_cap, access_days = excluded.access_days, " +
        "flags_json = excluded.flags_json, updated_at = excluded.updated_at" +
        guard
    );
  const base = [weddingId, p.id, p.eventSlots, p.photoCap, p.videoMaxS, p.voiceMaxS, p.framesCap, p.accessDays, JSON.stringify(p.flags), now];
  return stmt.bind(...base, ...(opts.onlyUpgrade ? [PACKAGE_RANK[packageId]] : []));
}

export async function grantPackage(db: D1Database, weddingId: string, packageId: PackageId, now: number): Promise<void> {
  await grantStatement(db, weddingId, packageId, now).run();
}

export const getEntitlement = (db: D1Database, weddingId: string) =>
  db.prepare("SELECT * FROM entitlements WHERE wedding_id = ?").bind(weddingId).first<EntitlementRow>();
