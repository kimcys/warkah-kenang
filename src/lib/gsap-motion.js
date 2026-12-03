import { reducedMotion } from "./motion.js";

// GSAP is loaded on demand (its own chunk), only on the screens that play a ceremony. If it cannot load, callers keep their CSS path.
let loading = null;
/** Resolves to gsap, or null when it could not load or motion is turned down. */
export function loadGsap() {
  if (reducedMotion()) return Promise.resolve(null);
  loading ||= import("gsap").then((m) => m.gsap || m.default || null).catch(() => null);
  return loading;
}

/** Hanging prints drop onto the rope and swing to rest from the peg. Tiles keep their CSS tilt; the swing is added on top through --swing. */
export async function dropPrints(tiles) {
  const list = tiles.filter((t) => t && !t.classList.contains("fresh") && !t.classList.contains("skeleton"));
  if (!list.length) return;
  const gsap = await loadGsap(); if (!gsap) return;
  list.forEach((t, i) => { t.classList.add("dropping"); t.style.setProperty("--swing", `${i % 2 ? -9 : 9}deg`); });
  const done = () => list.forEach((t) => { t.classList.remove("dropping"); t.style.removeProperty("--swing"); t.style.removeProperty("--drop"); t.style.removeProperty("opacity"); });
  const tl = gsap.timeline({ onComplete: done });
  tl.fromTo(list, { "--drop": "-46px", opacity: 0 }, { "--drop": "0px", opacity: 1, duration: 0.55, ease: "power3.out", stagger: 0.06 }, 0)
    .to(list, { "--swing": "0deg", duration: 1.5, ease: "elastic.out(1, 0.38)", stagger: 0.06 }, 0.18);
}

/** Children of a block rise in one after another (used when the envelope hands over to the event page). */
export async function riseIn(nodes, { delay = 0 } = {}) {
  const list = [...nodes].filter(Boolean); if (!list.length) return;
  const gsap = await loadGsap(); if (!gsap) return;
  gsap.from(list, { y: 18, opacity: 0, duration: 0.6, ease: "power3.out", stagger: 0.07, delay, clearProps: "transform,opacity" });
}
