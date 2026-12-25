// Access window: guests can use the wall until `accessDays` after the majlis date (Percuma 3 days, Premium 14; each event has its own window
// from its own date). After that the wall is locked, but nothing is deleted yet: the couple can still open their dashboard and download
// everything until REMOVAL_DAYS after the date (shared/access.ts), the same for every package. The edge API's daily cleanup removes it then.
// (The legacy Firebase build deletes at the end of the access window: Firestore TTL on `expireAt`, R2 cleanup in workers/media; keep this
// in step with scripts/sync-expiry.mjs for that one.)
import { REMOVAL_DAYS } from "../../shared/access.ts";
const DAY = 24 * 60 * 60 * 1000;

/** Epoch ms when this event's data expires, or null for events that never expire (the demo). */
export function expiresAt(event) {
  if (event.permanent) return null;
  const end = Date.parse(`${event.date}T23:59:59+08:00`);   // majlis day, Malaysia time
  return end + (event.accessDays ?? 14) * DAY;
}

export const isExpired = (event, now = Date.now()) => {
  const at = expiresAt(event);
  return at !== null && now > at;
};

export const daysLeft = (event, now = Date.now()) => {
  const at = expiresAt(event);
  return at === null ? null : Math.max(0, Math.ceil((at - now) / DAY));
};

/** Epoch ms when this event's data is removed (end of the day, Malaysia time, REMOVAL_DAYS after the majlis), or null for the demo. */
export function removesAt(event) {
  if (event.permanent) return null;
  if (Number.isFinite(event.removesAt)) return event.removesAt; // the edge API sends it with the event
  return Date.parse(`${event.date}T23:59:59+08:00`) + REMOVAL_DAYS * DAY;
}
