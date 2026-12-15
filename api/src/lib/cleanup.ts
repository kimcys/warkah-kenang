import type { EventRow, WeddingRow } from "./rows";
import { eventExpiresAt } from "./views";

const DAY = 86_400_000;
const DELETED_EVENT_GRACE = 30 * DAY; // soft-deleted events keep their data this long, for recovery by an admin

/**
 * Free-event covers and overlays expire with the memories. Paid covers retain their existing 30-day grace; soft-deleted events also keep their recovery grace. (The event row
 * stays; only the file and the pointer go.) Covers are few, so a plain pass over the events that still have one is fine.
 */
async function purgeCovers(env: Cloudflare.Env, now: number): Promise<number> {
  const rows = await env.DB.prepare(
    "SELECT e.*, ent.access_days AS access_days, ent.package AS package_id, w.wedding_date AS w_date, w.created_at AS w_created FROM events e " +
      "JOIN weddings w ON w.id = e.wedding_id LEFT JOIN entitlements ent ON ent.wedding_id = e.wedding_id WHERE e.cover_key IS NOT NULL OR e.frame_key IS NOT NULL"
  ).all<EventRow & { access_days: number | null; package_id: string; w_date: string | null; w_created: number }>();
  let removed = 0;
  for (const r of rows.results) {
    const wedding = { wedding_date: r.w_date, created_at: r.w_created } as WeddingRow;
    const ends = r.access_days == null ? Infinity : eventExpiresAt(r, wedding, r.access_days);
    const retention = r.package_id === "preview" ? 0 : 30 * DAY;
    const gone = (r.deleted_at !== null && r.deleted_at < now - DELETED_EVENT_GRACE) || ends < now - retention;
    if (!gone) continue;
    for (const [column, key] of [["cover_key", r.cover_key], ["frame_key", r.frame_key]] as const) {
      if (!key) continue;
      // Keep the pointer on failure so the next scheduled run can retry. Do not erase a concurrent replacement.
      await env.MEDIA.delete(key);
      await env.DB.prepare(`UPDATE events SET ${column} = NULL WHERE id = ? AND ${column} = ?`).bind(r.id, key).run();
      removed++;
    }
  }
  return removed;
}

/** Remove unreferenced versions or interrupted uploads too, restricted to expired free-event prefixes. */
async function purgeFreeObjects(env: Cloudflare.Env, now: number): Promise<number> {
  const events = await env.DB.prepare(
    "SELECT e.*, ent.access_days AS access_days, w.wedding_date AS w_date, w.created_at AS w_created FROM events e " +
    "JOIN weddings w ON w.id=e.wedding_id JOIN entitlements ent ON ent.wedding_id=e.wedding_id WHERE ent.package='preview'"
  ).all<EventRow & { access_days: number; w_date: string | null; w_created: number }>();
  let files = 0;
  for (const event of events.results) {
    const wedding = { wedding_date: event.w_date, created_at: event.w_created } as WeddingRow;
    if (eventExpiresAt(event, wedding, event.access_days) >= now) continue;
    for (const category of ["memories", "covers", "frames"]) {
      let cursor: string | undefined;
      do {
        const page = await env.MEDIA.list({ prefix: `${category}/${event.id}/`, limit: 1000, ...(cursor ? { cursor } : {}) });
        const keys = page.objects.map((object) => object.key);
        if (keys.length) { await env.MEDIA.delete(keys); files += keys.length; }
        cursor = page.truncated ? page.cursor : undefined;
      } while (cursor);
    }
  }
  // Event rows remain, so a failed list/delete is retried on the next run, including objects with no DB pointer.
  return files;
}

