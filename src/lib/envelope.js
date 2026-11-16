import { displayNames, ampNames } from "./names.js";
import { h } from "./dom.js";
import { sequence, reducedMotion } from "./motion.js";

// The Sampul: the envelope that carries the ceremonies (welcome opening, Hantar seal, closed wall). Drawn in DOM and CSS from the
// couple's colour set; the states and timings are from the design handoff (Step 2). The look lives in style.css under .env.

/** State name to what it does: flap (1 closed, -1 open), letter (px the letter has risen), seal. */
export const ENV_STATES = {
  closed: { flap: 1, letter: 0, seal: "on" },
  lifting: { flap: 1, letter: 0, seal: "lift" },
  open: { flap: -1, letter: 0, seal: "off" },
  half: { flap: -1, letter: -80, seal: "off" },
  out: { flap: -1, letter: -150, seal: "off" },
  returned: { flap: -1, letter: 0, seal: "off" },
  shut: { flap: 1, letter: 0, seal: "pre" },
  sealed: { flap: 1, letter: 0, seal: "stamp" },
  error: { flap: -1, letter: -60, seal: "crack" },
  loading: { flap: 1, letter: 0, seal: "breathe" }
};

/** The ceremonies as [state, delay in ms] steps. They finish within 1.3 s and never wait for the network. */
export const SEQUENCES = {
  open: [["closed", 0], ["lifting", 30], ["open", 330], ["out", 600]],
  send: [["out", 0], ["returned", 30], ["shut", 520], ["sealed", 980]],
  close: [["returned", 0], ["shut", 30], ["sealed", 520]],
  fail: [["out", 0], ["returned", 30], ["error", 620]]
};

/** The page decoration the couple chose, as the lining of the envelope. */
export const LINERS = { minimal: "plain", botanical: "botani", paper: "kertas", songket: "songket", floral: "botani", geometric: "geo", sparkle: "spark", lace: "kertas", waves: "wave" };
/** @param {string=} _decoration */
export const linerFor = (_decoration) => "plain"; // page decorations are retired: the lining is always the plain one

/** "Aiman" and "Alyana" as "A·A". */
// "A·A" for two names; one letter when there is one name (a birthday, a company), never a dangling dot.
export const initialsOf = (first, second) => [first, second].map((n) => [...String(n || "").trim()][0] || "").filter(Boolean).join("·").toUpperCase();

/** The flap takes 400 ms to close and 500 ms to open; the two faces swap halfway. */
export const flapMs = (state) => (ENV_STATES[state].flap === 1 ? 400 : 500);

const songket = (a) => `<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24'><g fill='none' stroke='${a}' stroke-width='.8'><path d='M12 0L24 12L12 24L0 12Z'/><path d='M12 6.5L17.5 12L12 17.5L6.5 12Z'/><path d='M12 0v3M12 21v3M0 12h3M21 12h3'/></g><path d='M12 10l2 2-2 2-2-2z' fill='${a}'/></svg>`;
const botani = (s, s2, a) => `<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' viewBox='0 0 56 56'><path d='M8 50C13 40 18 31 29 20' fill='none' stroke='${s}' stroke-width='.9' stroke-linecap='round'/><path d='M14 40c-6-1-9-5-9-10 5 0 8 4 9 10z' fill='${s}'/><path d='M17 34c5-4 10-4 13-1-4 4-9 4-13 1z' fill='${s2}'/><path d='M21 28c-5-3-7-8-6-12 4 2 6 7 6 12z' fill='${s}'/><path d='M25 23c4-4 9-5 12-3-3 4-8 5-12 3z' fill='${s2}'/><path d='M29 20c1-5 5-8 9-8 0 4-4 8-9 8z' fill='${s}'/><path d='M40 50c2-4 5-6 8-6' fill='none' stroke='${s2}' stroke-width='.8' stroke-linecap='round'/><path d='M44 46c-3 0-5-2-5-5 3 0 5 2 5 5z' fill='${s2}'/><circle cx='45' cy='13' r='1.3' fill='${a}'/><circle cx='4' cy='8' r='.9' fill='${a}'/></svg>`;
const geo = (a) => `<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'><path d='M16 3l4 9 9 4-9 4-4 9-4-9-9-4 9-4z' fill='none' stroke='${a}' stroke-width='.8'/><circle cx='16' cy='16' r='2' fill='${a}'/></svg>`;
const spark = (a) => `<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'><path d='M14 6l1.6 5 5 1.6-5 1.6L14 19l-1.6-4.8-5-1.6 5-1.6zM46 34l2.2 6.6 6.6 2.2-6.6 2.2L46 52l-2.2-6.8-6.6-2.2 6.6-2.2z' fill='${a}'/><circle cx='50' cy='12' r='1.6' fill='${a}'/><circle cx='20' cy='46' r='1.4' fill='${a}'/></svg>`;
const wave = (a) => `<svg xmlns='http://www.w3.org/2000/svg' width='48' height='16' viewBox='0 0 48 16'><path d='M0 8Q12 0 24 8T48 8' fill='none' stroke='${a}' stroke-width='.9'/></svg>`;
const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/** The lining as a CSS background. Reads the couple's colours from the page (set by applyTheme). */
export function linerCss(liner) {
  const root = typeof getComputedStyle === "function" && typeof document !== "undefined" ? getComputedStyle(document.documentElement) : null;
  const v = (name, fallback) => (root?.getPropertyValue(name).trim() || fallback);
  const ink = v("--ink", "#6B2119"), accent = v("--accent", "#B98A3E"), soft = v("--soft", "#E0C9A0");
  if (liner === "geo") return `${uri(geo(accent))} 0 0 / 32px 32px, ${ink}`;
  if (liner === "spark") return `${uri(spark(accent))} 0 0 / 64px 64px, ${ink}`;
  if (liner === "wave") return `${uri(wave(soft))} 0 0 / 48px 16px, ${ink}`;
  if (liner === "songket") return `${uri(songket(accent))} 0 0 / 24px 24px, ${ink}`;
  if (liner === "botani") return `${uri(botani(soft, `color-mix(in srgb, ${soft} 65%, ${ink})`, accent))} 0 0 / 56px 56px, ${ink}`;
  if (liner === "kertas") return `repeating-linear-gradient(0deg, color-mix(in srgb, ${soft} 84%, ${ink}) 0 1px, transparent 1px 6px), ${soft}`;
  return ink;
}

