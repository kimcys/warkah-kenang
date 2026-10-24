import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";

const FILTERS = [["all", "Semua"], ["photo", "Gambar"], ["message", "Ucapan"], ["voice", "Suara"]];

export function memoryCard(m, { small = false, actions = [] } = {}) {
  const cls = `memory ${m.type}${small ? " small" : ""}`;
  let body;
  if (m.type === "photo" || m.type === "strip") {
    body = [h("img", { src: m.mediaUrl, alt: m.message || "Kenangan", loading: "lazy" }), m.message && !small ? h("p", { class: "cap" }, m.message) : null];
  } else if (m.type === "voice") {
    body = [h("p", { class: "from" }, icon("mic"), `Nota suara · ${m.name || "Tetamu"}`), h("audio", { controls: true, preload: "none", src: m.mediaUrl })];
  } else {
    body = [h("p", { class: "msg serif" }, `“${m.message}”`), h("p", { class: "from" }, `— ${m.name || "Tetamu"}`)];
  }
  return h("article", { class: cls }, body, actions.length ? h("div", { class: "actions" }, actions) : null);
}

export function wall({ event, slug, go }) {
  let filter = "all";
  const grid = h("div", { class: "wall" });
  const tabs = h("nav", { class: "tabs", "aria-label": "Tapis" });
  let items = [];

  const draw = () => {
    tabs.replaceChildren(...FILTERS.map(([key, label]) =>
      h("button", { class: key === filter ? "on" : "", onclick: () => { filter = key; draw(); } }, label)));
    const shown = items.filter((m) => filter === "all" || (filter === "photo" ? m.type === "photo" || m.type === "strip" : m.type === filter));
    grid.replaceChildren(...(shown.length ? shown.map((m) => memoryCard(m)) : [h("p", { class: "muted" }, "Belum ada kenangan di sini.")]));
  };

  getStore().listMemories(slug, { status: "approved" }).then((list) => { items = list; draw(); });
  draw();

  return h("main", { class: "page wallpage" },
    h("header", { class: "bar" },
      h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: () => go(`/${slug}`) }, icon("back")),
      h("h1", { class: "serif" }, "Dinding Kenangan"),
      h("button", { class: "btn primary slim", onclick: () => go(`/${slug}/create`) }, icon("camera"), "Tambah")
    ),
    h("p", { class: "muted center" }, `${event.couple.first} & ${event.couple.second} · ${event.dateLabel}`),
    tabs,
    grid
  );
}
