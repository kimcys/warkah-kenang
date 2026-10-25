import { h, icon } from "../lib/dom.js";
import { qrDataUrl } from "../lib/qr.js";
import { kenangUrl } from "../lib/events.js";

// Print-ready QR standee / table card on cream paper with a double gold border. "Cetak" opens the print dialog
// (Save as PDF works). The occasion line defaults to "Walimatul Urus"; an event can set `occasion` to change it.
const SIZES = [["a4", "Standee A4"], ["a5", "Kad A5"], ["a6", "Kad meja A6"]];

export function standee({ event, slug, go }) {
  let size = "a5";
  const sheet = h("section", { class: "sheet a5" });
  const chips = h("div", { class: "chips no-print center-chips" });
  const url = kenangUrl(slug);

  const draw = async () => {
    const qr = await qrDataUrl(url, { size: 800, dark: event.theme.ink });
    sheet.className = `sheet ${size}`;
    sheet.replaceChildren(
      h("div", { class: "sheet-frame" }, h("div", { class: "sheet-in" },
        h("div", { class: "s-top" },
          h("span", { class: "s-eyebrow" }, event.occasion || "Walimatul Urus"),
          h("h2", { class: "sheet-names" }, `${event.couple.first} & ${event.couple.second}`),
          h("span", { class: "s-date" }, event.date.split("-").reverse().join(" · "))),
        h("p", { class: "s-tag" }, "Tinggalkan sedikit kenangan bersama kami"),
        h("div", { class: "qrwrap" }, h("img", { class: "sheet-qr", src: qr, alt: "Kod QR kenangan" })),
        h("div", { class: "s-steps" }, h("span", {}, "1 · Imbas"), h("i", {}, "·"), h("span", {}, "2 · Swafoto / ucapan"), h("i", {}, "·"), h("span", {}, "3 · Hantar")),
        h("div", { class: "s-code" }, event.hashtag ? h("strong", {}, event.hashtag) : null,
          event.eventCode ? h("span", {}, `atau taip kod ${event.eventCode} di ${location.host}/join`) : null),
        h("img", { class: "s-credit", src: "/brand/credit-light.png", alt: "Kad oleh warkah" })))
    );
    chips.replaceChildren(...SIZES.map(([k, label]) => h("button", { class: k === size ? "on" : "", onclick: () => { size = k; draw(); } }, label)));
  };
  draw();

  return h("main", { class: "page standee" },
    h("header", { class: "bar no-print" },
      h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: () => go(`/${slug}/admin`) }, icon("back")),
      h("h1", {}, "Standee QR")),
    chips,
    sheet,
    h("div", { class: "page-pad no-print" }, h("button", { class: "btn primary", onclick: () => window.print() }, icon("download"), "Cetak / simpan PDF")),
    h("p", { class: "muted center no-print pad20" }, "Pilih \"Save as PDF\" pada dialog cetak untuk menghantar ke kedai cetak.")
  );
}
