// The couple's review queue: which waiting memories are ticked, and what can be done with a memory from its detail sheet.
// Pure, so it is tested without a browser.

/** The ticked rows after the list of waiting memories changed: only those still waiting. An empty selection stays empty. */
export const keepSelection = (selected, pendingIds) => new Set([...selected].filter((id) => pendingIds.includes(id)));

/** "Pilih semua" when not everything is ticked, otherwise "Nyahpilih semua". */
export const toggleAll = (selected, pendingIds) => (pendingIds.length && pendingIds.every((id) => selected.has(id)) ? new Set() : new Set(pendingIds));

/** What the couple can do with one memory, by where it stands: waiting, live ("approved") or hidden ("rejected"). */
export const moderationActions = (status) => (status === "approved" ? ["hide", "delete"] : status === "rejected" ? ["approve", "delete"] : ["approve", "reject", "delete"]);

/** Comments can only be read once a memory is live. */
export const commentsReadable = (status) => status === "approved";

/** Which list a memory belongs to: waiting for the couple, live on the wall, or hidden ("rejected" in the API). */
export const bucketOf = (m) => (m.status === "approved" ? "approved" : m.status === "rejected" ? "hidden" : "pending");

/**
 * What a horizontal drag on a row means: right approves, left takes it away. It must go far enough (`min` px) and mostly sideways, so
 * scrolling the list with a thumb never changes a memory by accident.
 */
export function swipeAction(dx, dy, min = 72) {
  if (Math.abs(dx) < min || Math.abs(dx) < Math.abs(dy) * 1.6) return null;
  return dx > 0 ? "approve" : "reject";
}

/** J / ArrowDown moves down the queue, K / ArrowUp moves up; the cursor stays inside the list. -1 means no row is current yet. */
export function moveCursor(cursor, length, key) {
  if (!length) return -1;
  const down = key === "j" || key === "J" || key === "ArrowDown";
  const up = key === "k" || key === "K" || key === "ArrowUp";
  if (!down && !up) return cursor;
  if (cursor < 0) return down ? 0 : length - 1;
  return Math.min(length - 1, Math.max(0, cursor + (down ? 1 : -1)));
}

/** To undo a change, put each memory back to where it was: ids grouped by their previous status, so one request per status. */
export function undoGroups(prev, ids) {
  const groups = new Map();
  for (const id of ids) { const s = prev.get(id); if (!s) continue; (groups.get(s) || groups.set(s, []).get(s)).push(id); }
  return [...groups].map(([status, list]) => ({ status, ids: list }));
}