/**
 * Builds an envelope. `letter` is { eyebrow, names: [first, second], line, photo, photoAlt }; with `photo` the letter carries the picture.
 * `size` is the scale to draw it at (the landing uses 1.35; the thank-you and the error banner are small).
 * Returns { el, set(state), play(name, onDone), state }. `play` runs one of SEQUENCES and returns { finish, cancel }.
 */
export function envelope({ initials = "", liner = "plain", state = "out", letter = {}, label = "", onSeal, size } = {}) {
  const [first = "", second = ""] = letter.names || [];
  const content = letter.photo
    ? [h("div", { class: "env-photo" }, h("img", { src: letter.photo, srcset: letter.photoSrcset || null, sizes: letter.photoSrcset ? "240px" : null, alt: letter.photoAlt || "", draggable: "false" })),
       // names under the picture, or a short line of text when there are no names to show (a sample photo of a real couple)
       h("span", { class: "env-names-s" }, first || second ? displayNames(first, second) : letter.caption || "")]
    : [letter.eyebrow?.length ? h("span", { class: "env-eyebrow" }, [letter.eyebrow].flat().filter(Boolean).map((line) => h("span", {}, line))) : null,
       h("span", { class: "env-names" }, ...ampNames(first, second)),
       h("span", { class: "env-rule" }),
       letter.line ? h("span", { class: "env-line" }, letter.line) : null];
  const seal = h(onSeal ? "button" : "div", { class: "env-seal", type: onSeal ? "button" : null, "aria-label": onSeal ? label : null, "aria-hidden": onSeal ? null : "true", onclick: onSeal || null },
    h("span", { class: "env-seal-ring" }, initials), h("span", { class: "env-crack" }));
  const inner = h("div", { class: "env-in" },
    h("div", { class: "env-shadow" }), h("div", { class: "env-back" }),
    h("div", { class: `env-letter${letter.photo ? " has-photo" : ""}` }, content),
    h("div", { class: "env-front" }), h("div", { class: "env-line-front" }),
    h("div", { class: "env-flap" }, h("div", { class: "env-face env-outer" }), h("div", { class: "env-face env-inner" })),
    seal);
  const el = h("div", { class: "env", "data-state": state }, inner);
  el.style.setProperty("--liner", linerCss(liner));
  if (size) el.style.setProperty("--s-max", String(size));
  // never wider than the phone: 240 px of envelope plus 12 px of air each side (the CSS takes the smaller of this and the size it wants)
  if (typeof innerWidth === "number") el.style.setProperty("--s-fit", String(Math.max(0.8, (Math.min(innerWidth, 480) - 24) / 240)));
  const set = (next) => {
    if (!ENV_STATES[next]) return;
    const s = ENV_STATES[next];
    el.dataset.state = next;
    el.dataset.flap = s.flap === 1 ? "closed" : "open";
    el.style.setProperty("--flap-ms", `${flapMs(next)}ms`);
    el.style.setProperty("--flap", String(s.flap));
    el.style.setProperty("--letter-y", `${s.letter}px`);
    el.classList.toggle("rise", s.letter !== 0);
  };
  set(state);
  return { el, set, play: (name, onDone) => sequence(SEQUENCES[name], (st) => { set(st); if (st === SEQUENCES[name][SEQUENCES[name].length - 1][0]) onDone?.(); }, { reduced: reducedMotion() }) };
}
