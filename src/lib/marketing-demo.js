// Local presentation state only. No submission, settings or receipt services.
export const MARKETING_FORMATS = [
  ["photo", "Foto", "photo"], ["strip", "Jalur gambar", "images"],
  ["boomerang", "Boomerang", "camera"], ["video", "Video", "video"],
  ["message", "Ucapan", "wish"], ["voice", "Nota suara", "voice"]
];
export const VENUE_LAYOUTS = [["satu", "Satu gambar"], ["meja", "Meja gambar"], ["galeri", "Galeri"]];
export const VENUE_SECONDS = [5, 7, 10, 15];
export const marketingPreviewState = { panel: "wall", index: 0, tvIndex: 0, seconds: 7, layout: "satu", format: "photo", frame: "polaroid", options: false };
export function captionExcerpt(message, max = 108) {
  const text = String(message || "");
  if (text.length <= max) return { text, excerpt: false };
  const end = text.lastIndexOf(" ", max);
  return { text: text.slice(0, end > max / 2 ? end : max).trimEnd() + "…", excerpt: true };
}
export const nextSample = (index, direction, length) => ((index + direction) % length + length) % length;
export const canPlayVenue = ({ playing, visible, hidden, mobile, panel, viewerOpen }) => Boolean(playing && visible && !hidden && (!mobile || panel === "tv") && !viewerOpen);
