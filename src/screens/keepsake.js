import { managementTrail } from "../lib/management-trail.js";
import { managementReturnPath } from "../lib/dashboard-navigation.js";
import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { toneOf } from "../lib/frames.js";
import { t, langLinks } from "../lib/i18n.js";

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
        h("p", { class: "eyebrow" }, t("ALBUM KENANGAN")),
        h("h2", { class: "sheet-names" }, `${event.couple.firstFull} & ${event.couple.secondFull}`),
        h("p", { class: "sheet-date" }, event.dateLabel),
        h("p", { class: "muted" }, t("{p} gambar · {w} ucapan · {v} nota suara", { p: pics.length, w: words.length, v: voices.length }) + (clips.length ? t(" · {c} video (dalam ZIP)", { c: clips.length }) : ""))),
      pics.length ? h("section", { class: "album-pics" }, pics.map((m) => h("figure", {}, h("img", { src: m.mediaUrl, alt: "" }), m.message ? h("figcaption", {}, m.message) : null))) : null,
      words.length ? h("section", { class: "album-words" }, h("h3", { class: "serif" }, t("Ucapan tetamu")), words.map((m) => h("blockquote", { class: `tone-${toneOf(m)}` }, h("span", { class: "orn", "aria-hidden": "true" }, "“"), h("p", {}, m.message), h("cite", {}, `— ${m.name || t("Tetamu")}`)))) : null,
      voices.length ? h("section", { class: "album-words" }, h("h3", { class: "serif" }, t("Nota suara")), h("p", { class: "muted" }, voices.map((m) => m.name || t("Tetamu")).join(", "))) : null
    ].filter(Boolean));
  });
  return h("main", { class: "page keepsake" },
    managementTrail({ slug, go, current: t("Album kenangan"), tab: new URLSearchParams(location.search).get("returnTab") || (new URLSearchParams(location.search).has("setup") ? "persediaan" : "ringkasan") }),
    h("header", { class: "bar no-print" },
      h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: () => go(managementReturnPath(slug, { returnTo: new URLSearchParams(location.search).get("returnTo"), returnTab: new URLSearchParams(location.search).get("returnTab"), setup: new URLSearchParams(location.search).has("setup") })) }, icon("back")),
      h("h1", { class: "serif" }, t("Album kenangan")),
      langLinks(),
      h("button", { class: "btn primary slim", onclick: () => window.print() }, icon("download"), t("Cetak"))),
    body
  );
}
