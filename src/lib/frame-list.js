// The camera frames, as the app knows them. Keep in step with shared/frames.ts (a test checks the ids, the default list and the rule).
export const FRAME_IDS = ["polaroid", "themed", "songket", "botani", "kertas", "marun", "minimal", "custom", "strip-cream", "strip-maroon", "none"];
export const DEFAULT_FRAMES = ["polaroid", "themed", "strip-cream", "strip-maroon", "none"];
export const isStripFrame = (id) => String(id).startsWith("strip");

/** Names in Bahasa Malaysia. Guest screens pass them through t(); the couple's dashboard shows them as they are. */
export const FRAME_NAMES = {
  polaroid: "Polaroid", themed: "Tema", songket: "Songket", botani: "Botani", kertas: "Kertas", marun: "Marun", minimal: "Minimal", custom: "Bingkai sendiri",
  "strip-cream": "Strip krim", "strip-maroon": "Strip marun", none: "Tiada"
};

/** What each frame looks like, in a few words, for the couple's picker. */
export const FRAME_BLURBS = {
  polaroid: "Kad krim dengan nama anda berdua di bawah", themed: "Mengikut warna dan tema kad anda", songket: "Jalur tenunan emas di atas dan bawah",
  botani: "Ranting daun di tepi gambar", kertas: "Kertas bertekstur dengan bingkai berganda", marun: "Bingkai tebal dalam warna utama anda",
  minimal: "Putih bersih, nama kecil di bawah", custom: "Rekaan anda sendiri (PNG lutsinar)", "strip-cream": "1 hingga 6 gambar, kertas krim", "strip-maroon": "1 hingga 6 gambar, kertas warna utama", none: "Gambar sahaja, tanpa bingkai"
};

/** Same rule as effectiveFrames in shared/frames.ts. */
export function effectiveFrames(chosen, cap) {
  const valid = [...new Set(chosen ?? [])].filter((f) => FRAME_IDS.includes(f));
  const list = valid.length ? valid : [...DEFAULT_FRAMES];
  return cap == null ? list : list.slice(0, Math.max(1, cap));
}

/** What a guest's phone offers: the ids the server sent, or the original five for events that do not send any (older events). */
export const framesFor = (event) => effectiveFrames(event?.frameIds, null);
