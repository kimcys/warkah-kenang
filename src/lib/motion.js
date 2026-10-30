// Motion helpers shared by the ceremonies (welcome opening, Hantar seal, closed wall). Plain functions, no library.
// Rule from the design: motion never blocks a tap or reading, and with reduced motion every sequence jumps to its end state.

export const MOTION_KEY = "kenang-motion";

/** "reduce" when the person turned motion down on this device (the "Kurangkan gerakan" link); kept here only, never sent anywhere. */
export function storedMotion(storage) { try { return storage?.getItem(MOTION_KEY) === "reduce"; } catch { return false; } }

/** Reduced motion if the phone asks for it, or if it was turned down in the app. */
export const reducedMotion = () => (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches) || (typeof localStorage !== "undefined" && storedMotion(localStorage));

/** Turns the app's own reduced-motion setting on or off, and applies it to the page (the stylesheet watches html[data-reduce-motion]). */
export function setReducedMotion(on) {
  try { on ? localStorage.setItem(MOTION_KEY, "reduce") : localStorage.removeItem(MOTION_KEY); } catch { /* private mode: it lasts for this page only */ }
  if (typeof document !== "undefined") document.documentElement.toggleAttribute("data-reduce-motion", on);
}

/** Applies the stored setting at start-up. */
export const applyMotionPreference = () => { if (typeof document !== "undefined" && typeof localStorage !== "undefined" && storedMotion(localStorage)) document.documentElement.setAttribute("data-reduce-motion", ""); };

/**
 * Plays a list of [state, delayMs] steps, calling apply(state) at each delay. With `reduced` it applies only the last state, at once.
 * Returns { finish, cancel }: finish() jumps to the last state now (a tap anywhere), cancel() stops without applying anything more.
 */
export function sequence(steps, apply, { reduced = reducedMotion() } = {}) {
  const timers = [];
  let done = false;
  const last = steps[steps.length - 1][0];
  const stop = () => { done = true; timers.forEach(clearTimeout); timers.length = 0; };
  if (reduced) { apply(last); done = true; return { finish() {}, cancel() {} }; }
  for (const [state, delay] of steps) {
    if (delay <= 0) apply(state);
    else timers.push(setTimeout(() => { if (!done) apply(state); }, delay));
  }
  return {
    finish() { if (done) return; stop(); apply(last); },
    cancel() { stop(); }
  };
}
