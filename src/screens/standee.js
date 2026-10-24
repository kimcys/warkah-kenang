import { h, icon } from "../lib/dom.js";
import { qrDataUrl } from "../lib/qr.js";
import { kenangUrl } from "../lib/events.js";

// Print-ready QR standee / table card in the couple's theme. "Cetak" opens the print dialog (Save as PDF works).
const SIZES = [["a4", "Standee A4"], ["a5", "Kad A5"], ["a6", "Kad meja A6"]];

export function standee({ event, slug, go }) {
  let size = "a5";
  const sheet = h("section", { class: "sheet a5" });
  const chips = h("div", { class: "chips no-print" });
  const url = kenangUrl(slug);
  const ink = event.theme.ink;

  const draw = async () => {
    const qr = await qrDataUrl(url, { size: 800, dark: ink });
    sheet.className = `sheet ${size}`;
    sheet.replaceChildren(
      h("div", { class: "sheet-in" },
        h("p", { class: "eyebrow" }, "MAJLIS PERKAHWINAN"),
        h("h2", { class: "sheet-names" }, `${event.couple.first} & ${event.couple.second}`),
        h("p", { class: "sheet-date" }, event.dateLabel),
        h("p", { class: "sheet-cta serif" }, "Tinggalkan kenangan bersama kami"),
        h("img", { class: "sheet-qr", src: qr, alt: "Kod QR kenangan" }),
        h("p", { class: "sheet-steps" }, "Imbas · Swafoto · Tulis ucapan"),
        event.hashtag ? h("p", { class: "sheet-tag" }, event.hashtag) : null,
        event.eventCode ? h("p", { class: "sheet-code" }, `Atau masuk di ${location.host}/join dengan kod `, h("strong", {}, event.eventCode)) : null,
        h("p", { class: "sheet-credit" }, "Kad oleh warkah"))
    );
    chips.replaceChildren(...SIZES.map(([k, label]) => h("button", { class: k === size ? "on" : "", onclick: () => { size = k; draw(); } }, label)));
  };
  draw();

  return h("main", { class: "page standee" },
    h("header", { class: "bar no-print" },
      h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: () => go(`/${slug}/admin`) }, icon("back")),
      h("h1", { class: "serif" }, "Standee QR")),
    chips,
    sheet,
    h("button", { class: "btn primary no-print", onclick: () => window.print() }, icon("download"), "Cetak / simpan PDF"),
    h("p", { class: "muted center no-print" }, "Pilih \"Save as PDF\" pada dialog cetak untuk menghantar ke kedai cetak.")
  );
}
