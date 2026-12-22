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

// ---- v2 helpers (docs/ui-audit/v2: Icons and Motion) ----

/** A hand-drawn ink underline that draws itself in when `.in` is added (see `.ink-line` in the stylesheet). */
export function inkLine(width = 230) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "ink-line");
  svg.setAttribute("viewBox", "0 0 230 16");
  svg.setAttribute("width", String(width));
  svg.setAttribute("height", String(Math.round((width * 16) / 230)));
  svg.setAttribute("aria-hidden", "true");
  const path = document.createElementNS(NS, "path");
  path.setAttribute("d", "M3 10c40-6 80-7 120-4s70 3 104-2");
  svg.append(path);
  return svg;
}

/** Adds `.in` to an element the first time it scrolls into view (with reduced motion it is in at once). Returns a stop function. */
export function whenSeen(el, { threshold = 0.4 } = {}) {
  if (reducedMotion() || typeof IntersectionObserver !== "function") { el.classList.add("in"); return () => {}; }
  const io = new IntersectionObserver((entries) => { if (entries.some((e) => e.isIntersecting)) { el.classList.add("in"); io.disconnect(); } }, { threshold });
  io.observe(el);
  return () => io.disconnect();
}

/**
 * Parallax for layered pictures: each layer moves with the pointer (or, on a phone that offers it, with its tilt) by its own distance in px,
 * so the back layer moves least. `layers` is [[element, px], ...]. iPhones ask permission for tilt, so there it falls back to a slow
 * drift; with reduced motion nothing moves. Returns a stop function.
 */
export function parallax(root, layers, { rotate = 0 } = {}) {
  if (reducedMotion()) return () => {};
  let x = 0; let y = 0; let raf = 0; let drift = 0;
  const paint = () => {
    raf = 0;
    for (const [el, px] of layers) el.style.transform = `translate(${(x * px).toFixed(1)}px, ${(y * px).toFixed(1)}px)` + (rotate ? ` rotate(${(x * rotate).toFixed(2)}deg)` : "");
  };
  const set = (nx, ny) => { x = Math.max(-0.5, Math.min(0.5, nx)); y = Math.max(-0.5, Math.min(0.5, ny)); if (!raf) raf = requestAnimationFrame(paint); };
  const onMove = (e) => { const r = root.getBoundingClientRect(); set((e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5); };
  const onLeave = () => set(0, 0);
  const onTilt = (e) => { if (e.gamma == null) return; set(e.gamma / 60, (e.beta - 45) / 90); };
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerleave", onLeave);
  const canTilt = typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function";
  if (canTilt) window.addEventListener("deviceorientation", onTilt);
  else if (matchMedia("(pointer: coarse)").matches) { let k = 0; drift = setInterval(() => { k += 0.05; set(Math.sin(k) * 0.3, Math.cos(k * 0.7) * 0.2); }, 80); } // iPhone: tilt needs a permission prompt, so drift gently
  for (const [el] of layers) el.style.transition = "transform var(--v2-parallax) var(--ease-spring-out)";
  return () => { root.removeEventListener("pointermove", onMove); root.removeEventListener("pointerleave", onLeave); window.removeEventListener("deviceorientation", onTilt); clearInterval(drift); if (raf) cancelAnimationFrame(raf); };
}

/** Back to the top of the current page (the logo on the page it points to): a smooth glide, a jump for reduced motion; any #section is dropped. */
export function toTop() {
  if (location.hash) history.replaceState(history.state, "", location.pathname + location.search);
  window.scrollTo({ top: 0, behavior: reducedMotion() ? "auto" : "smooth" });
}
