import {cassetteArt} from './cassette-art.js';
import {wishNote} from './wish-note.js';
import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { toneOf } from "./frames.js";

// A small print for the "recent" row: a framed photo, a wish on maroon, a clip or a voice note.
export function print(m, onOpen) {
  const who = h("div", { class: "who" }, m.name || t("Tetamu"));
  let pic;
  if (m.type === "photo" || m.type === "strip") pic = h("div", { class: "pic" }, h("img", { src: m.mediaUrl, alt: "", loading: "lazy" }));
  else if (m.type === "video" || m.type === "boomerang") pic = h("div", { class: "pic clip" }, icon("play"));
  else if (m.type === "voice") pic = h("div", { class:"pic wk-cassette-thumb" },cassetteArt({name:m.name,compact:true}).el);
  else pic = wishNote({message:m.message,tone:toneOf(m),className:"pic wish",compact:true});
  return h("button", { class: "gl-print", onclick: onOpen }, pic, m.type !== "message" && m.message ? h("span", { class: "memory-caption preview" }, m.message) : null, who);
}
