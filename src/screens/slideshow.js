import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { qrDataUrl } from "../lib/qr.js";
import { kenangUrl } from "../lib/events.js";

// Full-screen live wall for a TV / projector at the reception: rotates approved memories, new ones jump the queue.
const SECONDS = 7;
const POLL_MS = 5000;

export function slideshow({ event, slug, go, mount }) {
  const stage = h("div", { class: "stage" });
  const badge = h("div", { class: "newbadge", hidden: true }, "Baru!");
  const qr = h("img", { class: "qr", alt: "Kod QR", width: 120, height: 120 });
  qrDataUrl(kenangUrl(slug), { size: 240 }).then((u) => (qr.src = u));
  let items = [];
  let seen = new Set();
  let queue = [];
  let timer;   // setTimeout chain: video slides stay up long enough to play (at most 15 s)
  let poll;

  const slide = (m) => {
    let body;
    if (m.type === "photo" || m.type === "strip") body = [h("img", { src: m.mediaUrl, alt: "" }), m.message ? h("p", { class: "slide-msg" }, m.message) : null];
    else if (m.type === "video" || m.type === "boomerang") body = [h("video", { src: m.mediaUrl, autoplay: true, loop: true, muted: true, playsinline: true }), m.message ? h("p", { class: "slide-msg" }, m.message) : null];
    else if (m.type === "voice") body = [h("div", { class: "slide-voice" }, icon("mic"), h("p", {}, `Nota suara daripada ${m.name || "Tetamu"}`))];
    else body = [h("p", { class: "slide-quote serif" }, `“${m.message}”`), h("p", { class: "slide-from" }, `— ${m.name || "Tetamu"}`)];
    return h("div", { class: `slide ${m.type}` }, body);
  };

  const next = () => {
    if (!items.length) {
      stage.replaceChildren(h("div", { class: "slide message in" }, h("p", { class: "slide-quote serif" }, "Imbas kod QR untuk meninggalkan kenangan"), h("p", { class: "slide-from" }, event.hashtag || "")));
      clearTimeout(timer);
      timer = setTimeout(next, SECONDS * 1000);
      return;
    }
    let m;
    const fresh = queue.shift();
    if (fresh) { m = fresh; badge.hidden = false; setTimeout(() => (badge.hidden = true), 3000); }
    else { m = items[Math.floor(Math.random() * items.length)]; }
    const el = slide(m);
    stage.replaceChildren(el);
    requestAnimationFrame(() => el.classList.add("in"));
    const clip = el.querySelector("video");
    const wait = clip ? 9 : SECONDS;
    clearTimeout(timer);
    timer = setTimeout(next, wait * 1000);
  };

  const refresh = async () => {
    const list = await getStore().listMemories(slug, { status: "approved" });
    for (const m of list) if (!seen.has(m.id)) { if (seen.size) queue.push(m); seen.add(m.id); }
    items = list;
    if (!stage.firstChild) next();
  };
  refresh();
  poll = setInterval(refresh, POLL_MS);
  mount(() => { clearInterval(poll); clearTimeout(timer); if (document.fullscreenElement) document.exitFullscreen?.(); });

  const root = h("main", { class: "page slideshow" },
    h("header", { class: "slide-top" },
      h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: () => go(`/${slug}/wall`) }, icon("back")),
      h("button", { class: "iconbtn", "aria-label": "Skrin penuh", onclick: () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.()) }, icon("play"))),
    stage, badge,
    h("footer", { class: "slide-foot" },
      h("div", {}, h("strong", { class: "serif" }, `${event.couple.first} & ${event.couple.second}`), h("span", {}, [event.dateLabel, event.hashtag].filter(Boolean).join(" · "))),
      h("div", { class: "qrbox" }, qr, h("span", {}, "Imbas untuk tambah kenangan")))
  );
  return root;
}
