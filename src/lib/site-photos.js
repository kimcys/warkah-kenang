import manifest from "./site-photos.json";
import { t } from "./i18n.js";

// The website's own photos of a real couple (used with their permission). They are small WebP files in R2, served at /site/<name> with a
// permanent cache; src/lib/site-photos.json (made by scripts/site-photos.py) lists each slot's sizes. Nothing here is in the app bundle.
const BASE = "/site/";

/** Everything an <img> needs for one slot: the biggest file, a srcset of all sizes, its shape and its alt text. null for an unknown slot. */
export function sitePhoto(slot) {
  const m = manifest[slot];
  if (!m) return null;
  const sizes = [...m.sizes].sort((a, b) => a.w - b.w);
  const big = sizes[sizes.length - 1];
  return { src: BASE + big.file, srcset: sizes.map((s) => `${BASE}${s.file} ${s.w}w`).join(", "), width: big.w, height: big.h, alt: t(m.alt) };
}

export const SITE_SLOTS = Object.keys(manifest);
