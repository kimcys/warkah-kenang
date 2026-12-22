// The names on an event, written once for every screen: "Aiman & Alyana" for a wedding, one name for any other kind
// ("Mei Ling", "Keluarga Rajan", "Syarikat Contoh"). Never "Mei Ling & ".
import { h } from "./dom.js";
import { displayNames } from "../../shared/event-kinds.ts";
export { displayNames };

/** The same, as page content with the styled "&" some headings use. */
export const ampNames = (first, second) => (String(second ?? "").trim() ? [first, " ", h("i", {}, "&"), " ", second] : [first]);

/** Initials for a seal or a badge: "A & A", or one letter. */
const segments = typeof Intl.Segmenter === "function" && new Intl.Segmenter(undefined, {granularity:"grapheme"});
export function initial(name) {
  const text = String(name ?? "").trim();
  return segments ? segments.segment(text).containing(0)?.segment || "" : Array.from(text)[0] || "";
}
export const nameInitials = (first, second) => displayNames(initial(first), initial(second));
