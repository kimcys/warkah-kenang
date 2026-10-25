import { h } from "../lib/dom.js";
import { findByCode } from "../lib/events.js";

// For guests who cannot scan the QR: type the event code or hashtag printed on the standee.
export function join({ go }) {
  const input = h("input", { type: "text", placeholder: "Kod majlis atau #hashtag", autocapitalize: "characters", autocomplete: "off" });
  const err = h("p", { class: "muted center", role: "alert" }, "");
  const open = async () => {
    err.textContent = "Mencari…";
    const e = await findByCode(input.value);
    if (e) go(`/${e.slug}`); else err.textContent = "Kod tidak dijumpai. Semak semula kod pada kad meja.";
  };
  input.addEventListener("keydown", (ev) => ev.key === "Enter" && open());
  return h("main", { class: "page center" },
    h("h1", { class: "serif" }, "Masuk ke kenangan"),
    h("p", { class: "muted" }, "Taip kod majlis atau hashtag yang tertera di majlis."),
    h("label", { class: "field" }, input),
    h("button", { class: "btn primary", onclick: open }, "Teruskan"),
    err
  );
}
