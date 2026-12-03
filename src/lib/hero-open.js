import { ampNames } from "./names.js";
import { h } from "./dom.js";
import { reducedMotion } from "./motion.js";
import { play as playSound } from "./sound.js";
import { loadGsap } from "./gsap-motion.js";

// The letter opening (v2, direction A): a closed envelope on cream, "Warkah untuk anda", the couple's names. A tap on the wax seal breaks it in
// two, the flap opens, the card with the couple's photo rises, and the photo grows to fill the top of the page, where it stays as the hero of the
// event page. 2.4 s, skippable at any moment (the Langkau link, or a tap anywhere), and with reduced motion it is not played at all.
// The look is in style.css under .ho; the timings below are from the design (docs/ui-audit/v2: Guest Heroes Prototype, direction A).

/** [state, ms]: 1 the seal breaks, 2 the flap opens, 3 the card rises, 4 the photo is lifted out, 5 it grows, then done. */
export const OPEN_STEPS = [[1, 0], [2, 420], [3, 1000], [4, 1620], [5, 1650], ["done", 2420]];

/**
 * Builds the opening. `heroEl` is the event page's own hero picture: the opening ends by growing the photo into exactly that spot, so the
 * hand-off is seamless. Returns { el, play, skip }.
 */
export function heroOpen({ photo, srcset, alt = "", names = [], eyebrow = "", dateLabel = "", hint = "", openLabel = "", skipLabel = "", credit = null, heroEl, onDone }) {
  const [first = "", second = ""] = names;
  let state = 0;
  let timers = [];
  let finished = false;

  const halfSeal = (side) => h("span", { class: `ho-half ${side}` }, h("img", { src: "/brand/seal-w.webp", alt: "", draggable: "false" }));
  const seal = h("button", { class: "ho-seal", type: "button", "aria-label": openLabel, onclick: () => start() }, halfSeal("l"), halfSeal("r"));
  const grow = h("div", { class: "ho-grow", "aria-hidden": "true" }, h("img", { src: photo, srcset: srcset || null, sizes: "480px", alt: "", draggable: "false" }));
  const skip = h("button", { class: "ho-skip", type: "button", onclick: () => finish() }, skipLabel);

  const stage = h("div", { class: "ho-stage" },
    h("div", { class: "ho-top" },
      h("span", { class: "ho-eb" }, eyebrow),
      h("span", { class: "ho-nm" }, ...ampNames(first, second)),
      h("span", { class: "ho-rule" }),
      h("span", { class: "ho-dt" }, dateLabel)),
    h("div", { class: "ho-env" },
      h("div", { class: "ho-shadow" }),
      h("div", { class: "ho-back" }),
      h("div", { class: "ho-card" }, h("div", { class: "ho-ph" }, h("img", { src: photo, srcset: srcset || null, sizes: "300px", alt, draggable: "false" })), h("div", { class: "ho-cap" }, first, " & ", second)),
      h("div", { class: "ho-front" }),
      h("div", { class: "ho-line" }),
      h("div", { class: "ho-flap" }, h("i", { class: "f" }), h("i", { class: "b" })),
      seal),
    h("div", { class: "ho-bottom" }, h("span", { class: "ho-hint" }, hint), skip),
    credit ? h("div", { class: "ho-credit" }, credit) : null);
  const el = h("div", { class: "ho", "data-s": "0" }, stage, grow);
  // the design is drawn on a 390 x 844 phone: on any other screen the whole stage is scaled to fit and centred
  const fit = () => {
    const w = Math.min(innerWidth, 480); const f = Math.min(1, innerHeight / 844, w / 390);
    stage.style.setProperty("--fit", f.toFixed(3));
    stage.style.top = `${Math.max(0, (innerHeight - 844 * f) / 2)}px`;
  };
  fit();
  addEventListener("resize", fit);

  const setState = (s) => { state = s; el.dataset.s = String(s); };

  // Puts the photo exactly over the event page's hero (so it can grow there), and shrinks it to the card's picture to start from.
  const placeGrow = () => {
    const o = el.getBoundingClientRect(); const target = heroEl.getBoundingClientRect(); const from = el.querySelector(".ho-ph").getBoundingClientRect();
    grow.style.left = `${target.left - o.left}px`; grow.style.top = `${target.top - o.top}px`; grow.style.width = `${target.width}px`; grow.style.height = `${target.height}px`;
    const inset = [from.top - target.top, target.right - from.right, target.bottom - from.bottom, from.left - target.left].map((v) => `${Math.max(0, v).toFixed(1)}px`).join(" ");
    grow.style.setProperty("--from", inset);
    return inset;
  };

  // The same opening, played as one GSAP timeline: the seal is pressed and cracks, the flap turns over in 3D, the card slides up with a small
  // lean, and the photo opens out into the hero. data-s stays at 0 so the stylesheet's step states do not fight the timeline.
  let tl = null;
  const gsap = { lib: null };
  loadGsap().then((g) => { gsap.lib = g; if (g && !state) breathe(); });
  let idle = null;
  function breathe() { idle = gsap.lib.to(seal, { scale: 1.05, duration: 1.1, ease: "sine.inOut", yoyo: true, repeat: -1, repeatDelay: 0.6 }); }
  function playGsap(g) {
    el.classList.add("gs");
    idle?.kill(); g.set(seal, { scale: 1 });
    g.set(el.querySelector(".ho-flap"), { transformPerspective: 900, transformOrigin: "50% 0%" });
    const q = (s) => el.querySelector(s);
    const [l, r, flap, front, back, card, env] = [".ho-half.l", ".ho-half.r", ".ho-flap", ".ho-flap .f", ".ho-flap .b", ".ho-card", ".ho-env"].map(q);
    const chrome = [".ho-top", ".ho-bottom", ".ho-credit"].map(q).filter(Boolean);
    tl = g.timeline({ onComplete: () => finish() });
    tl.to(seal, { scale: 0.88, duration: 0.12, ease: "power2.in" })
      .to(env, { keyframes: { x: [0, -3, 3, -2, 0] }, duration: 0.24, ease: "none" }, 0.1)
      .to(l, { x: -64, y: 96, rotation: -38, opacity: 0, duration: 0.6, ease: "power2.in" }, 0.12)
      .to(r, { x: 60, y: 108, rotation: 40, opacity: 0, duration: 0.6, ease: "power2.in" }, 0.12)
      .to(flap, { rotationX: 180, duration: 0.7, ease: "power3.inOut" }, 0.42)
      .set(front, { visibility: "hidden" }, 0.77).set(back, { visibility: "visible" }, 0.77)
      .set(flap, { zIndex: 1 }, 1.12)
      .add(() => playSound("rustle"), 1.0)
      .to(chrome, { opacity: 0, duration: 0.4, ease: "power1.out" }, 1.0)
      .fromTo(card, { y: 0, rotation: 0 }, { keyframes: [{ y: -120, rotation: -1.6, duration: 0.42, ease: "power2.out" }, { y: -190, rotation: 0, duration: 0.36, ease: "power3.out" }] }, 1.0)
      .add(() => { const inset = placeGrow(); g.set(grow, { opacity: 1, clipPath: `inset(${inset})` }); }, 1.68)
      .to(env, { opacity: 0, duration: 0.3 }, 1.72)
      .to(grow, { clipPath: "inset(0px 0px 0px 0px)", duration: 0.8, ease: "expo.inOut" }, 1.72);
  }

  function finish() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout); timers = []; tl?.kill(); idle?.kill();
    setState("done"); playSound("ting");
    el.classList.add("gone");
    setTimeout(() => { el.remove(); removeEventListener("resize", fit); }, 380);
    onDone?.();
  }

  function start() {
    if (state || finished) return;
    if (reducedMotion()) { finish(); return; }
    window.scrollTo(0, 0);
    playSound("thump");
    if (gsap.lib) { state = 1; playGsap(gsap.lib); return; }
    for (const [s, ms] of OPEN_STEPS) {
      timers.push(setTimeout(() => {
        if (finished) return;
        if (s === "done") { finish(); return; }
        if (s === 3) playSound("rustle");
        if (s === 4) placeGrow();
        setState(s);
      }, ms));
    }
  }

  // a tap anywhere while it plays jumps to the end
  el.addEventListener("pointerdown", (e) => { if (state && !finished && !e.target.closest(".ho-skip")) finish(); });
  return { el, start, skip: finish };
}
