import { displayNames } from "./names.js";
import { h } from "./dom.js";
import { t } from "./i18n.js";
import { reducedMotion } from "./motion.js";
import { play, soundOn } from "./sound.js";
import { STAGE_W, STAGE_H, fitStage } from "./tv-table.js";

// A new memory arriving on the TV (v2, direction A): the wall dims and blurs, an envelope "from Haziq" rises from below, the seal breaks in two,
// the flap opens, and the memory comes OUT of the envelope, turns to face the room and settles in the middle with its words beside it. After
// 7 seconds it shrinks onto the table. About 3.6 s to full view. Each kind comes out its own way: a photo is pulled out and tilts up, a wish
// unfolds, a voice note swings out and its waveform plays, a video comes out on its side and turns to landscape. The timings and the
// geometry are from the design (docs/ui-audit/v2: TV Arrival Prototype). Everything is drawn on the 1920 x 1080 stage.

const HOLD_MS = 7000;
/** [state, ms]: 1 dim and the envelope rises, 2 the seal breaks, 3 the flap opens, 4 the memory comes out, 5 it flies to the middle, 6 shown. */
export const ARRIVAL_STEPS = [[1, 60], [2, 900], [3, 1300], [4, 1800], [5, 2400], [6, 2700]];

const KIND = {
  photo: { x: 560, y: 180, w: 520, h: 730, label: "Gambar baharu", pad: "22px 22px 18px", bg: "#6B2119", ink: "#F5EDE0", r0: "perspective(1400px) rotateX(32deg)", r1: "rotate(-2deg)", o: "50% 100%" },
  wish: { x: 560, y: 180, w: 520, h: 730, label: "Ucapan baharu", pad: "22px 22px 18px", bg: "#6B2119", ink: "#F5EDE0", r0: "scaleY(.5)", r1: "rotate(1.5deg)", o: "50% 0" },
  voice: { x: 460, y: 330, w: 640, h: 470, label: "Nota suara baharu", pad: "18px 18px 14px", bg: "#FBF7F0", ink: "#2B1B18", r0: "rotate(-7deg)", r1: "rotate(-1deg)", o: "50% 50%" },
  video: { x: 400, y: 300, w: 700, h: 500, label: "Video baharu", pad: "16px 16px 12px", bg: "#FBF7F0", ink: "#2B1B18", r0: "rotate(-90deg)", r1: "rotate(1deg)", o: "50% 50%" }
};
export const kindOf = (m) => (m.type === "photo" || m.type === "strip" ? "photo" : m.type === "video" || m.type === "boomerang" ? "video" : m.type === "voice" ? "voice" : "wish");

const halfSeal = (side) => h("span", { class: `tva-half ${side}` }, h("img", { src: "/brand/seal-w.webp", alt: "", draggable: "false" }));

/**
 * Builds the arrival for memory `m`. `target` is the slot it will be laid on afterwards { x, y, w, r } (or null: it just fades away).
 * Returns { el, run, skip }: run() plays it and resolves when it is over; `onSettle` is called as the memory starts to settle onto the table.
 */
