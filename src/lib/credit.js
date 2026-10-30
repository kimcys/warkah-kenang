import { h } from "./dom.js";

/**
 * The "Kad oleh warkah" credit at the foot of a page. The light file on a light page, the dark file when the phone is in dark mode;
 * `light: true` is for Warkah's own pages (couple and staff), which are never dark.
 */
export const creditNode = (alt, { light = false } = {}) => light
  ? h("span", { class: "gl-credit" }, h("img", { src: "/brand/credit-light.png", alt, height: "18" }))
  : h("picture", { class: "gl-credit" },
    h("source", { media: "(prefers-color-scheme: dark)", srcset: "/brand/credit-dark.png" }),
    h("img", { src: "/brand/credit-light.png", alt, height: "18" }));
