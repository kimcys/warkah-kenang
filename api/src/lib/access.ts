import type { SessionUser } from "./session";
import type { EventRow, WeddingRow } from "./rows";

/** Owner or admin. Anyone else gets null, which routes answer as 404 so existence is not revealed. */
export async function ownedWedding(db: D1Database, user: SessionUser, id: string): Promise<WeddingRow | null> {
  const row = await db.prepare("SELECT * FROM weddings WHERE id = ?").bind(id).first<WeddingRow>();
  if (!row) return null;
  return row.owner_user_id === user.id || user.role === "admin" ? row : null;
}

export async function ownedEvent(db: D1Database, user: SessionUser, id: string): Promise<{ event: EventRow; wedding: WeddingRow } | null> {
  const event = await db.prepare("SELECT * FROM events WHERE id = ? AND deleted_at IS NULL").bind(id).first<EventRow>();
  if (!event) return null;
  const wedding = await ownedWedding(db, user, event.wedding_id);
  return wedding ? { event, wedding } : null;
}
