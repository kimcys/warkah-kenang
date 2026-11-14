import manifest from "./site-photos.json";
import { t } from "./i18n.js";

// Local responsive crops of the owner's supplied wedding packs. Regenerate with
// scripts/marketing-photos.py. Public assets work in Vite and both production builds.
const BASE = "/marketing-media/";

/** Everything an <img> needs for one slot: the biggest file, a srcset of all sizes, its shape and its alt text. null for an unknown slot. */
export function sitePhoto(slot) {
  const m = manifest[slot];
  if (!m) return null;
  const sizes = [...m.sizes].sort((a, b) => a.w - b.w);
  const big = sizes[sizes.length - 1];
  return { src: BASE + big.file, srcset: sizes.map((s) => `${BASE}${s.file} ${s.w}w`).join(", "), width: big.w, height: big.h, alt: t(m.alt) };
}

export const SITE_SLOTS = Object.keys(manifest);
