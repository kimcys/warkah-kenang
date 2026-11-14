// Captions for video messages: plain text (typed, or filled in by the browser's speech recognition while recording),
// shown a few words at a time across the clip so a relative who cannot hear it well can still follow.
import { h } from "./dom.js";
import { getLang } from "./i18n.js";

/** Split into chunks of about `words` words, breaking at sentence ends where it helps. */
export function chunks(text, words = 7) {
  const out = [];
  for (const sentence of String(text || "").replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/)) {
    const w = sentence.split(" ").filter(Boolean);
    for (let i = 0; i < w.length; i += words) out.push(w.slice(i, i + words).join(" "));
  }
  return out;
}

/** An overlay for `video` (append it next to the video). It follows playback with timeupdate. */
export function captionOverlay(video, text) {
  let parts = chunks(text);
  const el = h("div", { class: "cc", "aria-live": "off", hidden: !parts.length });
  const show = () => {
    if (!parts.length || !video.duration) return;
    const i = Math.min(parts.length - 1, Math.floor((video.currentTime / video.duration) * parts.length));
    el.textContent = parts[i];
  };
  video.addEventListener("timeupdate", show);
  video.addEventListener("loadedmetadata", show);
  video.addEventListener("seeked", show);
  el.setText = value => { parts = chunks(value); if (!parts.length) el.textContent = ""; el.hidden = !parts.length; show(); };
  el.destroy = () => { video.removeEventListener("timeupdate", show); video.removeEventListener("loadedmetadata", show); video.removeEventListener("seeked", show); };
  return el;
}

/** Live speech-to-text while recording (Chrome, Android, recent Safari). Best effort: returns { stop() -> text }. */
export function listen() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let text = "";
  let rec = null;
  let active = false;
  if (SR) {
    try {
      rec = new SR();
      rec.lang = getLang() === "en" ? "en-GB" : "ms-MY";
      rec.continuous = true;
      rec.interimResults = false;
      rec.onresult = (e) => { for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) text += `${e.results[i][0].transcript.trim()} `; };
      rec.onend = () => { if (active) { try { rec.start(); } catch { /* already restarting */ } } };   // Chrome stops after silence
      active = true;
      rec.start();
    } catch { rec = null; active = false; }
  }
  return { supported: Boolean(rec), stop() { active = false; try { rec?.stop(); } catch { /* not running */ } return text.trim(); } };
}
