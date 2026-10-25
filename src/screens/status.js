import { h } from "../lib/dom.js";
import { t } from "../lib/i18n.js";

// Full-page message in the Warkah style (a wax seal, a gold rule): expired event, unknown event.
export function statusPage({ title, text, go }) {
  return h("main", { class: "page status" },
    h("div", { class: "body" },
      h("img", { class: "seal", src: "/brand/seal-w.png", alt: "" }),
      h("h1", {}, title),
      h("div", { class: "rule short" }),
      h("p", { class: "lead" }, text)),
    h("div", { class: "help" },
      h("strong", { class: "serif" }, t("Tidak dijumpai?")),
      h("span", {}, t("Sila imbas semula kod QR di majlis, atau "), h("a", { href: "/join", onclick: (e) => { e.preventDefault(); go("/join"); } }, t("masukkan kod majlis")), ".")),
    h("img", { class: "credit", src: "/brand/credit-light.png", alt: t("Kad oleh warkah") })
  );
}
