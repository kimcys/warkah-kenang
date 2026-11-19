// The camera frames a guest can pick from, and which of them a given event offers. The app mirrors this in src/lib/frame-list.js
// (a test keeps the two the same). A frame is drawn on the guest's phone; the server only decides which ids an event offers.
export const FRAME_IDS = ["polaroid", "themed", "songket", "botani", "kertas", "marun", "minimal", "custom", "strip-cream", "strip-maroon", "strip-soft", "strip-accent", "strip-white", "strip-black", "strip-blush", "strip-sage", "strip-navy", "strip-gold", "strip-film", "strip-pos-udara-v1", "strip-warta-pengantin-v1", "strip-pas-pelepasan-v1", "strip-tiket-wayang-v1", "strip-filem-negatif-v1", "strip-tayangan-perdana-v1", "strip-lagu-kita-v1", "strip-polaroid-v1", "strip-receipt-v1", "strip-stamps-v1", "strip-photograph-v1", "strip-torn-v1", "strip-library-v1", "strip-lace-v1", "strip-favourite-v1", "strip-gingham-v1", "strip-save-point-v1", "strip-stripes-v1", "strip-confetti-v1", "strip-passport-v1", "strip-hearts-v1", "strip-washi-v1", "strip-admit-v1", "strip-magazine-v1", "strip-moment-v1", "strip-letters-v1", "strip-our-story-v1", "strip-capture-v1", "strip-happy-v1", "strip-series-v1", "none"] as const;
export type FrameId = (typeof FRAME_IDS)[number];

/** What an event offers until its couple chooses: the original five. */
export const DEFAULT_FRAMES: readonly FrameId[] = ["polaroid", "themed", "strip-cream", "strip-maroon", "strip-soft", "strip-black", "strip-sage", "strip-film", "none"];

export const NEW_EVENT_FRAMES: readonly FrameId[] = ["polaroid", "themed", "strip-pos-udara-v1", "strip-warta-pengantin-v1", "strip-pas-pelepasan-v1", "strip-tiket-wayang-v1", "strip-filem-negatif-v1", "strip-tayangan-perdana-v1", "strip-lagu-kita-v1", "strip-polaroid-v1", "none"];

export const isStripFrame = (id: string) => id.startsWith("strip");

/**
 * The frames a guest may use: the couple's choice, in their order (the first is the default), kept within what the package allows.
 * A package's frame limit (null = no limit) applies to the list whether the couple chose it or it is the default.
 */
export function effectiveFrames(chosen: readonly string[] | undefined | null, cap: number | null): FrameId[] {
  const valid = [...new Set(chosen ?? [])].filter((f): f is FrameId => (FRAME_IDS as readonly string[]).includes(f));
  const list = valid.length ? valid : [...DEFAULT_FRAMES];
  return cap == null ? list : list.slice(0, Math.max(1, cap));
}
