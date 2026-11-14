import { h } from "./dom.js";
import { t } from "./i18n.js";

export function demoNotice(slug, { details = false } = {}) {
  if (slug !== "demo") return null;
  return h("aside", { class: "demo-notice", "aria-label": t("Mod demo") },
    h("strong", {}, t("Demo · cuba tanpa akaun")),
    h("button", { type: "button", class: "nx", "aria-label": t("Tutup notis demo"), onclick: e => e.currentTarget.closest(".demo-notice")?.remove() }, "×"),
    h("span", {}, t("Kiriman, reaksi dan komen demo disimpan dalam pelayar pada peranti ini sahaja.")),
    details ? h("span", {}, t("Gambar dan ucapan berlabel Contoh disediakan untuk dicuba. Cuba rakam suara atau video anda sendiri; rakaman contoh belum disediakan.")) : null);
}
