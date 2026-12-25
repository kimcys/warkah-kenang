import type { SessionUser } from "./session";
import type { EventRow, WeddingRow } from "./rows";

/** Owner or admin. Anyone else gets null, which routes answer as 404 so existence is not revealed. */
export async function ownedWedding(db: D1Database, user: SessionUser, id: string): Promise<WeddingRow | null> {
  const row = await db.prepare("SELECT * FROM weddings WHERE id = ?").bind(id).first<WeddingRow>();
  if (!row) return null;
  return row.owner_user_id === user.id || user.role === "admin" ? row : null;
}

export async function ownedEvent(db: D1Database, user: SessionUser, id: string): Promise<{ event: EventRow; wedding: WeddingRow } | null> {
  const event = await db.prepare("SELECT * FROM events WHERE id = ? AND deleted_at IS NULL AND removed_at IS NULL").bind(id).first<EventRow>();
  if (!event) return null;
  const wedding = await ownedWedding(db, user, event.wedding_id);
  return wedding ? { event, wedding } : null;
}

import type { EntitlementRow } from "./rows";
import { UPLOAD_WINDOW, uploadWindow } from "../../../shared/access";
import { eventDate, eventExpiresAt } from "./views";

export interface EventContext {
  event: EventRow;
  wedding: WeddingRow;
  ent: EntitlementRow;
}

/** The event a guest's slug points at, with its wedding and package. Deleted events, and events whose data has been removed, do not exist. */
export async function contextBySlug(db: D1Database, slug: string): Promise<EventContext | null> {
  const event = await db.prepare("SELECT * FROM events WHERE slug = ? AND deleted_at IS NULL AND removed_at IS NULL").bind(slug.toLowerCase()).first<EventRow>();
  if (!event) return null;
  const wedding = await db.prepare("SELECT * FROM weddings WHERE id = ?").bind(event.wedding_id).first<WeddingRow>();
  const ent = await db.prepare("SELECT * FROM entitlements WHERE wedding_id = ?").bind(event.wedding_id).first<EntitlementRow>();
  return wedding && ent ? { event, wedding, ent } : null;
}

export async function contextById(db: D1Database, eventId: string): Promise<EventContext | null> {
  const event = await db.prepare("SELECT * FROM events WHERE id = ? AND deleted_at IS NULL AND removed_at IS NULL").bind(eventId).first<EventRow>();
  if (!event) return null;
  const wedding = await db.prepare("SELECT * FROM weddings WHERE id = ?").bind(event.wedding_id).first<WeddingRow>();
  const ent = await db.prepare("SELECT * FROM entitlements WHERE wedding_id = ?").bind(event.wedding_id).first<EntitlementRow>();
  return wedding && ent ? { event, wedding, ent } : null;
}

/** Whether this event's own access window has ended, and whether the couple is still taking uploads. */
export function windowState(ctx: EventContext, now: number) {
  const expiresAt = eventExpiresAt(ctx.event, ctx.wedding, ctx.ent.access_days);
  const expired = now > expiresAt;
  // The guest schedule (shared/access.ts): the day before the majlis with a small ceiling, then the day itself and two days after. `open`
  // is whether a guest may upload right now; the couple's own uploads only look at `expired`.
  const { phase } = uploadWindow(eventDate(ctx.event, ctx.wedding), now);
  const scheduled = phase === "early" || phase === "open";
  return {
    expiresAt, expired, phase,
    open: ctx.event.accepting_uploads === 1 && !expired && scheduled,
    /** The ceiling on guest memories while the phase is "early"; null otherwise. */
    earlyCap: phase === "early" ? UPLOAD_WINDOW.earlyCap : null
  };
}
