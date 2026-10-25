import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { toneOf } from "../lib/frames.js";

// Printable keepsake album: approved pictures, then every written wish. Print -> Save as PDF.
export function keepsake({ event, slug, go }) {
  const body = h("div", { class: "album" });
  getStore().listMemories(slug, { status: "approved" }).then((all) => {
    const ordered = [...all].reverse();
    const pics = ordered.filter((m) => m.type === "photo" || m.type === "strip");
    const words = ordered.filter((m) => m.type === "message" || (m.message && m.type !== "photo" && m.type !== "strip"));
    const voices = ordered.filter((m) => m.type === "voice");
    const clips = ordered.filter((m) => m.type === "video" || m.type === "boomerang");
    body.replaceChildren(...[
      h("section", { class: "album-cover" },
        h("p", { class: "eyebrow" }, "ALBUM KENANGAN"),
        h("h2", { class: "sheet-names" }, `${event.couple.firstFull} & ${event.couple.secondFull}`),
        h("p", { class: "sheet-date" }, event.dateLabel),
        h("p", { class: "muted" }, `${pics.length} gambar · ${words.length} ucapan · ${voices.length} nota suara${clips.length ? ` · ${clips.length} video (dalam ZIP)` : ""}`)),
      pics.length ? h("section", { class: "album-pics" }, pics.map((m) => h("figure", {}, h("img", { src: m.mediaUrl, alt: "" }), m.message ? h("figcaption", {}, m.message) : null))) : null,
      words.length ? h("section", { class: "album-words cards" }, h("h3", { class: "serif" }, "Ucapan tetamu"), words.map((m) => h("blockquote", { class: `tone-${toneOf(m)}` }, h("span", { class: "orn", "aria-hidden": "true" }, "❝"), h("p", {}, m.message), h("cite", {}, `— ${m.name || "Tetamu"}`)))) : null,
      voices.length ? h("section", { class: "album-words" }, h("h3", { class: "serif" }, "Nota suara"), h("p", { class: "muted" }, voices.map((m) => m.name || "Tetamu").join(", "))) : null
    ].filter(Boolean));
  });
  return h("main", { class: "page keepsake" },
    h("header", { class: "bar no-print" },
      h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: () => go(`/${slug}/admin`) }, icon("back")),
      h("h1", { class: "serif" }, "Album kenangan"),
      h("button", { class: "btn primary slim", onclick: () => window.print() }, icon("download"), "Cetak")),
    body
  );
}
