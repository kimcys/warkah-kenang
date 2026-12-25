import type { EventRow, WeddingRow } from "./rows";
import { eventRemovesAt } from "./views";

const DAY = 86_400_000;
const DELETED_EVENT_GRACE = 30 * DAY; // soft-deleted events keep their data this long, for recovery by an admin
/** Events removed in one run. The rest wait for tomorrow's run; one big wall must not stop the job from finishing. */
export const REMOVE_BATCH = 25;

export interface CleanupResult {
  memories: number;
  files: number;
  /** Events whose data was removed (and marked removed) in this run. */
  events: number;
}

/** Deletes the files (R2 takes up to 1000 keys at a time) and then the rows of memories matching `select`. True when none are left. */
async function purge(env: Cloudflare.Env, select: string, bind: unknown[], out: CleanupResult): Promise<boolean> {
  for (let round = 0; round < 40; round++) {
    const rows = await env.DB.prepare(`${select} LIMIT 500`).bind(...bind).all<{ id: string; media_key: string | null }>();
    if (!rows.results.length) return true;
    const keys = rows.results.map((r) => r.media_key).filter((k): k is string => !!k);
    if (keys.length) await env.MEDIA.delete(keys);
    const ids = rows.results.map((r) => r.id);
    const stmts: D1PreparedStatement[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const part = ids.slice(i, i + 50);
      stmts.push(env.DB.prepare(`DELETE FROM memories WHERE id IN (${part.map(() => "?").join(",")})`).bind(...part)); // reactions and comments go with them
    }
    await env.DB.batch(stmts);
    out.memories += ids.length;
    out.files += keys.length;
  }
  return false; // more than this run's share: the event is finished on the next run
}

/** Every file kept under the event's own prefixes, including old cover and overlay versions and uploads that never got a row. */
async function purgePrefixes(env: Cloudflare.Env, eventId: string, out: CleanupResult): Promise<void> {
  for (const category of ["memories", "covers", "frames"]) {
    let cursor: string | undefined;
    do {
      const page = await env.MEDIA.list({ prefix: `${category}/${eventId}/`, limit: 1000, ...(cursor ? { cursor } : {}) });
      const keys = page.objects.map((object) => object.key);
      if (keys.length) { await env.MEDIA.delete(keys); out.files += keys.length; }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
  }
}

/** The couple's own words in the event settings (the quiz with its answers, the welcome and thank-you notes) go with the memories. */
function scrubSettings(json: string): string {
  let settings: Record<string, unknown> = {};
  try { settings = JSON.parse(json || "{}"); } catch { /* unreadable: start from nothing */ }
  return JSON.stringify({ ...settings, quiz: [], thanks: "", welcome: "" });
}

/**
 * Removes one event's data: its memories and their files (reactions and comments go with them), everything under its R2 prefixes (cover,
 * overlay, old versions), the cover and overlay pointers, the quiz and notes, and any pending notification; then stamps removed_at. Each
 * step can be repeated, and removed_at is set only when everything is gone, so a run that fails half-way is finished by the next one.
 * Returns false when the event has more memories than one run deletes.
 */
async function removeEvent(env: Cloudflare.Env, e: EventRow, now: number, out: CleanupResult): Promise<boolean> {
  if (!(await purge(env, "SELECT id, media_key FROM memories WHERE event_id = ?", [e.id], out))) return false;
  await purgePrefixes(env, e.id, out);
  await env.DB.batch([
    env.DB.prepare("UPDATE events SET cover_key = NULL, frame_key = NULL, settings_json = ?, removed_at = ? WHERE id = ? AND removed_at IS NULL").bind(scrubSettings(e.settings_json), now, e.id),
    env.DB.prepare("DELETE FROM push_events WHERE event_id = ?").bind(e.id)
  ]);
  out.events++;
  return true;
}

/**
 * The events whose data is due to go: 60 days after their own date (shared/access.ts REMOVAL_DAYS), whatever the package, or 30 days after
 * the couple deleted them. The wall locked long before (the package's accessDays); between the two the couple can still download. Events
 * already removed are never looked at again, so this pass only ever covers the last couple of months of events.
 */
async function dueEvents(env: Cloudflare.Env, now: number): Promise<EventRow[]> {
  const rows = await env.DB.prepare(
    "SELECT e.*, w.wedding_date AS w_date, w.created_at AS w_created FROM events e JOIN weddings w ON w.id = e.wedding_id WHERE e.removed_at IS NULL ORDER BY e.created_at"
  ).all<EventRow & { w_date: string | null; w_created: number }>();
  return rows.results.filter((r) => {
    const wedding = { wedding_date: r.w_date, created_at: r.w_created } as WeddingRow;
    return eventRemovesAt(r, wedding) < now || (r.deleted_at !== null && r.deleted_at < now - DELETED_EVENT_GRACE);
  });
}

/**
 * Daily job: removes the data of every event that has reached its removal day (at most REMOVE_BATCH events a run; the rest follow the next
 * day), and prunes counters, one-time codes and sessions that can no longer matter. Event rows are kept, marked removed, because a deleted
 * event still counts against its wedding's event slots and the orders still point at the wedding. One event failing does not stop the
 * others; the first error is thrown at the end, so the run is seen to have failed and the event is tried again tomorrow.
 */
export async function cleanup(env: Cloudflare.Env, now: number): Promise<CleanupResult> {
  const total: CleanupResult = { memories: 0, files: 0, events: 0 };
  let failure: unknown = null;
  for (const event of (await dueEvents(env, now)).slice(0, REMOVE_BATCH)) {
    try {
      await removeEvent(env, event, now, total);
    } catch (err) {
      console.error("event removal failed", event.id, (err as Error).message);
      failure ??= err;
    }
  }
  await env.DB.batch([
    env.DB.prepare("DELETE FROM security_events WHERE occurred_at < ?").bind(now - 365 * DAY),
    env.DB.prepare("DELETE FROM rate_limits WHERE window_start < ?").bind(now - 2 * DAY),
    env.DB.prepare("DELETE FROM otp_codes WHERE expires_at < ?").bind(now - DAY),
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ? OR (mfa_at IS NOT NULL AND last_seen <= ?)").bind(now, now - 900000),
    env.DB.prepare("DELETE FROM email_log WHERE kind = 'otp' AND sent_at < ?").bind(now - 30 * DAY)
  ]);
  console.log("cleanup", JSON.stringify(total));
  if (failure) throw failure;
  return total;
}
