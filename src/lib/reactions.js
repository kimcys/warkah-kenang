// Reactions shared by the stores and the wall. One per device per memory (tap the same one again to remove it).
export const REACTIONS = ["❤️", "😂", "🤲", "😍", "🔥", "🥹", "👏"];
export const LEGACY_REACTIONS = [];   // none now: every emoji ever offered is in REACTIONS
export const ALL_REACTIONS = [...REACTIONS, ...LEGACY_REACTIONS];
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
