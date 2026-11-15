import { stripDesign, DESIGNED_STRIP_IDS } from "./strip-catalog.js";
// The photo-strip papers. Three follow the couple's theme (its main colour, its soft colour and its accent), the others are fixed colours; one is a film
// strip with sprocket holes. The same table colours the live viewfinder board, the little previews and the finished strip (frames.js), so they always agree.
// Each paper: paper (the strip itself), text (names), sub (date and "from"), line (the thin gold-like rule), cell (the empty places), holes (film only).

const THEME = {
  "strip-maroon": (v) => ({ paper: v.ink, text: "#F5EDE0", sub: v.soft, line: v.accent }),
  "strip-soft": (v) => ({ paper: v.soft, text: v.ink, sub: "#5C4A3E", line: v.ink }),
  "strip-accent": (v) => ({ paper: v.accent, text: "#FFFFFF", sub: "#FBF3E4", line: "#FBF3E4" })
};
const FIXED = {
  "strip-cream": { paper: "#FBF3E4", text: null, sub: "#7A6450", line: null },
  "strip-white": { paper: "#FFFFFF", text: "#2B1B18", sub: "#7A6450", line: "#CFC6B8" },
  "strip-black": { paper: "#1A1210", text: "#F5EDE0", sub: "#CDB88A", line: "#B98A3E" },
  "strip-blush": { paper: "#F6DCDD", text: "#7A1F3D", sub: "#8A5A62", line: "#C2576F" },
  "strip-sage": { paper: "#D3DCC3", text: "#2F4A2B", sub: "#5A6B4A", line: "#8A9A4B" },
  "strip-navy": { paper: "#1B2A4A", text: "#F3F4F8", sub: "#CBD3E6", line: "#C8A24A" },
  "strip-gold": { paper: "#E3C98A", text: "#4A3512", sub: "#6B5328", line: "#8A6A2A" },
  "strip-film": { paper: "#161110", text: "#F5EDE0", sub: "#CDB88A", line: "#3A302C", holes: true }
};
export const LEGACY_STRIP_IDS = ["strip-cream", "strip-maroon", "strip-soft", "strip-accent", "strip-white", "strip-black", "strip-blush", "strip-sage", "strip-navy", "strip-gold", "strip-film"];

export const STRIP_IDS = [...DESIGNED_STRIP_IDS, ...LEGACY_STRIP_IDS];

/** `vars` is the theme: { ink, accent, soft, paper }. Cream takes the theme's ink for its names and its accent for the rule. */
export function stripStyle(id, vars) {
  const v = { ink: "#6B2119", accent: "#B98A3E", soft: "#E0C9A0", paper: "#F5EDE0", ...vars };
  const design = stripDesign(id);
  if (design) { const dark = ["film", "premiere"].includes(design.key); return { paper: design.paper, text: dark ? "#F5EDE0" : "#6B2119", sub: dark ? "#D9C7B0" : "#5E4636", line: "#B98A3E", holes: false }; }
  if (THEME[id]) return { ...THEME[id](v), holes: false };
  const f = FIXED[id] || FIXED["strip-cream"];
  return { holes: false, ...f, text: f.text || v.ink, line: f.line || v.accent };
}

/** The theme read from the page's CSS variables (set by applyTheme), for the places that draw without an event at hand. */
export function pageTheme() {
  const cs = typeof document !== "undefined" ? getComputedStyle(document.documentElement) : null;
  const g = (k, d) => (cs?.getPropertyValue(k).trim() || d);
  return { ink: g("--ink", "#6B2119"), accent: g("--accent", "#B98A3E"), soft: g("--soft", "#E0C9A0"), paper: g("--paper", "#F5EDE0") };
}

/** The paper as CSS custom properties (--sp paper, --st names, --ss small text, --sl rule), for an element's style attribute. */
export function stripVars(id, vars = pageTheme()) {
  const s = stripStyle(id, vars);
  return `--sp:${s.paper};--st:${s.text};--ss:${s.sub};--sl:${s.line}`;
}
export const isFilm = (id) => stripStyle(id, {}).holes === true;
