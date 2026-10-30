import { h } from "./dom.js";

/** The "Kad oleh warkah" credit at the foot of a guest page. The light file on a light page, the dark file when the phone is in dark mode. */
export const creditNode = (alt) =>
  h("picture", { class: "gl-credit" },
    h("source", { media: "(prefers-color-scheme: dark)", srcset: "/brand/credit-dark.png" }),
    h("img", { src: "/brand/credit-light.png", alt, height: "18" }));
