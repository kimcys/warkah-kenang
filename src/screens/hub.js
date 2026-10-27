import { h } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { applyTheme } from "../lib/events.js";
import { langSwitch, t, getLang } from "../lib/i18n.js";
import { timeLabel } from "../lib/when.js";
import { statusPage } from "./status.js";

// /w/<wedding link>: one address for a whole wedding. Lists its events (akad, reception...) so a guest picks theirs.
export function hub({ go, slug, rerender }) {
  const root = h("main", { class: "page hub" }, h("p", { class: "muted center pad2" }, t("Memuatkan…")));
  const api = getStore().account;
  (async () => {
    let data = null;
    try { data = await api?.loadHub(slug); } catch (e) { console.error(e); }
    if (!data) { root.replaceChildren(statusPage({ go, title: t("Kenangan tidak dijumpai"), text: t("Tiada majlis dengan pautan ini. Semak semula pautan atau kod pada standee.") })); return; }
    const { wedding, events } = data;
    applyTheme({ theme: wedding.theme, couple: { first: wedding.partner1, second: wedding.partner2 } });
    const lang = getLang();
    const open = (e) => go(`/${e.slug}`);
    root.replaceChildren(
      h("section", { class: "hero" },
        h("div", { class: "hero-lang" }, langSwitch(rerender, { dark: true })),
        h("div", { class: "monogram", "aria-hidden": "true" }, h("div", {}, `${wedding.partner1[0]}&${wedding.partner2[0]}`)),
        h("p", { class: "hero-eyebrow" }, t("Majlis Perkahwinan")),
        h("h1", { class: "names" }, wedding.partner1, " ", h("i", {}, "&"), " ", wedding.partner2),
        h("div", { class: "rule" }),
        h("p", { class: "tagline" }, t("Pilih majlis untuk meninggalkan kenangan"))),
      h("div", { class: "hub-list" }, events.map((e) => {
        const meta = [e.dateLabel, timeLabel(e.time, lang), e.venue].filter(Boolean).join(" · ");
        return h("button", { class: `hub-card${e.coverUrl ? " has-cover" : ""}`, disabled: e.closed, onclick: () => open(e), style: e.coverUrl ? `--cover:url(${JSON.stringify(e.coverUrl)})` : null },
          h("strong", { class: "serif" }, e.name),
          meta ? h("span", {}, meta) : null,
          h("em", {}, e.closed ? t("Sudah ditutup") : t("Buka")));
      })),
      h("img", { class: "credit", src: "/brand/credit-light.png", alt: t("Kad oleh warkah · warkah.web.app") }));
  })();
  return root;
}
