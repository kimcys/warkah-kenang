import { h } from "./dom.js";
import { reducedMotion } from "./motion.js";
import { play } from "./sound.js";

// "Hantar" (v2, direction B): the print flips over to a postcard back, gets a postmark, and drops into the "Peti kenangan" slot (1.95 s). The
// submission receipt is already confirmed when this starts; queued/failed attempts never call this ceremony. A tap skips to the result. With reduced
// motion it is not played. The look is in style.css under .ps; the timings are from the design (docs/ui-audit/v2: Guest Heroes Prototype).

/** [state, ms]: 1 the print turns edge-on and the slot rises, "b" the postcard back shows, 2 the postmark lands, 3 it drops into the slot. */
export const SEND_STEPS = [[1, 0], ["b", 260], [2, 700], [3, 1350]];
export const SEND_MS = 1900;

/**
 * Builds the sending ceremony. `image` is the framed print (a URL) for a photo or strip; without it the postcard back alone is shown (a wish,
 * a voice note or a clip). `note` is the line on the back, `from` the guest's name. Returns { el, run, skip }: run() plays it and resolves
 * when it ends (or at once when skipped).
 */
export function postmarkSend({ image = "", names = "", note = "", from = "", forLabel = "", fromLabel = "", sentLabel = "", slotLabel = "" }) {
  let finished = false;
  let timers = [];
  let resolve = () => {};
  const done = new Promise((r) => { resolve = r; });
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0"); const mm = String(now.getMonth() + 1).padStart(2, "0");

  const front = image ? h("div", { class: "ps-front" }, h("img", { src: image, alt: "", draggable: "false" })) : null;
  const back = h("div", { class: "ps-back" },
    h("span", { class: "ps-for" }, forLabel),
    h("span", { class: "ps-names" }, names),
    h("span", { class: "ps-rule" }),
    note ? h("span", { class: "ps-note" }, note) : null,
    from ? h("span", { class: "ps-from" }, `${fromLabel} ${from}`) : null,
    h("div", { class: "ps-mark" }, h("span", {}, sentLabel), h("b", {}, `${dd} · ${mm}`), h("span", {}, String(now.getFullYear()))));
  const el = h("div", { class: `ps${front ? "" : " no-front"}`, "data-s": "0", "aria-hidden": "true" },
    h("div", { class: "ps-stage" },
      h("div", { class: "ps-slot" }, h("span", { class: "ps-mouth" }), h("span", { class: "ps-slot-label" }, slotLabel)),
      h("div", { class: "ps-print" }, front, back)));
  const fit = () => {
    const w = Math.min(innerWidth, 480); const f = Math.min(1, innerHeight / 844, w / 390);
    el.style.setProperty("--fit", f.toFixed(3));
    el.querySelector(".ps-stage").style.top = `${Math.max(0, (innerHeight - 844 * f) / 2)}px`;
  };
  fit();

  function finish() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout); timers = [];
    el.classList.add("gone");
    setTimeout(() => el.remove(), 380);
    resolve();
  }

  function run() {
    if (reducedMotion()) { finish(); return done; }
    for (const [s, ms] of SEND_STEPS) {
      timers.push(setTimeout(() => {
        if (finished) return;
        if (s === "b") { el.classList.add("back"); return; }
        if (s === 2) play("stamp");
        if (s === 3) timers.push(setTimeout(() => { if (!finished) play("plop"); }, 480));
        el.dataset.s = String(s);
      }, ms));
    }
    timers.push(setTimeout(finish, SEND_MS));
    el.addEventListener("pointerdown", finish, { once: true });
    return done;
  }
  return { el, run, skip: finish, done };
}

/** The line on the back of the postcard for a kind of memory: the guest's own words if they wrote any. */
export function postNote({ type, message, t }) {
  if (type === "message") return String(message || "").slice(0, 90);
  if (type === "voice") return t("Nota suara");
  if (type === "video" || type === "boomerang") return t("Video ringkas");
  return "";
}