// Replaced/removed overlays have no current event pointer. Prune their immutable versions
// at the same event retention boundary; never while a memory or retry can still need them.
async function purgeArchivedFrames(env: Cloudflare.Env, now: number): Promise<number> {
  const rows = await env.DB.prepare("SELECT e.*, ent.access_days AS access_days, ent.package AS package_id, w.wedding_date AS w_date, w.created_at AS w_created FROM events e JOIN weddings w ON w.id=e.wedding_id JOIN entitlements ent ON ent.wedding_id=e.wedding_id").all<EventRow & {access_days:number; package_id:string; w_date:string|null; w_created:number}>();
  let count = 0;
  for (const e of rows.results) {
    const end = eventExpiresAt(e, {wedding_date:e.w_date,created_at:e.w_created} as WeddingRow, e.access_days);
    if (!(e.deleted_at !== null && e.deleted_at < now - DELETED_EVENT_GRACE) && end >= now - (e.package_id === "preview" ? 0 : 30 * DAY)) continue;
    let cursor: string | undefined;
    do {
      const page = await env.MEDIA.list({prefix:`frames/${e.id}/`,limit:1000,...(cursor ? {cursor} : {})});
      if (page.objects.length) { await env.MEDIA.delete(page.objects.map(o => o.key)); count += page.objects.length; }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
  }
  return count;
}

export interface CleanupResult {
  memories: number;
  files: number;
}

/** Deletes the files (R2 takes up to 1000 keys at a time) and then the rows of memories matching `select`. */
async function purge(env: Cloudflare.Env, select: string, bind: unknown[]): Promise<CleanupResult> {
  const out: CleanupResult = { memories: 0, files: 0 };
  for (let round = 0; round < 40; round++) {
    const rows = await env.DB.prepare(`${select} LIMIT 500`).bind(...bind).all<{ id: string; media_key: string | null }>();
    if (!rows.results.length) break;
    const keys = rows.results.map((r) => r.media_key).filter((k): k is string => !!k);
    if (keys.length) await env.MEDIA.delete(keys);
    const ids = rows.results.map((r) => r.id);
    const stmts: D1PreparedStatement[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const part = ids.slice(i, i + 50);
      stmts.push(env.DB.prepare(`DELETE FROM memories WHERE id IN (${part.map(() => "?").join(",")})`).bind(...part));
    }
    await env.DB.batch(stmts);
    out.memories += ids.length;
    out.files += keys.length;
  }
  return out;
}

/**
 * Daily job: removes memories (and their files) once their event's access window has ended, and those of events deleted more
 * than 30 days ago; also prunes counters, one-time codes and sessions that can no longer matter. Event rows are kept, because
 * a deleted event still counts against its wedding's event slots.
 */
export async function cleanup(env: Cloudflare.Env, now: number): Promise<CleanupResult> {
  const expired = await purge(env, "SELECT id, media_key FROM memories WHERE expire_at < ?", [now]);
  const deleted = await purge(
    env,
    "SELECT m.id, m.media_key FROM memories m JOIN events e ON e.id = m.event_id WHERE e.deleted_at IS NOT NULL AND e.deleted_at < ?",
    [now - DELETED_EVENT_GRACE]
  );
  await env.DB.batch([
    env.DB.prepare("DELETE FROM security_events WHERE occurred_at < ?").bind(now - 365 * DAY),
    env.DB.prepare("DELETE FROM rate_limits WHERE window_start < ?").bind(now - 2 * DAY),
    env.DB.prepare("DELETE FROM otp_codes WHERE expires_at < ?").bind(now - DAY),
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ? OR (mfa_at IS NOT NULL AND last_seen <= ?)").bind(now, now - 900000),
    env.DB.prepare("DELETE FROM email_log WHERE kind = 'otp' AND sent_at < ?").bind(now - 30 * DAY)
  ]);
  const covers = await purgeCovers(env, now);
  const orphanFiles = await purgeFreeObjects(env, now);
  const archivedFrames = await purgeArchivedFrames(env, now);
  const total = { memories: expired.memories + deleted.memories, files: expired.files + deleted.files + covers + orphanFiles + archivedFrames };
  console.log("cleanup", JSON.stringify(total));
  return total;
}