export function tvArrival({ m, event, badge = "", target = null, onSettle }) {
  const kind = kindOf(m);
  const G = KIND[kind];
  const rm = reducedMotion();
  const from = m.name || t("Tetamu");
  const couple = `${displayNames(event.couple.first, event.couple.second)}`;
  const sub = kind === "wish" ? `${from} · ${t("UCAPAN")}` : kind === "voice" ? `${from} · ${t("NOTA SUARA")}` : kind === "video" ? `${from} · ${t("VIDEO")}` : `${from} · ${event.hashtag || ""}`;
  const words = kind === "voice" ? t("Nota suara daripada {name}", { name: from }) : m.message ? (kind === "wish" ? "" : `“${m.message}”`) : "";

  // ---- the memory itself ----
  let body; let media = null; let audio = null;
  if (kind === "photo") body = h("div", { class: "tva-photo" }, h("img", { src: m.mediaUrl, alt: "" }));
  else if (kind === "wish") body = h("div", { class: "tva-wishbox" }, h("img", { class: "tva-wishseal", src: "/brand/seal-w.webp", alt: "" }), h("span", { class: "tva-wishtxt" }, `“${m.message || ""}”`));
  else if (kind === "voice") {
    const bars = Array.from({ length: 28 }, (_, i) => h("span", { style: `height:${30 + ((i * 37) % 60)}px;--bd:${(0.7 + (i % 5) * 0.13).toFixed(2)}s;--bl:${(-(i % 7) * 0.1).toFixed(1)}s` }));
    body = h("div", { class: "tva-voice" }, h("span", { class: "tva-vlabel" }, t("Nota suara")), h("div", { class: "tva-bars" }, bars), h("div", { class: "tva-track" }, h("i", {})));
    if (m.mediaUrl) audio = new Audio(m.mediaUrl);
  } else {
    // a clip plays; a sample (the website's demo has no video file) is a still picture that drifts slowly
    media = m.mediaUrl && !m.posterUrl ? h("video", { src: m.mediaUrl, muted: true, autoplay: true, playsinline: true, loop: m.type === "boomerang" }) : h("img", { class: "tva-still", src: m.posterUrl || m.mediaUrl || "", alt: "" });
    body = h("div", { class: "tva-video" }, media, h("div", { class: "tva-vbar" }, h("div", { class: "tva-track light" }, h("i", {}))));
  }
  const card = h("div", { class: "tva-card", style: `background:${G.bg};padding:${G.pad};color:${G.ink};transform-origin:${G.o}` },
    body, h("div", { class: "tva-cap" }, h("span", { class: "tva-couple" }, couple), h("span", { class: "tva-sub" }, sub)));
  const oy = h("div", { class: "tva-oy" }, card);
  const ox = h("div", { class: "tva-ox" }, oy);
  const hero = h("div", { class: "tva-hero", style: `left:${G.x}px;top:${G.y}px;width:${G.w}px` }, ox);

  const envFrom = h("div", { class: "tva-from" }, `${t("Daripada")} ${from}`);
  const envBack = h("div", { class: "tva-env back" }, h("div", { class: "tva-shadow" }), h("div", { class: "tva-inside" }), h("div", { class: "tva-flap" }));
  const envFront = h("div", { class: "tva-env front" }, h("div", { class: "tva-pocket" }), envFrom, h("div", { class: "tva-seal" }, halfSeal("l"), halfSeal("r")));
  const caption = h("div", { class: "tva-caption", style: `left:${G.x + G.w + 90}px` },
    h("span", { class: "tva-kind" }, badge || t(G.label)), words ? h("span", { class: "tva-words" }, words) : null, h("span", { class: "tva-rule" }), h("span", { class: "tva-from-big" }, from));
  const dim = h("div", { class: "tva-dim" });
  const stage = h("div", { class: "tva-stage" }, dim, envBack, hero, envFront, caption);
  const el = h("div", { class: "tva", "data-s": "0", "aria-hidden": "true" }, stage);

  // ---- state to picture (the numbers are the design's) ----
  const k = kind === "video" ? 0.42 : 0.5; const cx = G.x + G.w / 2; const cy = G.y + G.h / 2;
  const vis = kind === "video" ? G.w * k : G.h * k;
  const inY = 420 + 390 - vis / 2; const outY = 420 + 110 - vis / 2;
  const paint = (s) => {
    el.dataset.s = String(s);
    let X = 960 - cx; let Y = (s >= 4 ? outY : inY) - cy; let xTr = "none"; let yTr = s === 4 ? "transform 600ms cubic-bezier(.2,.8,.3,1)" : "none"; let cT = G.r0; let cTr = "none"; let sc = k;
    if (s >= 5) { sc = 1; X = 0; Y = 0; xTr = "transform 900ms cubic-bezier(.35,0,.25,1)"; yTr = "transform 900ms cubic-bezier(.4,-0.45,.3,1)"; cT = G.r1; cTr = "transform 900ms cubic-bezier(.3,0,.2,1)"; }
    if (rm) { sc = 1; X = 0; Y = 0; xTr = yTr = cTr = "none"; cT = G.r1; }
    ox.style.transform = `translateX(${X}px)`; ox.style.transition = xTr;
    oy.style.transform = `translateY(${Y}px) scale(${sc})`; oy.style.transition = yTr;
    card.style.transform = cT; card.style.transition = cTr;
    hero.style.zIndex = s >= 5 ? "10" : "2";
    hero.style.opacity = s >= 3 || rm ? "1" : "0";
    caption.classList.toggle("on", s >= 6 && s < 7);
    el.classList.toggle("playing", s >= 6 && s < 7);
    if (s >= 7) {
      const L = target ? `translate(${target.x - G.x}px, ${target.y - G.y}px) scale(${target.w / G.w}) rotate(${target.r}deg)` : "scale(.6)";
      hero.style.transformOrigin = "0 0";
      hero.style.transition = rm ? "opacity 400ms" : "transform 1100ms cubic-bezier(.6,0,.2,1), opacity 600ms 500ms";
      hero.style.transform = L;
      if (!target) hero.style.opacity = "0";
    }
  };

  let timers = []; let done = false; let resolve = () => {};
  const finished = new Promise((r) => { resolve = r; });
  const wait = (ms, fn) => timers.push(setTimeout(fn, ms));
  const fit = () => fitStage(stage, el.parentElement || document.body);
  function end() {
    if (done) return;
    done = true; timers.forEach(clearTimeout); timers = [];
    audio?.pause(); media?.pause?.();
    el.classList.add("gone"); setTimeout(() => el.remove(), 500);
    removeEventListener("resize", fit);
    resolve();
  }
  function run() {
    paint(0); fit(); addEventListener("resize", fit);
    const settle = () => { if (done) return; paint(7); audio?.pause(); onSettle?.(); wait(rm ? 400 : 1300, () => { paint(8); wait(500, end); }); };
    if (rm) { wait(60, () => { paint(6); audio?.play?.().catch(() => {}); }); wait(HOLD_MS, settle); return finished; }
    for (const [s, ms] of ARRIVAL_STEPS) wait(ms, () => {
      if (done) return;
      if (s === 1) play("chime");
      if (s === 2) play("thump");
      if (s === 6 && audio && soundOn()) audio.play().catch(() => {});
      paint(s);
    });
    wait(ARRIVAL_STEPS[ARRIVAL_STEPS.length - 1][1] + 900 + HOLD_MS, settle);
    return finished;
  }
  el.addEventListener("click", () => { if (!done) { timers.forEach(clearTimeout); timers = []; if (el.dataset.s < 7) { paint(7); onSettle?.(); wait(900, end); } } });
  void STAGE_W; void STAGE_H;
  return { el, run, skip: end, done: finished };
}
