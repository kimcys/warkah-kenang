import { STRIP_DESIGNS } from "./strip-catalog.js";
// The camera frames, as the app knows them. Keep in step with shared/frames.ts (a test checks the ids, the default list and the rule).
export const FRAME_IDS = ["polaroid", "themed", "songket", "botani", "kertas", "marun", "minimal", "custom", "strip-cream", "strip-maroon", "strip-soft", "strip-accent", "strip-white", "strip-black", "strip-blush", "strip-sage", "strip-navy", "strip-gold", "strip-film", "strip-pos-udara-v1", "strip-warta-pengantin-v1", "strip-pas-pelepasan-v1", "strip-tiket-wayang-v1", "strip-filem-negatif-v1", "strip-tayangan-perdana-v1", "strip-lagu-kita-v1", "strip-polaroid-v1", "strip-receipt-v1", "strip-stamps-v1", "strip-photograph-v1", "strip-torn-v1", "strip-library-v1", "strip-lace-v1", "strip-favourite-v1", "strip-gingham-v1", "strip-save-point-v1", "strip-stripes-v1", "strip-confetti-v1", "strip-passport-v1", "strip-hearts-v1", "strip-washi-v1", "strip-admit-v1", "strip-magazine-v1", "strip-moment-v1", "strip-letters-v1", "strip-our-story-v1", "strip-capture-v1", "strip-happy-v1", "strip-series-v1", "none"];
export const DEFAULT_FRAMES = ["polaroid", "themed", "strip-cream", "strip-maroon", "strip-soft", "strip-black", "strip-sage", "strip-film", "none"];
export const NEW_EVENT_FRAMES = ["polaroid", "themed", "strip-pos-udara-v1", "strip-warta-pengantin-v1", "strip-pas-pelepasan-v1", "strip-tiket-wayang-v1", "strip-filem-negatif-v1", "strip-tayangan-perdana-v1", "strip-lagu-kita-v1", "strip-polaroid-v1", "none"];

export const isStripFrame = (id) => String(id).startsWith("strip");

/** Frames for a selfie ("Ambil swafoto"): no frame first (the default), then the white Polaroid, then single-photo versions of the designed strips that suit one picture. */
export const SELFIE_FRAMES = ["none", "polaroid", "strip-pos-udara-v1", "strip-tiket-wayang-v1", "strip-filem-negatif-v1", "strip-photograph-v1", "strip-receipt-v1", "strip-stamps-v1", "strip-magazine-v1", "strip-capture-v1", "strip-admit-v1", "strip-tayangan-perdana-v1", "strip-lagu-kita-v1", "strip-warta-pengantin-v1"];

/** Frame names: single-photo frames in Bahasa Malaysia (shown through t()); photo strips are named in English in both languages. */
export const FRAME_NAMES = {
  polaroid: "Polaroid", themed: "Tema", songket: "Songket", botani: "Botani", kertas: "Kertas", marun: "Marun", minimal: "Minimal", custom: "Bingkai sendiri",
  "strip-cream": "Cream Strip", "strip-maroon": "Theme Colour Strip", "strip-soft": "Soft Theme Strip", "strip-accent": "Theme Accent Strip", "strip-white": "White Strip", "strip-black": "Black Strip", "strip-blush": "Pink Strip", "strip-sage": "Sage Strip", "strip-navy": "Navy Strip", "strip-gold": "Gold Strip", "strip-film": "Film Strip", none: "Tiada"
};

/** What each frame looks like, in a few words, for the couple's picker. */
export const FRAME_BLURBS = {
  polaroid: "Cetakan putih klasik, nama ditulis tangan di bawah", themed: "Mengikut warna dan tema kad anda", songket: "Jalur tenunan emas di atas dan bawah",
  botani: "Ranting daun di tepi gambar", kertas: "Kertas bertekstur dengan bingkai berganda", marun: "Bingkai tebal dalam warna utama anda",
  minimal: "Putih bersih, nama kecil di bawah", custom: "Rekaan anda sendiri (PNG lutsinar)", "strip-cream": "1 hingga 6 gambar, kertas krim", "strip-maroon": "1 hingga 6 gambar, kertas warna utama tema", "strip-soft": "1 hingga 6 gambar, kertas warna lembut tema", "strip-accent": "1 hingga 6 gambar, kertas warna aksen tema", "strip-white": "1 hingga 6 gambar, kertas putih bersih", "strip-black": "1 hingga 6 gambar, kertas hitam dan garis emas", "strip-blush": "1 hingga 6 gambar, kertas merah jambu", "strip-sage": "1 hingga 6 gambar, kertas hijau sage", "strip-navy": "1 hingga 6 gambar, kertas biru tua", "strip-gold": "1 hingga 6 gambar, kertas emas lembut", "strip-film": "1 hingga 6 gambar, jalur filem berlubang", none: "Gambar sahaja, tanpa bingkai"
};

for (const d of STRIP_DESIGNS) { FRAME_NAMES[d.id] = d.name; FRAME_BLURBS[d.id] = d.description; }

/** Same rule as effectiveFrames in shared/frames.ts. */
export function effectiveFrames(chosen, cap) {
  const valid = [...new Set(chosen ?? [])].filter((f) => FRAME_IDS.includes(f));
  const list = valid.length ? valid : [...DEFAULT_FRAMES];
  return cap == null ? list : list.slice(0, Math.max(1, cap));
}

/** What a guest's phone offers: the ids the server sent, or the original five for events that do not send any (older events). */
export const framesFor = (event) => effectiveFrames(event?.frameIds, null);

/** Removing a PNG must still leave a single-photo choice, matching the API's default fallback. */
export function framesAfterOverlayRemoval(chosen) {
  const rest = effectiveFrames(chosen, null).filter(id => id !== "custom");
  return rest.some(id => !isStripFrame(id)) ? rest : [...DEFAULT_FRAMES];
}
