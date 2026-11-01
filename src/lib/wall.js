// The live wall (/<slug>/slideshow): what the couple can set, and how a pasted YouTube address becomes a music player.
// Pure, so it is tested without a browser. The server checks the same shape (api/src/lib/validate.ts).
export const WALL_DEFAULTS = { layout: "meja", seconds: 7, showWishes: true, showQr: true, showTicker: true, musicUrl: "" };
export const WALL_SECONDS = [5, 7, 10, 15];
export const WALL_LAYOUTS = [["meja", "Meja cetakan", "Cetakan terletak di atas meja dan bergerak perlahan. Kenangan baharu keluar dari sampul."], ["satu", "Satu gambar", "Satu kenangan besar pada satu masa, dengan ucapan di sebelah."], ["galeri", "Galeri", "Beberapa kenangan serentak, satu demi satu bertukar."]];

/** Only addresses on YouTube's own domains are accepted. Same test as the server's. */
export const MUSIC_HOST = /^https:\/\/((www|m|music)\.)?(youtube\.com|youtu\.be)\//i;

/** Whatever was saved (maybe older, maybe damaged) becomes a complete, valid setting. */
export function normalizeWall(raw) {
  const d = WALL_DEFAULTS;
  if (!raw || typeof raw !== "object") return { ...d };
  const flag = (v, fallback) => (typeof v === "boolean" ? v : fallback);
  return {
    layout: WALL_LAYOUTS.some(([id]) => id === raw.layout) ? raw.layout : d.layout,
    seconds: WALL_SECONDS.includes(raw.seconds) ? raw.seconds : d.seconds,
    showWishes: flag(raw.showWishes, d.showWishes),
    showQr: flag(raw.showQr, d.showQr),
    showTicker: flag(raw.showTicker, d.showTicker),
    musicUrl: typeof raw.musicUrl === "string" && MUSIC_HOST.test(raw.musicUrl.trim()) ? raw.musicUrl.trim().slice(0, 200) : ""
  };
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const LIST_ID = /^[A-Za-z0-9_-]{10,64}$/;

/** A playlist or a single video from a pasted YouTube address; null for anything else. */
export function parseYouTube(input) {
  let url;
  try { url = new URL(String(input).trim()); } catch { return null; }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^(www|m|music)\./, "");
  if (host === "youtu.be") {
    const id = url.pathname.slice(1);
    const list = url.searchParams.get("list");
    if (list && LIST_ID.test(list)) return { kind: "playlist", id: list };
    return VIDEO_ID.test(id) ? { kind: "video", id } : null;
  }
  if (host !== "youtube.com") return null;
  const list = url.searchParams.get("list");
  if (list && LIST_ID.test(list)) return { kind: "playlist", id: list };
  const v = url.searchParams.get("v");
  if (v && VIDEO_ID.test(v)) return { kind: "video", id: v };
  const embed = url.pathname.match(/^\/embed\/([A-Za-z0-9_-]{11})$/);
  return embed ? { kind: "video", id: embed[1] } : null;
}

/** The player address for the wall: starts on its own (after the couple taps Mula), loops, uses YouTube's no-cookie host. */
export function musicEmbed(parsed) {
  if (!parsed) return "";
  const base = "https://www.youtube-nocookie.com/embed";
  return parsed.kind === "playlist"
    ? `${base}/videoseries?list=${parsed.id}&autoplay=1&loop=1&rel=0`
    : `${base}/${parsed.id}?autoplay=1&loop=1&playlist=${parsed.id}&rel=0`;
}
