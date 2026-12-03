// A guest's own memories on this phone. The wall only ever lists memories that are live, so a memory still waiting for the couple's
// approval would vanish from the guest's own view. This remembers what the guest sent (a small thumbnail, not the file) so the wall can
// show it to them, and only them, as waiting; once it appears on the wall it is marked "Baru · anda". Kept for three days.

import { currentDemoVariant, matchesDemoVariant } from './demo-context.js';
export const MINE_DAYS = 3;
const KEEP = 20;
const key = (slug) => `kenang-mine-${slug}`;

/** What this phone sent to this event in the last three days, newest first. */
function readAll(storage, slug, now) {
  try {
    const list = JSON.parse(storage?.getItem(key(slug)) || "[]");
    return list.filter((e) => e && e.id && now - e.createdAt < MINE_DAYS * 86400000).sort((a, b) => b.createdAt - a.createdAt);
  } catch { return []; }
}
export function readMine(storage, slug, now = Date.now(), demoVariant = currentDemoVariant()) {
  return readAll(storage, slug, now).filter(entry => slug !== 'demo' || matchesDemoVariant(entry, demoVariant));
}

/** entry: { id, type, name, message, thumb, createdAt }. The thumbnail is a small data URL for photos; other types draw their own face. */
export function rememberMine(storage, slug, entry, now = Date.now()) {
  try {
    const rest = readAll(storage, slug, now).filter((e) => e.id !== entry.id);
    storage?.setItem(key(slug), JSON.stringify([{ createdAt: now, ...entry }, ...rest].slice(0, KEEP)));
  } catch { /* private mode or full: the guest just will not see their waiting memory */ }
}

/**
 * Takes the live memories and this phone's own list: marks the live ones that are the guest's (`mine: true`), and returns the ones not
 * live yet as `waiting`, for the wall to show with a dashed edge.
 */
export function mergeMine(items, mine) {
  const ids = new Set(mine.map((e) => e.id));
  const live = new Set(items.map((m) => m.id));
  return {
    items: items.map((m) => (ids.has(m.id) ? { ...m, mine: true, clientId: mine.find((e) => e.id === m.id)?.clientId } : m)),
    waiting: mine.filter((e) => !live.has(e.id))
  };
}

/** Takes a memory off this phone's own list (the guest deleted it). */
export function forgetMine(storage, slug, id, now = Date.now()) {
  try { storage?.setItem(key(slug), JSON.stringify(readAll(storage, slug, now).filter((e) => e.id !== id))); } catch { /* storage unavailable */ }
}
/** Keeps this phone's copy of a memory in step after the guest edited it. */
export function updateMine(storage, slug, id, patch, now = Date.now()) {
  try { storage?.setItem(key(slug), JSON.stringify(readAll(storage, slug, now).map((e) => (e.id === id ? { ...e, ...patch } : e)))); } catch { /* storage unavailable */ }
}
