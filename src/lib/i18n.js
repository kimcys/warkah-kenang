// Two languages for guests: Bahasa Malaysia (the source text in the code) and English. t("Malay text") returns the
// English version when the guest picked English. Reviewed everyday BM copy is applied to exact source keys before user values.
// Missing translations fall back to the source text.
// Placeholders: t("Gambar {n} / {m} diambil", { n: 1, m: 3 }). The couple's pages (dashboard, studio) stay in Malay.
import { kindInfo } from "../../shared/event-kinds.ts";
import { h } from "./dom.js";
import EN from "./i18n-en.js";
import MS from "./i18n-ms-plain.js";

const KEY = "kenang-lang";
let lang = "ms";
try { lang = localStorage.getItem(KEY) === "en" ? "en" : "ms"; } catch { /* private mode */ }
if (typeof document !== "undefined") document.documentElement.lang = lang; // no document in the Node tests that import the libraries using t()

export const getLang = () => lang;
export function setLang(next) {
  lang = next === "en" ? "en" : "ms";
  if (typeof document !== "undefined") document.documentElement.lang = lang;
  try { localStorage.setItem(KEY, lang); } catch { /* private mode */ }
}

// English counts: the dictionary is written for many ("{n} memories remaining"); with a count of 1 the noun after it (and an "are"
// right after the noun) becomes singular, so the page says "1 memory remaining", "1 guest", "1 memory is waiting". BM has no plural.
const SINGULAR = { memories: "memory", guests: "guest", photos: "photo", pictures: "picture", questions: "question", days: "day", hours: "hour",
  minutes: "minute", seconds: "second", wishes: "wish", reactions: "reaction", comments: "comment", events: "event", files: "file",
  videos: "video", messages: "message", submissions: "submission", hearts: "heart", people: "person", weeks: "week", items: "item", notes: "note" };
const PLURAL_AFTER = new RegExp(`(\\{(\\w+)\\}(?: [A-Za-z]+)?(?: voice)? )(${Object.keys(SINGULAR).join("|")})\\b( are\\b)?`, "g");
export function singularize(text, vars) {
  return text.replace(PLURAL_AFTER, (all, head, key, noun, are) => (String(vars[key]) === "1" ? `${head}${SINGULAR[noun]}${are ? " is" : ""}` : all));
}

export function t(ms, vars) {
  let text = lang === "en" ? (EN[ms] || ms) : (Object.hasOwn(MS, ms) ? MS[ms] : ms);
  if (hostWords) text = hostWords(text); // before the values go in, so a name someone typed is never rewritten
  if (vars && lang === "en") text = singularize(text, vars);
  if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, v);
  return text;
}

// The app's wording is written for weddings ("pengantin", "the couple"). On a page that belongs to another kind of event (a birthday,
// an open house, a company dinner) those words are swapped for the host of that event, in both languages. Set by the router for each
// page from the event it shows, and cleared on every other page, so wedding pages and the website read exactly as they always did.
let hostWords = null;
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export function setEventKind(kind) {
  const info = kind && kind !== "wedding" ? kindInfo(kind) : null;
  if (!info) { hostWords = null; return; }
  const ms = info.host.ms, en = info.host.en.replace(/^the /, "");
  const rules = [
    [/majlis perkahwinan/g, "majlis"], [/Majlis perkahwinan/g, "Majlis"], [/\bperkahwinan\b/g, "majlis"], [/\bPerkahwinan\b/g, "Majlis"],
    [/\bpengantin\b/g, ms], [/\bPengantin\b/g, cap(ms)], [/\bpasangan\b/g, ms], [/\bPasangan\b/g, cap(ms)],
    [/\bthe bride and groom\b/g, `the ${en}`], [/\bThe bride and groom\b/g, `The ${en}`], [/\bnewlyweds\b/g, `${en}`],
    [/\bcouple's\b/g, `${en}'s`], [/\bCouple's\b/g, `${cap(en)}'s`], [/\bcouples\b/g, `${en}s`], [/\bCouples\b/g, `${cap(en)}s`],
    [/\bcouple\b/g, en], [/\bCouple\b/g, cap(en)], [/\bweddings\b/g, "events"], [/\bWeddings\b/g, "Events"], [/\bwedding\b/g, "event"], [/\bWedding\b/g, "Event"]
  ];
  hostWords = (text) => rules.reduce((out, [re, to]) => out.replace(re, to), text);
}

// The A+ large-text switch was removed (Dec 2026): every page uses the normal size, and a choice saved earlier on this phone is cleared.
try { localStorage.removeItem("kenang-text"); } catch { /* private mode */ }
if (typeof document !== "undefined") document.documentElement.removeAttribute("data-large");

/**
 * Changing the language: the page fades out and back in around the swap (opacity only, so nothing moves). Skipped with reduced motion,
 * and the swap always happens even if the animation cannot run.
 */
export function fadeSwap(swap) {
  const app = typeof document !== "undefined" ? document.getElementById("app") : null;
  const reduce = typeof document === "undefined" || document.documentElement.hasAttribute("data-reduce-motion") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
  if (!app || reduce || typeof app.animate !== "function") { swap(); return; }
  app.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 110, easing: "ease-out", fill: "forwards" }).finished
    .then(() => { swap(); return app.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: "ease-in" }).finished; })
    .catch(() => swap())
    .finally(() => app.getAnimations().forEach((a) => a.cancel()));
}

/** Small BM | EN switch. `onChange` re-renders the current screen. */
export function langSwitch(onChange, { dark = false } = {}) {
  return h("div", { class: `lang${dark ? " dark" : ""}`, role: "group", "aria-label": "Language" },
    [["ms", "BM"], ["en", "EN"]].map(([code, label]) =>
      h("button", { class: lang === code ? "on" : "", "aria-pressed": lang === code ? "true" : "false", onclick: () => { if (lang !== code) fadeSwap(() => { setLang(code); onChange(); }); } }, label)));
}

/**
 * A small BM | EN text switch for the couple's screens. The couple's pages are built once from strings read at that moment, so
 * changing the language reloads the page (the server holds everything, nothing typed-in is lost except an unsaved form).
 */
export function langLinks({ dark = false } = {}) {
  return h("span", { class: `langlinks${dark ? " dark" : ""}`, role: "group", "aria-label": "Language" },
    [["ms", "BM"], ["en", "EN"]].map(([code, label]) =>
      h("button", { type: "button", class: lang === code ? "on" : "", "aria-pressed": lang === code ? "true" : "false", onclick: () => { if (lang !== code) { setLang(code); location.reload(); } } }, label)));
}
