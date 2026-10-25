// Reaction picker shared by the stores and the wall. One reaction per device per memory (tap again to remove).
export const REACTIONS = ["❤️", "😂", "🥹", "👏", "🔥"];
export const DEFAULT_REACTION = "❤️";   // what an old "heart" document counts as

/** Sum of all reactions in a { emoji: count } map. */
export const totalReactions = (counts = {}) => Object.values(counts).reduce((n, v) => n + v, 0);

/** Reactions on this device: { memoryId: emoji }. Old installs stored a plain array of liked ids, which were hearts. */
export function readMine(slug) {
  try {
    const map = JSON.parse(localStorage.getItem(`kenang-react-${slug}`)) || {};
    for (const id of JSON.parse(localStorage.getItem(`kenang-liked-${slug}`)) || []) map[id] ||= DEFAULT_REACTION;
    return map;
  } catch { return {}; }
}
export function writeMine(slug, map) {
  try { localStorage.setItem(`kenang-react-${slug}`, JSON.stringify(map)); localStorage.removeItem(`kenang-liked-${slug}`); } catch { /* private mode */ }
}
