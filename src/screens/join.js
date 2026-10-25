import { h } from "../lib/dom.js";
import { findByCode } from "../lib/events.js";
import { t, langSwitch } from "../lib/i18n.js";

// For guests who cannot scan the QR: type the event code (or hashtag) printed on the standee.
export function join({ go, rerender }) {
  const input = h("input", { type: "text", class: "code", placeholder: t("Kod majlis atau #hashtag"), autocapitalize: "characters", autocomplete: "off", "aria-label": t("Kod majlis atau #hashtag") });
  const err = h("p", { class: "err", role: "alert" }, "");
  const open = async () => {
    err.textContent = "";
    if (!input.value.trim()) return;
    const e = await findByCode(input.value);
    if (e) go(`/${e.slug}`); else err.textContent = t("Kod tidak dijumpai. Semak semula ejaan pada standee.");
  };
  input.addEventListener("keydown", (ev) => ev.key === "Enter" && open());
  return h("main", { class: "page join" },
    h("img", { class: "seal", src: "/brand/seal.png", alt: "" }),
    h("div", { class: "titles" }, h("p", { class: "eyebrow" }, "Warkah Kenang"), h("h1", {}, t("Masuk ke kenangan"))),
    h("p", { class: "lead" }, t("Taip kod majlis atau hashtag yang tertera pada standee di majlis.")),
    h("div", { class: "form" }, input, h("button", { class: "btn primary", onclick: open }, t("Teruskan")), err),
    langSwitch(rerender)
  );
}
