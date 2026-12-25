import { h } from "./dom.js";
import { t, langSwitch } from "./i18n.js";
import { brandLock } from "./brand.js";

// The legacy Firebase Studio exists only in the old Firebase Hosting build; the edge build (VITE_API=1) has no Firebase at all.
const LEGACY_STUDIO = !import.meta.env.VITE_API;

/** Shared appearance only: never shares API sessions with Firebase auth. */
export function staffShell({ content, user, section, go, onLanguage, onSignOut }) {
  const link = (label, href, active = false) => h("a", { href, "aria-current": active ? "page" : null, onclick: e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); go(href); } }, label);
  return h("div", { class: "wk-ui wk-staff-shell" },
    h("header", { class: "wk-staff-header" }, link(brandLock("cream"), "/app"), h("span", { class: "wk-chip" }, t("Staf")),
      h("nav", { "aria-label": t("Alatan staf") }, link(t("Aktifkan pakej"), "/app/admin", section === "activation"), LEGACY_STUDIO ? link("Studio · Firebase", "/studio", section === "studio") : null, link(t("Majlis saya"), "/app")),
      h("div", { class: "wk-staff-identity" }, langSwitch(onLanguage), h("span", {}, user?.email || ""), onSignOut ? h("button", { type: "button", class: "wk-btn", onclick: onSignOut }, t("Log keluar")) : null)),
    h("p", { class: "wk-staff-boundary" }, section === "activation" ? (LEGACY_STUDIO ? t("Admin API. Pengaktifan merekodkan e-mel pelaku, jumlah dan catatan pembayaran. Studio Firebase menggunakan sesi dan data berasingan.") : t("Admin API. Pengaktifan merekodkan e-mel pelaku, jumlah dan catatan pembayaran.")) : t("Studio Firebase legasi. Senarai dan perubahan ini menggunakan kebenaran Firebase. Simpan dan padam tidak mempunyai sejarah audit e-mel yang sama seperti pengaktifan API.")),
    h("main", { class: "wk-staff-main" }, content));
}
