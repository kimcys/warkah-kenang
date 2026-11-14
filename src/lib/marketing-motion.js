import { reducedMotion } from "./motion.js";

// Session-only presentation history, shared across language remounts. No stored
// preference, transport, sound, receipt or successful-send behavior lives here.
const seenSections = new Set();
export function marketingMotion({ seen = seenSections, reduced = reducedMotion, hidden = () => document.hidden,
  makeObserver = callback => typeof IntersectionObserver === "function" ? new IntersectionObserver(callback, { threshold: .05 }) : null } = {}) {
  const running = new Map();
  let disposed = false, observer;
  function cancel(element) { running.get(element)?.cancel(); running.delete(element); }
  function change(element, { reveal = false, keyframes, duration } = {}) {
    cancel(element);
    if (disposed || reduced() || hidden() || !element?.animate) return;
    const animation = element.animate(keyframes || [
      { opacity: .55, transform: `translateY(${reveal ? 10 : 4}px)` },
      { opacity: 1, transform: "translateY(0)" }
    ], { duration: duration ?? (reveal ? 280 : 180), easing: "cubic-bezier(.2,.7,.3,1)" });
    running.set(element, animation);
    animation.finished.then(() => { if (running.get(element) === animation) running.delete(element); }, () => {});
  }
  function reveal(element) {
    if (disposed || seen.has(element.id)) return;
    seen.add(element.id); element.dataset.marketingReveal = "done";
    observer?.unobserve(element); change(element, { reveal: true });
  }
  function observe(elements) {
    observer?.disconnect();
    observer = makeObserver(entries => entries.forEach(entry => { if (entry.isIntersecting) reveal(entry.target); }));
    for (const element of elements) {
      // Content is always visible, including before intersection or without JS animation support.
      if (seen.has(element.id) || reduced() || !observer) { seen.add(element.id); element.dataset.marketingReveal = "done"; }
      else observer.observe(element);
    }
  }
  const quiet = () => { if (reduced() || hidden()) for (const element of running.keys()) cancel(element); };
  const media = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
  media?.addEventListener("change", quiet);
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", quiet);
  return { change, cancel, observe, dispose() { disposed = true; observer?.disconnect(); for (const element of running.keys()) cancel(element); media?.removeEventListener("change", quiet); if (typeof document !== "undefined") document.removeEventListener("visibilitychange", quiet); } };
}
