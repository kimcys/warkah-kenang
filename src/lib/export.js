import { displayNames } from "./names.js";
import { makeZip } from "./zip.js";
import { messageCard, toneOf } from "./frames.js";

const safe = (s) => String(s || "tetamu").normalize("NFKD").replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").slice(0, 30) || "tetamu";
const pad = (n) => String(n).padStart(3, "0");
const extOf = (blob, url) => {
  const fromUrl = /\.(jpg|webm|mp4|m4a|ogg)(?:$|\?)/i.exec(url || "")?.[1];
  if (fromUrl) return fromUrl.toLowerCase();
  const t = blob.type || "";
  if (t.startsWith("image/")) return ({"image/png":"png","image/webp":"webp"})[t]||"jpg";
  if (t.includes("webm")) return "webm";
  if (t.includes("ogg")) return "ogg";
  return t.startsWith("video/") ? "mp4" : "m4a";
};

/** Everything the couple approved, as one ZIP: gambar/, video/, suara/, kad/ (each written wish as a card image) and ucapan.txt (all wishes + captions). */
export async function buildKeepsakeZip({ event, memories, onProgress }) {
  const approved = [...memories].filter((m) => m.status === "approved").sort((a, b) => a.createdAt - b.createdAt);
  const files = [];
  const lines = [`Kenangan ${displayNames(event.couple.firstFull, event.couple.second ? event.couple.secondFull : "")} · ${event.dateLabel}`, ""];
  const counters = { gambar: 0, video: 0, suara: 0, kad: 0 };
  for (const m of approved) {
    const date = new Date(m.createdAt);
    const who = m.name || "Tetamu";
    if (m.type === "message") {
      lines.push(`${who}: ${m.message}`, "");
      try {
        const card = await messageCard({ event, name: m.name, message: m.message, tone: toneOf(m) });
        files.push({ name: `kad/${pad(++counters.kad)}-${safe(who)}.jpg`, data: card, date });
      } catch { /* the text is still in ucapan.txt */ }
      continue;
    }
    if (!m.mediaUrl) continue;
    const response=await fetch(m.mediaUrl);if(!response.ok)throw new Error("media_download_failed");const blob = await response.blob();
    const folder = m.type === "voice" ? "suara" : m.type === "video" || m.type === "boomerang" ? "video" : "gambar";
    const name = `${folder}/${pad(++counters[folder])}-${safe(who)}.${extOf(blob, m.mediaUrl)}`;
    files.push({ name, data: blob, date });
    if (m.message) lines.push(`${who} (${name}): ${m.message}`, "");
    if (m.captions) lines.push(`Sari kata (${name}): ${m.captions}`, "");
  }
  files.push({ name: "ucapan.txt", data: new TextEncoder().encode(lines.join("\n")), date: new Date() });
  return { blob: await makeZip(files, onProgress), counts: { ...counters, ucapan: approved.filter((m) => m.type === "message").length } };
}

export function saveBlob(blob, filename) {
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: filename });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
