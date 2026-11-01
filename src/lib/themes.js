// The colour sets a couple can pick from (Reka bentuk). Keep in step with THEME_PRESETS in shared/themes.ts; a test checks they match.
import { t } from "./i18n.js";
export const THEME_PRESETS = {
  "royal-gold": { name: "royal-gold", ink: "#6B2119", accent: "#B98A3E", soft: "#E0C9A0", paper: "#F5EDE0", layout: "framed", decoration: "minimal" },
  lover: { name: "lover", ink: "#7A1F3D", accent: "#C2576F", soft: "#F0C9D1", paper: "#FBF1F2", layout: "framed", decoration: "minimal" },
  glasshouse: { name: "glasshouse", ink: "#1F4B4A", accent: "#5E9C8F", soft: "#BFDCD3", paper: "#F1F7F5", layout: "framed", decoration: "minimal" },
  "enchanted-garden": { name: "enchanted-garden", ink: "#2F4A2B", accent: "#8A9A4B", soft: "#D4DDB5", paper: "#F4F6EA", layout: "framed", decoration: "minimal" },
  midnight: { name: "midnight", ink: "#1B2A4A", accent: "#C8A24A", soft: "#CBD3E6", paper: "#F3F4F8", layout: "framed", decoration: "minimal" },
  terracotta: { name: "terracotta", ink: "#8A3B22", accent: "#D08A4E", soft: "#EBCDB4", paper: "#FAF1EA", layout: "framed", decoration: "minimal" }
};
export const DECORATIONS = ["minimal", "botanical", "paper", "songket", "floral", "geometric", "sparkle", "lace", "waves"];
export const DECORATION_LABELS = { minimal: "Ringkas", botanical: "Botani", paper: "Kertas", songket: "Songket", floral: "Bunga", geometric: "Geometri", sparkle: "Kilau", lace: "Renda", waves: "Ombak" };
export const THEME_LABELS = { "royal-gold": "Emas diraja", lover: "Kasih", glasshouse: "Rumah kaca", "enchanted-garden": "Taman permai", midnight: "Tengah malam", terracotta: "Terakota", custom: "Warna sendiri" };

/* ---------- the couple's own colours ---------- */
const HEX = /^#[0-9a-fA-F]{6}$/;
export const isHex = (v) => HEX.test(String(v));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const toHex = (c) => `#${c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, "0")).join("").toUpperCase()}`;
/** `amount` (0 to 1) of `b` mixed into `a`. */
export const mix = (a, b, amount) => { const x = rgb(a), y = rgb(b); return toHex(x.map((v, i) => v + (y[i] - v) * amount)); };

/** WCAG contrast ratio between two colours, 1 (none) to 21. */
export function contrast(a, b) {
  const lum = (hex) => { const [r, g, bl] = rgb(hex).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * The outline colour for a field, ghost button or chip on this paper: the lightest mix of the main colour that still reaches `min`
 * (3 : 1 is what accessibility guidance asks of controls; 3.1 leaves a little room). Never lighter than half way to the main colour.
 */
export function controlBorder(ink, paper, min = 3.1) {
  for (let t = 0.5; t < 1; t += 0.02) {
    const c = mix(paper, ink, t);
    if (contrast(c, paper) >= min) return c;
  }
  return ink.toUpperCase();
}

/** The dark page for a colour set: its main colour mostly replaced by near-black. Guest pages use it when the phone is in dark mode. */
export const nightOf = (ink) => mix(ink, "#0B0706", 0.62);

/** The text colour used on top of the main colour, and the least contrast we accept for it. */
export const ON_INK = "#F5EDE0";
export const MIN_CONTRAST = 4.5;

/** A message when the main colour is too light for cream text to be read on it, otherwise "". */
export const inkProblem = (ink) => (!isHex(ink) ? t("Pilih warna yang sah.") : contrast(ink, ON_INK) < MIN_CONTRAST ? t("Warna utama terlalu cerah: tulisan krim sukar dibaca. Pilih warna yang lebih gelap.") : "");

/** A full theme from the two colours a couple picks: the soft tint and the paper are worked out from them. */
export function deriveTheme({ ink, accent, decoration = "minimal" }) {
  return { name: "custom", ink: ink.toUpperCase(), accent: accent.toUpperCase(), soft: mix(accent, "#FFFFFF", 0.55), paper: mix(ink, "#FFFFFF", 0.94), layout: "framed", decoration };
}
