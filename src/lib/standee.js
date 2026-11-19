// The QR designer (/<slug>/standee): what the couple can choose, and how a saved draft is cleaned up. Pure, so it is tested without a browser.

import { STRIP_DESIGNS } from "./strip-catalog.js";

/** Existing draft identities stay valid; designed-strip companions are additional print looks. */
export const STRIP_QR_TEMPLATES = STRIP_DESIGNS.filter(d => d.qr).map(({id,name}) => [id.replace(/^strip-/, "qr-"), name]);
export const TEMPLATES = [["klasik", "Klasik"], ["marun", "Marun"], ["minimal", "Minimal"], ["botani", "Botani"], ["songket", "Songket"], ["kertas", "Kertas"], ...STRIP_QR_TEMPLATES];

/** Paper sizes in millimetres. The sheet is drawn at exactly this shape and scales with the page, so print matches the preview. */
export const SIZES = [
  { id: "a6", label: "A6", use: "Kad meja", w: 105, h: 148 },
  { id: "a5", label: "A5", use: "Standee meja", w: 148, h: 210 },
  { id: "a4", label: "A4", use: "Standee / dinding", w: 210, h: 297 },
  { id: "a3", label: "A3", use: "Poster", w: 297, h: 420 }
];

export const MAX = { occasion: 40, tagline: 80, note: 80 };

export const defaultDesign = () => ({
  template: "klasik", size: "a5",
  occasion: "Walimatul Urus", tagline: "Tinggalkan sedikit kenangan bersama kami", note: "",
  showSteps: true, showHashtag: true, showCode: true
});

const text = (v, max, fallback) => (typeof v === "string" ? v.slice(0, max) : fallback);
const flag = (v, fallback) => (typeof v === "boolean" ? v : fallback);

/** Anything stored on the phone may be old, edited or damaged: keep what is valid, fill the rest from the defaults. */
export function normalizeDesign(raw) {
  const d = defaultDesign();
  if (!raw || typeof raw !== "object") return d;
  return {
    template: TEMPLATES.some(([id]) => id === raw.template) ? raw.template : d.template,
    size: SIZES.some((s) => s.id === raw.size) ? raw.size : d.size,
    occasion: text(raw.occasion, MAX.occasion, d.occasion),
    tagline: text(raw.tagline, MAX.tagline, d.tagline),
    note: text(raw.note, MAX.note, d.note),
    showSteps: flag(raw.showSteps, d.showSteps),
    showHashtag: flag(raw.showHashtag, d.showHashtag),
    showCode: flag(raw.showCode, d.showCode)
  };
}

export const draftKey = (slug) => `kenang-standee-${slug}`;

/** The CSS that makes the print dialog use the chosen paper with no margin, so the sheet fills the page. */
export function pageRule(sizeId) {
  const s = SIZES.find((x) => x.id === sizeId) || SIZES[1];
  return `@page { size: ${s.w}mm ${s.h}mm; margin: 0; }`;
}

/** "27.10.2026" style date from an ISO date, for the sheet. */
export const sheetDate = (iso) => (iso ? iso.split("-").reverse().join(" · ") : "");

/** The WhatsApp message for "Cetak untuk saya": what to print, how many, and where the event is, so we can quote without a back-and-forth. */
export function printEnquiry({ names, design, qty, url }) {
  const look = TEMPLATES.find(([id]) => id === design.template)?.[1] || design.template;
  const size = SIZES.find((s) => s.id === design.size) || SIZES[1];
  const n = Math.min(500, Math.max(1, Math.round(Number(qty)) || 1));
  return [
    `Salam, saya mahu tempah cetakan kod QR untuk majlis ${names}.`,
    `Rekaan: ${look}, saiz ${size.label} (${size.use.toLowerCase()}), kuantiti ${n}.`,
    `Pautan majlis: ${url}`,
    "Saya akan hantar fail PDF rekaan. Boleh beritahu harga dan tempoh siap?"
  ].join("\n");
}
