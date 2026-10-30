import { h, icon } from "../lib/dom.js";
import { findByCode } from "../lib/events.js";
import { t, langSwitch } from "../lib/i18n.js";
import { creditNode } from "../lib/credit.js";

// For guests who cannot scan the QR: type the event code (or hashtag) printed on the QR sheet.
export function join({ go, rerender }) {
  const input = h("input", { type: "text", id: "join-code", placeholder: t("Kod majlis atau #hashtag"), autocapitalize: "characters", autocomplete: "off", spellcheck: "false", "aria-describedby": "join-help" });
  const field = h("div", { class: "jn-field" }, input);
  const help = h("div", { class: "jn-help", id: "join-help" }, t("Huruf besar atau kecil, kedua-duanya diterima."));
  const button = h("button", { class: "btn primary", onclick: () => open() }, t("Teruskan"));

  const setBad = (message) => {
    field.classList.toggle("bad", Boolean(message));
    input.setAttribute("aria-invalid", message ? "true" : "false");
    field.querySelector(".ico")?.remove();
    if (message) field.append(icon("alert"));
    help.classList.toggle("bad", Boolean(message));
    help.setAttribute("role", message ? "alert" : "");
    help.replaceChildren(...(message ? [icon("alert"), h("span", {}, message)] : [t("Huruf besar atau kecil, kedua-duanya diterima.")]));
  };
  async function open() {
    setBad("");
    if (!input.value.trim()) return;
    button.disabled = true;
    const e = await findByCode(input.value);
    button.disabled = false;
    if (e) go(`/${e.slug}`); else setBad(t("Kod ini tidak dijumpai. Semak ejaan pada helaian QR."));
  }
  input.addEventListener("keydown", (ev) => ev.key === "Enter" && open());
  input.addEventListener("input", () => field.classList.contains("bad") && setBad(""));
  return h("main", { class: "jn" },
    h("div", { class: "gl-bar" }, h("span", {}), langSwitch(rerender)),
    h("div", { class: "jn-body" },
      h("h1", {}, t("Masuk ke majlis")),
      h("p", { class: "lead" }, t("Masukkan kod majlis yang tertera pada helaian QR.")),
      h("label", { class: "jn-label", for: "join-code" }, t("Kod majlis")),
      field, help, button,
      h("p", { class: "jn-alt" }, t("Ada kod QR? Imbas dengan kamera telefon anda.")),
      creditNode(t("Kad oleh warkah · warkah.web.app"))));
}
