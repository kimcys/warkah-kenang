import { NEW_EVENT_FRAMES } from "../../../shared/frames";
import { isValidSlug } from "../../../shared/slugs";
import { generateEventCode, hashtagFor, randomSuffix, slugify } from "./text";
import { DEFAULT_SETTINGS, type EventRow, type WeddingRow } from "./rows";

export interface NewEvent {
  name: string;
  startsAt: number | null;
  slug?: string;
  hashtag?: string;
}

export type CreateEventResult = { ok: true; event: EventRow } | { ok: false; error: "invalid_slug" | "slug_taken" | "event_limit" };

export const dayStartMs = (ymd: string) => Date.parse(`${ymd}T00:00:00+08:00`);

/**
 * Creates an event if the wedding still has a free slot. The slot check and the insert are ONE statement, so two
 * simultaneous requests cannot both take the last slot. Soft-deleted events still count: deleting does not give a slot back.
 */
export async function createEvent(db: D1Database, wedding: WeddingRow, input: NewEvent, now: number): Promise<CreateEventResult> {
  const explicit = input.slug !== undefined;
  if (explicit && !isValidSlug(input.slug!)) return { ok: false, error: "invalid_slug" };

  const base = explicit ? input.slug! : slugify(`${wedding.partner1}-${wedding.partner2}-${input.name}`).slice(0, 36).replace(/-+$/, "");
  const hashtag = input.hashtag ? `#${input.hashtag.replace(/^#/, "")}` : hashtagFor(wedding.partner1, wedding.partner2);
  const id = crypto.randomUUID();

  for (let attempt = 0; attempt < 6; attempt++) {
    let slug = attempt === 0 ? base : `${base.slice(0, 34)}-${randomSuffix(4)}`;
    if (!isValidSlug(slug)) slug = `event-${randomSuffix(6)}`; // empty, too short or reserved after slugifying
    try {
      const res = await db
        .prepare(
          "INSERT INTO events (id, wedding_id, slug, name, starts_at, hashtag, event_code, settings_json, accepting_uploads, created_at) " +
            "SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, 1, ?9 " +
            "WHERE (SELECT COUNT(*) FROM events WHERE wedding_id = ?2) < COALESCE((SELECT event_slots FROM entitlements WHERE wedding_id = ?2), 0)"
        )
        .bind(id, wedding.id, slug, input.name, input.startsAt, hashtag, generateEventCode(), JSON.stringify({ ...DEFAULT_SETTINGS, frames: [...NEW_EVENT_FRAMES] }), now)
        .run();
      if (res.meta.changes === 0) return { ok: false, error: "event_limit" };
      const event = await db.prepare("SELECT * FROM events WHERE id = ?").bind(id).first<EventRow>();
      return { ok: true, event: event! };
    } catch (err) {
      const msg = String((err as Error).message);
      if (msg.includes("events.slug")) {
        if (explicit) return { ok: false, error: "slug_taken" };
        continue;
      }
      if (msg.includes("events.event_code")) continue;
      throw err;
    }
  }
  return { ok: false, error: "slug_taken" };
}

import { getEntitlement } from "./entitlements";
import { eventExpiresAt } from "./views";

/**
 * Memories carry their own expire_at (the daily cleanup deletes by it). When something that moves an event's window changes
 * (its date, the wedding date, an upgrade to more access days), stamp every memory of the wedding's events again.
 */
export async function syncExpiry(db: D1Database, weddingId: string): Promise<void> {
  const wedding = await db.prepare("SELECT * FROM weddings WHERE id = ?").bind(weddingId).first<WeddingRow>();
  const ent = await getEntitlement(db, weddingId);
  if (!wedding || !ent) return;
  const events = await db.prepare("SELECT * FROM events WHERE wedding_id = ?").bind(weddingId).all<EventRow>();
  if (!events.results.length) return;
  await db.batch(
    events.results.map((e) => db.prepare("UPDATE memories SET expire_at = ? WHERE event_id = ?").bind(eventExpiresAt(e, wedding, ent.access_days), e.id))
  );
}
