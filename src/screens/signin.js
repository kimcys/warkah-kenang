import { h } from "../lib/dom.js";

// Sign-in page for the couple and for Warkah staff: maroon, the wordmark, one Google button.
export function signInView({ eyebrow, title, lead = "Log masuk dengan e-mel Google yang didaftarkan untuk majlis ini.", onSignIn, error = "" }) {
  const err = h("p", { class: "signerr", role: "alert", hidden: !error }, error);
  const btn = h("button", { class: "btn cream", onclick: async () => {
    try { await onSignIn(); } catch (e) { err.textContent = "Log masuk gagal. Cuba lagi."; err.hidden = false; console.error(e); }
  } }, h("span", { class: "gmark" }, "G"), "Log masuk dengan Google");
  return h("main", { class: "page signin" },
    h("div", { class: "signbody" },
      h("img", { class: "wordmark", src: "/brand/wordmark-cream.png", alt: "warkah" }),
      h("p", { class: "gold-eyebrow" }, eyebrow),
      h("h1", {}, title),
      h("p", { class: "lead" }, lead)),
    h("div", { class: "signactions" }, btn, err),
    h("img", { class: "credit", src: "/brand/credit-dark.png", alt: "Kad oleh warkah" }));
}
