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

/** Numbers count up from zero the first time a block of stats appears (the text is already the final number, so nothing is lost if this never runs). */
export async function countUp(nodes, { duration = 0.9 } = {}) {
  const list = [...nodes].filter((n) => /^\d+$/.test(n.textContent.trim()) && Number(n.textContent) > 0);
  if (!list.length) return;
  const gsap = await loadGsap(); if (!gsap) return;
  list.forEach((n, i) => { const to = Number(n.textContent); const o = { v: 0 }; n.textContent = "0"; gsap.to(o, { v: to, duration, delay: i * 0.08, ease: "power2.out", onUpdate: () => { n.textContent = String(Math.round(o.v)); }, onComplete: () => { n.textContent = String(to); } }); });
}

/** A progress bar fills from empty to its width. */
export async function fillBar(bar) {
  if (!bar) return; const gsap = await loadGsap(); if (!gsap) return;
  gsap.from(bar, { width: 0, duration: 0.9, ease: "power3.out", delay: 0.15, clearProps: "width" });
}

/** A list row slides out in the direction of the decision and folds away, then `done` runs. Instant with reduced motion or without GSAP. */
export async function leaveRow(row, dir, done) {
  const gsap = await loadGsap();
  if (!gsap || !row?.isConnected) { done(); return; }
  row.style.pointerEvents = "none"; row.style.overflow = "hidden";
  const h = row.offsetHeight;
  gsap.timeline({ onComplete: done })
    .to(row, { x: dir * 80, opacity: 0, duration: 0.16, ease: "power2.in" })
    .fromTo(row, { height: h }, { height: 0, paddingTop: 0, paddingBottom: 0, marginTop: 0, marginBottom: 0, duration: 0.16, ease: "power2.inOut" });
}

/** Choices rise in one after another. */
export async function staggerIn(nodes, { y = 14, delay = 0.05 } = {}) {
  const list = [...nodes].filter(Boolean); if (!list.length) return;
  const gsap = await loadGsap(); if (!gsap) return;
  gsap.from(list, { y, opacity: 0, duration: 0.45, ease: "power3.out", stagger: 0.06, delay, clearProps: "transform,opacity" });
}
/** A right answer pops; a wrong one shakes its head. */
export async function answerFeel(el, right) {
  const gsap = await loadGsap(); if (!gsap || !el) return;
  if (right) gsap.fromTo(el, { scale: 1 }, { keyframes: [{ scale: 1.04, duration: 0.14, ease: "power2.out" }, { scale: 1, duration: 0.3, ease: "power2.inOut" }], clearProps: "transform" });
  else gsap.fromTo(el, { x: 0 }, { keyframes: { x: [0, -8, 7, -5, 3, 0] }, duration: 0.42, ease: "none", clearProps: "transform" });
}
