// Two languages for guests: Bahasa Malaysia (the source text in the code) and English. t("Malay text") returns the
// English version when the guest picked English; a missing translation falls back to the Malay text, so nothing breaks.
// Placeholders: t("Gambar {n} / {m} diambil", { n: 1, m: 3 }). The couple's pages (dashboard, studio) stay in Malay.
import { h } from "./dom.js";
import EN from "./i18n-en.js";

const KEY = "kenang-lang";
let lang = "ms";
try { lang = localStorage.getItem(KEY) === "en" ? "en" : "ms"; } catch { /* private mode */ }
document.documentElement.lang = lang;

export const getLang = () => lang;
export function setLang(next) {
  lang = next === "en" ? "en" : "ms";
  document.documentElement.lang = lang;
  try { localStorage.setItem(KEY, lang); } catch { /* private mode */ }
}

export function t(ms, vars) {
  let text = (lang === "en" && EN[ms]) || ms;
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, v);
  return text;
}

/** Small BM | EN switch. `onChange` re-renders the current screen. */
export function langSwitch(onChange) {
  return h("div", { class: "lang", role: "group", "aria-label": "Language" },
    [["ms", "BM"], ["en", "EN"]].map(([code, label]) =>
      h("button", { class: lang === code ? "on" : "", "aria-pressed": lang === code ? "true" : "false", onclick: () => { if (lang !== code) { setLang(code); onChange(); } } }, label)));
}
