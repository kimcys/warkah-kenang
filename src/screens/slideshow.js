import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { qrDataUrl } from "../lib/qr.js";
import { kenangUrl } from "../lib/events.js";
import { t } from "../lib/i18n.js";
import { toneOf } from "../lib/frames.js";
import { totalReactions, REACTIONS, LEGACY_REACTIONS } from "../lib/reactions.js";
import { captionOverlay } from "../lib/captions.js";
import { ago } from "../lib/time.js";

// Full-screen live wall for a TV / projector at the reception (16:9): the picture on one side, the words on the other.
// New memories jump the queue, a line says who just added what, and every hour the most-reacted memory of the hour
// gets a slide of its own.
const SECONDS = 7;
const HIGHLIGHT_SECONDS = 11;
const CLIP_SECONDS = 9;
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
const reactPills = (m) => [...REACTIONS, ...LEGACY_REACTIONS].filter((e) => m.reactions?.[e]).map((e) => h("span", {}, `${e} ${m.reactions[e]}`));

export function slideshow({ event, slug, go, mount }) {
  const stage = h("div", { class: "stage" });
  const progress = h("i", {});
  const ticker = h("p", { class: "ticker", "aria-live": "polite" });
  const qr = h("img", { class: "qr", alt: t("Kod QR"), width: 96, height: 96 });
  qrDataUrl(kenangUrl(slug), { size: 240 }).then((u) => (qr.src = u));
  let items = [];
  let seen = new Set();
  let queue = [];
  let highlights = [];
  let recent = [];          // newest first: { text, at }
  let tickAt = 0;
  let lastHour = hourKey();
  let timer;
  let poll;
  let tick;

  // one slide: the picture or clip on the left, the badge, the words, the name and the reactions on the right
  const slide = (m, badge) => {
    const photo = m.type === "photo" || m.type === "strip";
    const clip = m.type === "video" || m.type === "boomerang";
    let media = null;
    if (photo) media = h("div", { class: "sprint" }, h("img", { src: m.mediaUrl, alt: "" }));
    else if (clip) {
      const video = h("video", { src: m.mediaUrl, autoplay: true, loop: true, muted: true, playsinline: true });
      media = h("div", { class: "sprint dark" }, h("div", { class: "vwrap" }, video, m.captions ? captionOverlay(video, m.captions) : null));
    } else if (m.type === "voice") media = h("div", { class: "sprint dark voice" }, icon("mic"));
    const words = m.type === "message" ? m.message : photo || clip ? m.message : "";
    const name = m.name || t("Tetamu");
    const text = h("div", { class: "stext" },
      badge ? h("span", { class: "sbadge" }, badge) : null,
      m.type === "voice" ? h("p", { class: "squote" }, t("Nota suara daripada {name}", { name })) : words ? h("p", { class: "squote" }, `“${words}”`) : null,
      h("div", { class: "sname" }, h("i", {}), h("span", {}, name)),
      h("div", { class: "sreacts" }, reactPills(m)));
    return h("div", { class: `slide ${m.type}${m.type === "message" ? ` tone-${toneOf(m)} wish` : ""}${media ? " split" : ""}` }, media, text);
  };

  const run = (seconds) => { progress.style.animation = "none"; void progress.offsetWidth; progress.style.animation = `fill ${seconds}s linear forwards`; };

  const next = () => {
    if (!items.length) {
      stage.replaceChildren(h("div", { class: "slide empty in" }, h("p", { class: "squote" }, t("Imbas kod QR untuk meninggalkan kenangan")), h("p", { class: "sname" }, event.hashtag || "")));
      clearTimeout(timer); timer = setTimeout(next, SECONDS * 1000); run(SECONDS);
      return;
    }
    let m;
    let badge = "";
    const star = highlights.shift();
    const fresh = star ? null : queue.shift();
    if (star) { m = star.m; badge = `⭐ ${t("Pilihan jam {hour}", { hour: hourText(star.hour) })}`; }
    else if (fresh) { m = fresh; badge = `${t("Baru")} · ${ago(fresh.createdAt)}`; }
    else { m = items[Math.floor(Math.random() * items.length)]; }
    const el = slide(m, badge);
    stage.replaceChildren(el);
    requestAnimationFrame(() => el.classList.add("in"));
    const wait = star ? HIGHLIGHT_SECONDS : el.querySelector("video") ? CLIP_SECONDS : SECONDS;
    clearTimeout(timer); timer = setTimeout(next, wait * 1000); run(wait);
  };

  const drawTicker = () => {
    if (!recent.length) { ticker.textContent = ""; return; }
    const r = recent[tickAt++ % recent.length];
    ticker.textContent = `${r.text} · ${ago(r.at)}`;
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
    h("div", { class: "sprogress" }, progress),
    h("header", { class: "slide-top" },
      h("button", { class: "iconbtn dark", "aria-label": t("Kembali"), onclick: () => go(`/${slug}/wall`) }, icon("back")),
      h("button", { class: "iconbtn dark", "aria-label": t("Skrin penuh"), onclick: () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.()) }, icon("play"))),
    stage,
    h("footer", { class: "slide-foot" },
      h("div", { class: "fnames" }, h("strong", {}, `${event.couple.first} & ${event.couple.second}`), h("span", {}, [event.dateLabel, event.hashtag].filter(Boolean).join(" · "))),
      ticker,
      h("div", { class: "qrbox" }, h("span", {}, t("Imbas untuk"), h("br"), t("tambah kenangan")), h("div", { class: "qrframe" }, qr)))
  );
  return root;
}
