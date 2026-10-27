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
