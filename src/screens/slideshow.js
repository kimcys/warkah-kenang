import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { qrDataUrl } from "../lib/qr.js";
import { kenangUrl } from "../lib/events.js";
import { t } from "../lib/i18n.js";
import { toneOf } from "../lib/frames.js";
import { totalReactions } from "../lib/reactions.js";
import { captionOverlay } from "../lib/captions.js";

// Full-screen live wall for a TV / projector at the reception: rotates approved memories, new ones jump the queue,
// a ticker says who just added what, and every hour the most-reacted memory of the hour gets a slide of its own.
const SECONDS = 7;
const HIGHLIGHT_SECONDS = 11;
const POLL_MS = 5000;
const HOUR = 3600000;
const MY = 8 * HOUR;   // Malaysia time
const hourKey = (ms = Date.now()) => Math.floor((ms + MY) / HOUR);
const hourText = (key) => { const hr = ((key % 24) + 24) % 24; return `${hr % 12 || 12}${hr < 12 ? "am" : "pm"}`; };

const doing = (m) => {
  const name = m.name || t("Tetamu");
  if (m.type === "photo" || m.type === "strip") return t("{name} menambah gambar", { name });
  if (m.type === "video" || m.type === "boomerang") return t("{name} menambah video", { name });
  if (m.type === "voice") return t("{name} merakam nota suara", { name });
  return t("{name} menulis ucapan", { name });
};
const ago = (ms) => { const min = Math.floor((Date.now() - ms) / 60000); return min < 1 ? t("baru sahaja") : t("{n} min lalu", { n: min }); };

export function slideshow({ event, slug, go, mount }) {
  const stage = h("div", { class: "stage" });
  const badge = h("div", { class: "newbadge", hidden: true });
  const ticker = h("p", { class: "ticker", "aria-live": "polite" });
  const qr = h("img", { class: "qr", alt: t("Kod QR"), width: 120, height: 120 });
  qrDataUrl(kenangUrl(slug), { size: 240 }).then((u) => (qr.src = u));
  let items = [];
  let seen = new Set();
  let queue = [];
  let highlights = [];
  let recent = [];          // newest first: { text, at }
  let tickAt = 0;
  let lastHour = hourKey();
  let timer;   // setTimeout chain: video slides stay up long enough to play (at most 15 s)
  let poll;
  let tick;

  const slide = (m, label) => {
    let body;
    if (m.type === "photo" || m.type === "strip") body = [h("img", { src: m.mediaUrl, alt: "" }), m.message ? h("p", { class: "slide-msg" }, m.message) : null];
    else if (m.type === "video" || m.type === "boomerang") {
      const video = h("video", { src: m.mediaUrl, autoplay: true, loop: true, muted: true, playsinline: true });
      body = [m.captions ? h("div", { class: "vwrap" }, video, captionOverlay(video, m.captions)) : video, m.message ? h("p", { class: "slide-msg" }, m.message) : null];
    }
    else if (m.type === "voice") body = [h("div", { class: "slide-voice" }, icon("mic"), h("p", {}, t("Nota suara daripada {name}", { name: m.name || t("Tetamu") })))];
    else body = [h("p", { class: "slide-quote serif" }, `“${m.message}”`), h("p", { class: "slide-from" }, `— ${m.name || t("Tetamu")}`)];
    if (label) body.unshift(h("p", { class: "slide-label" }, label));
    return h("div", { class: `slide ${m.type}${m.type === "message" ? ` tone-${toneOf(m)} wish` : ""}${label ? " star" : ""}` }, body);
  };

  const flash = (text) => { badge.textContent = text; badge.hidden = false; setTimeout(() => (badge.hidden = true), 3500); };

  const next = () => {
    if (!items.length) {
      stage.replaceChildren(h("div", { class: "slide message in" }, h("p", { class: "slide-quote serif" }, t("Imbas kod QR untuk meninggalkan kenangan")), h("p", { class: "slide-from" }, event.hashtag || "")));
      clearTimeout(timer);
      timer = setTimeout(next, SECONDS * 1000);
      return;
    }
    let m;
    let label = "";
    const star = highlights.shift();
    const fresh = star ? null : queue.shift();
    if (star) {
      m = star.m;
      label = `⭐ ${t("Pilihan jam {hour}", { hour: hourText(star.hour) })} · ${Object.entries(m.reactions || {}).map(([e, n]) => `${e}${n}`).join(" ")}`;
      flash(`⭐ ${t("Pilihan jam ini")}`);
    } else if (fresh) { m = fresh; flash(`${t("Baru!")} ${doing(m)}`); }
    else { m = items[Math.floor(Math.random() * items.length)]; }
    const el = slide(m, label);
    stage.replaceChildren(el);
    requestAnimationFrame(() => el.classList.add("in"));
    const clip = el.querySelector("video");
    const wait = star ? HIGHLIGHT_SECONDS : clip ? 9 : SECONDS;
    clearTimeout(timer);
    timer = setTimeout(next, wait * 1000);
  };

  const drawTicker = () => {
    if (!recent.length) { ticker.textContent = ""; return; }
    const r = recent[tickAt++ % recent.length];
    ticker.textContent = `✨ ${r.text} · ${ago(r.at)}`;
  };

  const refresh = async () => {
    const list = await getStore().listMemories(slug, { status: "approved" });
    for (const m of list) {
      if (seen.has(m.id)) continue;
      if (seen.size) queue.push(m);
      seen.add(m.id);
    }
    items = list;
    recent = [...list].filter((m) => m.source !== "couple").sort((a, b) => b.createdAt - a.createdAt).slice(0, 6).map((m) => ({ text: doing(m), at: m.createdAt }));
    // a new clock hour: the memory of the hour that just ended with the most reactions (at least one) gets its own slide
    const hk = hourKey();
    if (hk !== lastHour) {
      const best = list.filter((m) => m.source !== "couple" && hourKey(m.createdAt) === hk - 1 && totalReactions(m.reactions) > 0)
        .sort((a, b) => totalReactions(b.reactions) - totalReactions(a.reactions))[0];
      if (best) highlights.push({ m: best, hour: hk - 1 });
      lastHour = hk;
    }
    if (!stage.firstChild) next();
  };
  refresh();
  poll = setInterval(refresh, POLL_MS);
  tick = setInterval(drawTicker, 4000);
  setTimeout(drawTicker, 1500);
  mount(() => { clearInterval(poll); clearInterval(tick); clearTimeout(timer); if (document.fullscreenElement) document.exitFullscreen?.(); });

  const root = h("main", { class: "page slideshow" },
    h("header", { class: "slide-top" },
      h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: () => go(`/${slug}/wall`) }, icon("back")),
      h("button", { class: "iconbtn", "aria-label": t("Skrin penuh"), onclick: () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.()) }, icon("play"))),
    stage, badge,
    ticker,
    h("footer", { class: "slide-foot" },
      h("div", {}, h("strong", { class: "serif" }, `${event.couple.first} & ${event.couple.second}`), h("span", {}, [event.dateLabel, event.hashtag].filter(Boolean).join(" · "))),
      h("div", { class: "qrbox" }, qr, h("span", {}, t("Imbas untuk tambah kenangan"))))
  );
  return root;
}
