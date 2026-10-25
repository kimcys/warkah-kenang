import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { feature } from "../lib/events.js";
import { shareOrSave, fetchBlob } from "../lib/share.js";
import { clipExt } from "../lib/media.js";

const FILTERS = [["all", "Semua"], ["photo", "Foto"], ["message", "Ucapan"], ["video", "Video"], ["voice", "Suara"], ["lane", "Imbas kembali"]];

// opts.react: { slug, event } shows a heart (and a save/share button on pictures) under the memory.
export function memoryCard(m, { small = false, actions = [], react = null } = {}) {
  const cls = `memory ${m.type}${small ? " small" : ""}`;
  let body;
  if (m.type === "photo" || m.type === "strip") {
    body = [h("img", { src: m.mediaUrl, alt: m.message || "Kenangan", loading: "lazy" }), m.message && !small ? h("p", { class: "cap" }, m.message) : null];
  } else if (m.type === "video" || m.type === "boomerang") {
    // boomerang: a looping muted clip; video: poster frame + controls (preload metadata keeps the wall light)
    body = [m.type === "boomerang"
      ? h("video", { src: m.mediaUrl, autoplay: true, loop: true, muted: true, playsinline: true, preload: "metadata" })
      : h("video", { src: m.mediaUrl, controls: !small, muted: small, playsinline: true, preload: "metadata" }),
      m.message && !small ? h("p", { class: "cap" }, m.message) : null];
  } else if (m.type === "voice") {
    body = [h("p", { class: "from" }, icon("mic"), `Nota suara · ${m.name || "Tetamu"}`), h("audio", { controls: true, preload: "none", src: m.mediaUrl })];
  } else {
    body = [h("p", { class: "msg serif" }, `“${m.message}”`), h("p", { class: "from" }, `— ${m.name || "Tetamu"}`)];
  }
  const tags = [m.source === "couple" ? h("span", { class: "tag-pill" }, "Imbas kembali") : null, m.prompt && !small ? h("span", { class: "tag-pill" }, m.prompt) : null].filter(Boolean);
  const bits = [];
  if (react && feature(react.event, "reactions")) {
    const store = getStore();
    const count = h("span", {}, String(m.hearts || 0));
    const heart = h("button", { class: `heart${store.isLiked?.(react.slug, m.id) ? " on" : ""}`, "aria-label": "Suka", onclick: async () => {
      const r = await store.react(react.slug, m.id);
      count.textContent = String(r.hearts); heart.classList.toggle("on", r.liked);
    } }, "♥ ", count);
    bits.push(heart);
  }
  if (react && feature(react.event, "share") && (m.type === "photo" || m.type === "strip" || m.type === "video" || m.type === "boomerang")) {
    bits.push(h("button", { class: "heart", "aria-label": "Simpan atau kongsi", onclick: async () => { const blob = await fetchBlob(m.mediaUrl); shareOrSave(blob, `kenangan-${m.id.slice(0, 6)}.${blob.type.startsWith("video/") ? clipExt(blob) : "jpg"}`, react.event.hashtag || ""); } }, icon("download")));
  }
  return h("article", { class: cls }, body, tags.length ? h("div", { class: "tags" }, tags) : null, bits.length ? h("div", { class: "react" }, bits) : null, actions.length ? h("div", { class: "actions" }, actions) : null);
}

export function wall({ event, slug, go }) {
  let filter = "all";
  const grid = h("div", { class: "wall" });
  const tabs = h("nav", { class: "tabs", "aria-label": "Tapis" });
  let items = [];

  const draw = () => {
    tabs.replaceChildren(...FILTERS.map(([key, label]) =>
      h("button", { class: key === filter ? "on" : "", onclick: () => { filter = key; draw(); } }, label)));
    const shown = items.filter((m) => filter === "all" || (filter === "lane" ? m.source === "couple" : filter === "photo" ? m.type === "photo" || m.type === "strip" : filter === "video" ? m.type === "video" || m.type === "boomerang" : m.type === filter));
    grid.replaceChildren(...(shown.length ? shown.map((m) => memoryCard(m, { react: { slug, event } })) : [h("p", { class: "muted" }, "Belum ada kenangan di sini.")]));
  };

  getStore().listMemories(slug, { status: "approved" }).then((list) => { items = list; draw(); });
  draw();

  return h("main", { class: "page wallpage" },
    h("header", { class: "bar" },
      h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: () => go(`/${slug}`) }, icon("back")),
      h("h1", { class: "serif" }, "Dinding Kenangan"),
      feature(event, "slideshow") ? h("button", { class: "iconbtn", "aria-label": "Mod persembahan", onclick: () => go(`/${slug}/slideshow`) }, icon("play")) : null,
      h("button", { class: "btn primary slim", onclick: () => go(`/${slug}/create`) }, icon("camera"), "Tambah")
    ),
    h("p", { class: "muted center" }, `${event.couple.first} & ${event.couple.second} · ${event.dateLabel}`),
    tabs,
    grid
  );
}
