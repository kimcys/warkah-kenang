// Motion helpers shared by the ceremonies (welcome opening, Hantar seal, closed wall). Plain functions, no library.
// Rule from the design: motion never blocks a tap or reading, and with reduced motion every sequence jumps to its end state.

export const reducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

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
