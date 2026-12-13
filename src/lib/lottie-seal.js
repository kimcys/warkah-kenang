import { h } from "./dom.js";
import { reducedMotion } from "./motion.js";

// The wax seal on the result page, as a Lottie animation (public/lottie/seal-sent.json, built by scripts/lottie/build-seal-sent.mjs).
// It breathes while the memory is on its way and stamps down with a gold tick once it is received. The plain seal picture shows first
// and stays if Lottie cannot load or motion is turned down.
const WAIT = [0, 60], SENT = [60, 130];
export function sealMark({ size = 56 } = {}) {
  const img = h("img", { class: "ty-seal", src: "/brand/seal.webp", alt: "", width: size, height: size });
  const el = h("span", { class: "ty-seal-mark", "aria-hidden": "true" }, img);
  let anim = null, sentNow = false, gone = false;
  if (!reducedMotion()) {
    Promise.all([import("lottie-web/build/player/lottie_light"), fetch("/lottie/seal-sent.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status)))])
      .then(([mod, data]) => {
        if (gone) return;
        const lottie = mod.default || mod;
        const box = h("span", { class: "ty-seal-lottie" });
        anim = lottie.loadAnimation({ container: box, renderer: "svg", loop: !sentNow, autoplay: false, animationData: data, rendererSettings: { preserveAspectRatio: "xMidYMid meet" } });
        anim.addEventListener("DOMLoaded", () => { if (!gone) el.replaceChildren(box); });
        if (sentNow) anim.playSegments(SENT, true); else anim.playSegments(WAIT, true);
      })
      .catch(() => {});
  }
  return {
    el,
    sent() { sentNow = true; if (anim) { anim.loop = false; anim.playSegments(SENT, true); } },
    dispose() { gone = true; anim?.destroy(); },
  };
}

/** A one-off confetti burst laid over `host` (the quiz score). Nothing at all with reduced motion or if Lottie cannot load. */
export function confetti(host) {
  if (reducedMotion() || !host) return;
  Promise.all([import("lottie-web/build/player/lottie_light"), fetch("/lottie/confetti.json").then((r) => (r.ok ? r.json() : Promise.reject(r.status)))])
    .then(([mod, data]) => {
      if (!host.isConnected) return;
      const lottie = mod.default || mod;
      const box = h("span", { class: "wk-confetti", "aria-hidden": "true" }); host.append(box);
      const anim = lottie.loadAnimation({ container: box, renderer: "svg", loop: false, autoplay: true, animationData: data });
      anim.addEventListener("complete", () => { anim.destroy(); box.remove(); });
    }).catch(() => {});
}
