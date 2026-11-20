import {cassetteArt} from './cassette-art.js';
import {wishNote} from './wish-note.js';
import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { toneOf } from "./frames.js";
import { reducedMotion } from "./motion.js";

// The Live Wall's table (v2): the guests' prints lie loosely on a maroon table and drift very slowly. It is drawn on a 1920 x 1080 stage that is
// scaled to whatever screen it is on, so a TV 10 metres away and a laptop see the same picture. The top 130 px and the bottom 200 px (and the QR corner) stay clear
// for the title bar and the footer (names, ticker, QR). Prints only change one at a time, never all at once (rule 5 of the motion rules).

/** Where the prints lie: x, y, width (px on the 1920 x 1080 stage) and the angle they were put down at. */
export const TABLE_SLOTS = [
  [100, 150, 260, -5], [450, 140, 240, 3], [760, 160, 270, -2], [1100, 140, 250, 5], [1440, 150, 280, -4],
  [140, 530, 225, 4], [450, 550, 215, -3], [760, 540, 240, 2], [1070, 555, 220, -5], [1370, 535, 225, 5]
];
export const STAGE_W = 1920;
export const STAGE_H = 1080;

const isPhoto = (m) => m.type === "photo" || m.type === "strip";
const isClip = (m) => m.type === "video" || m.type === "boomerang";

/** One print: a photo, a wish on maroon, or a dark card for a clip or a voice note. */
export function tvPrint(m) {
  const name = m.name || t("Tetamu");
  let face;
  if (isPhoto(m)) face = h("div", { class: "tvp-pic" }, h("img", { src: m.mediaUrl, alt: "" }));
  else if (isClip(m)) face = h("div", { class: "tvp-pic dark" }, icon(m.type === "boomerang" ? "boomerang" : "video"));
  else if (m.type === "voice") face = h("div", {class:"tvp-pic wk-cassette-thumb"},cassetteArt({name:m.name,compact:true}).el);
  else face = wishNote({message:m.message,tone:toneOf(m),className:"tvp-pic wish",compact:true});
  return [face, h("span", { class: "tvp-name" }, name)];
}

/**
 * The table. `place(m)` puts a memory on a free slot; `reserve()` keeps a slot free for a memory that is about to arrive (and says where it is);
 * `reveal(slot, m)` lays that memory down there. Returns { el, fill, reserve, reveal, swap, slots }.
 */
export function tvTable({render}={}) {
  const el = h("div", { class: "tvt" });
  const stage = h("div", { class: "tvt-stage" });
  el.append(stage);
  const cells = TABLE_SLOTS.map(([x, y, w, r], i) => {
    const cell = h("div", { class: "tvp", style: `left:${x}px;top:${y}px;width:${w}px;--r:${r}deg;--dur:${(14 + (i * 3) % 7)}s;--dl:${(-(i * 2.3) % 14).toFixed(1)}s` });
    stage.append(cell);
    return { el: cell, id: null, x, y, w, r };
  });
  let swapAt = 0;
  let reserved = -1;

  const put = (cell, m, { drop = false, delay = 0 } = {}) => {
    cell.card?.dispose?.();cell.card=render?.(m);
    cell.id = m.id;cell.el.dataset.memoryId=m.id;
    cell.el.className = `tvp${m.type === "message" ? " is-wish" : ""}`;
    cell.el.replaceChildren(...(cell.card?[cell.card.el]:tvPrint(m)));
    cell.el.classList.remove("down"); void cell.el.offsetWidth;
    if (drop && !reducedMotion()) { cell.el.style.setProperty("--dd", `${delay}ms`); cell.el.classList.add("down"); }
  };

  /** Fills the empty slots, photos first so the table looks full at once; `drop` lays them down one after another (the wall starting). */
  function fill(list, { drop = false } = {}) {
    const shown = new Set(cells.map((c) => c.id).filter(Boolean));
    const spare = list.filter((m) => !shown.has(m.id)).sort((a, b) => Number(isPhoto(b)) - Number(isPhoto(a)));
    let k = 0;
    for (const cell of cells) {
      if (cell.id && list.some((m) => m.id === cell.id)) continue;
      const m = spare.shift();
      if (!m) {cell.card?.dispose?.();cell.card=null; cell.id = null;delete cell.el.dataset.memoryId; cell.el.replaceChildren(); cell.el.className = "tvp empty"; continue; }
      put(cell, m, { drop, delay: 120 * k++ });
    }
  }

  /** One print changes at a time: a memory that is not on the table yet replaces the print that has been there longest. */
  function swap(list) {
    const shown = new Set(cells.map((c) => c.id));
    const options = list.filter((m) => !shown.has(m.id));
    if (!options.length) return;
    const cell = cells[swapAt++ % cells.length];
    if (cell.el.classList.contains("reserved")) return;
    put(cell, options[Math.floor(Math.random() * options.length)], { drop: true, delay: 0 });
  }

  /** Keeps one slot for a memory on its way; the print that was there goes (it is the one that has been on the table longest). */
  function reserve() {
    reserved = swapAt++ % cells.length;
    const cell = cells[reserved];
    cell.el.classList.add("reserved");
    return { index: reserved, x: cell.x, y: cell.y, w: cell.w, r: cell.r };
  }

  /** The arrived memory is laid down on the slot that was kept for it. */
  function reveal(index, m) {
    const cell = cells[index];
    put(cell, m, { drop: false });
    cell.el.classList.remove("reserved", "empty");
    cell.el.classList.add("settle");
    setTimeout(() => cell.el.classList.remove("settle"), 700);
  }

  return { el, stage, fill, swap, reserve, reveal,dispose:()=>cells.forEach(c=>c.card?.dispose?.()), count: () => cells.filter((c) => c.id).length };
}

/** Scales a 1920 x 1080 stage to fit its container (the same whole picture on every screen). */
export function fitStage(stage, host) {
  const f = Math.min(host.clientWidth / STAGE_W, host.clientHeight / STAGE_H) || 1;
  stage.style.setProperty("--tvfit", f.toFixed(4));
  stage.style.left = `${(host.clientWidth - STAGE_W * f) / 2}px`;
  stage.style.top = `${(host.clientHeight - STAGE_H * f) / 2}px`;
}
