import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { memoryCard } from "./wall.js";

// Landing (what a guest sees after scanning the QR): couple, date, two buttons, "Kenangan setakat ini".
export function landing({ event, slug, go }) {
  const { couple } = event;
  const strip = h("div", { class: "strip", "aria-live": "polite" });
  const count = h("span", {}, "0");
  const viewAll = h("a", { class: "link", href: `/${slug}/wall`, onclick: (e) => { e.preventDefault(); go(`/${slug}/wall`); } }, "Lihat semua →");

  getStore().listMemories(slug, { status: "approved" }).then((items) => {
    count.textContent = String(items.length);
    strip.replaceChildren(
      ...(items.length
        ? items.slice(0, 8).map((m) => memoryCard(m, { small: true }))
        : [h("p", { class: "muted" }, "Jadilah yang pertama meninggalkan kenangan.")])
    );
  });

  return h("main", { class: `page landing layout-${event.theme.layout}` },
    h("section", { class: "hero" },
      h("div", { class: "hero-card" },
        h("p", { class: "eyebrow" }, `MAJLIS PERKAHWINAN · ${event.dateLabel}`),
        h("h1", { class: "names serif" }, `${couple.first} & ${couple.second}`),
        h("p", { class: "tag" }, "Tinggalkan sedikit kenangan bersama kami"),
        event.hashtag ? h("p", { class: "hashtag" }, event.hashtag) : null,
        h("button", { class: "btn primary", onclick: () => go(`/${slug}/create`) }, icon("camera"), "Cipta Kenangan"),
        h("button", { class: "btn light", onclick: () => go(`/${slug}/wall`) }, icon("images"), "Lihat Kenangan (", count, ")")
      )
    ),
    h("section", { class: "recent" },
      h("div", { class: "row" }, h("h2", { class: "serif" }, "Kenangan setakat ini"), viewAll),
      strip
    ),
    h("p", { class: "credit" }, "Kad oleh warkah · warkah.web.app")
  );
}
