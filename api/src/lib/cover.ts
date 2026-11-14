import type { EventRow } from "./rows";

/** The cover photo's R2 key is covers/<eventId>/<time>.<ext>; the time makes every upload a new address, so caches never serve an old cover. */
export const coverKey = (eventId: string, now: number, ext: string) => `covers/${eventId}/${now}.${ext}`;

/** The version a cover URL carries (the upload time), or null when the event has no cover. */
export function coverVersion(e: Pick<EventRow, "cover_key">): string | null {
  const m = e.cover_key?.match(/\/(\d+)\.[a-z]+$/);
  return m ? m[1] : null;
}

/** Where guests load the cover from, relative to the site; null without one. Served by mediaRoutes in routes/memories.ts. */
export function coverUrl(e: Pick<EventRow, "slug" | "cover_key">): string | null {
  const v = coverVersion(e);
  return v ? `/media/${e.slug}/cover-${v}` : null;
}

/** The key of a couple's own camera frame (a transparent PNG). Like a cover, each upload is a new address. */
export const frameKey = (eventId: string, now: number, nonce?: string) => `frames/${eventId}/${now}${nonce ? `-${nonce}` : ""}.png`;

export function frameVersion(e: Pick<EventRow, "frame_key">): string | null {
  const m = e.frame_key?.match(/\/(\d+(?:-[a-f0-9-]{36})?)\.png$/);
  return m ? m[1] : null;
}

/** Where guests load the frame overlay from; null when the event has none. */
export function frameOverlayUrl(e: Pick<EventRow, "slug" | "frame_key">): string | null {
  const v = frameVersion(e);
  return v ? `/media/${e.slug}/frame-${v}` : null;
}
