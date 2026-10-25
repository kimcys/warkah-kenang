import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { memoryCard } from "./wall.js";
import { t, langSwitch } from "../lib/i18n.js";
import { quizFor } from "../lib/quiz.js";

// Landing (what a guest sees after scanning the QR): couple, date, two buttons, "Kenangan setakat ini".
export function landing({ event, slug, go, rerender }) {
  const { couple } = event;
  const strip = h("div", { class: "strip", "aria-live": "polite" });
  const count = h("span", {}, "0");
  const viewAll = h("a", { class: "link", href: `/${slug}/wall`, onclick: (e) => { e.preventDefault(); go(`/${slug}/wall`); } }, t("Lihat semua →"));

  getStore().listMemories(slug, { status: "approved" }).then((items) => {
    count.textContent = String(items.length);
    strip.replaceChildren(
      ...(items.length
        ? items.slice(0, 8).map((m) => memoryCard(m, { small: true }))
        : [h("p", { class: "muted" }, t("Jadilah yang pertama meninggalkan kenangan."))])
    );
  });

  return h("main", { class: `page landing layout-${event.theme.layout}` },
    h("section", { class: "hero" },
      h("div", { class: "hero-lang" }, langSwitch(rerender)),
      h("div", { class: "hero-card" },
        h("p", { class: "eyebrow" }, `${t("MAJLIS PERKAHWINAN")} · ${event.dateLabel}`),
        h("h1", { class: "names serif" }, `${couple.first} & ${couple.second}`),
        h("p", { class: "tag" }, t("Tinggalkan sedikit kenangan bersama kami")),
        event.hashtag ? h("p", { class: "hashtag" }, event.hashtag) : null,
        h("button", { class: "btn primary", onclick: () => go(`/${slug}/create`) }, icon("camera"), t("Cipta Kenangan")),
        h("button", { class: "btn light", onclick: () => go(`/${slug}/wall`) }, icon("images"), t("Lihat Kenangan"), " (", count, ")"),
        quizFor(event, getStore().getSettings?.(slug)).length ? h("button", { class: "btn light", onclick: () => go(`/${slug}/quiz`) }, "🎯 ", t("Teka Pengantin")) : null
      )
    ),
    h("section", { class: "recent" },
      h("div", { class: "row" }, h("h2", { class: "serif" }, t("Kenangan setakat ini")), viewAll),
      strip
    ),
    h("p", { class: "credit" }, t("Kad oleh warkah · warkah.web.app"))
  );
}
