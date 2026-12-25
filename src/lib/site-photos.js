import manifest from "./site-photos.json";
import { t } from "./i18n.js";

// Local responsive crops of the owner's supplied wedding packs. Regenerate with
// scripts/marketing-photos.py. Public assets work in Vite and both production builds.
const BASE = "/marketing-media/";

/** Everything an <img> needs for one slot: a srcset of all sizes, its shape and its alt text. null for an unknown slot.
 * src is the smallest file at least `want` px wide (the biggest if none is), not the biggest: it is what a caller without a srcset
 * (a CSS background, a memory card's first src) downloads, and a phone should not fetch a 1920 px photo for a thumbnail. The browser
 * also reuses an already-cached bigger file for a later srcset, so one big src made every copy of that photo big. full is the biggest
 * file, for drawing on a canvas. Give each <img> a sizes attribute with the srcset, or the browser assumes the full window width. */
export function sitePhoto(slot, want = 800) {
  const m = manifest[slot];
  if (!m) return null;
  const sizes = [...m.sizes].sort((a, b) => a.w - b.w);
  const big = sizes[sizes.length - 1];
  const pick = sizes.find((s) => s.w >= want) || big;
  return { src: BASE + pick.file, full: BASE + big.file, srcset: sizes.map((s) => `${BASE}${s.file} ${s.w}w`).join(", "), width: big.w, height: big.h, alt: t(m.alt) };
}

export const SITE_SLOTS = Object.keys(manifest);
