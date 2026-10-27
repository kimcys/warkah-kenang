// Access window: the couple and guests can use the wall until `accessDays` after the majlis date (both paid packages: 14 days;
// each event has its own window from its own date). After that the data is deleted (Firestore TTL on `expireAt`, daily R2 cleanup in workers/media).
// Keep this in step with scripts/sync-expiry.mjs, which builds the same dates for the Worker.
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
