import { h } from "./dom.js";
import { t } from "./i18n.js";
import markRaw from "../assets/warkah/mark.svg?raw";
import wordRaw from "../assets/warkah/wordmark.svg?raw";

/**
 * The "Kad oleh [seal] warkah · kenang.warkah.com.my" credit at the foot of a page: the same small parchment scroll as on the Warkah engine's cards
 * (rolled ends, torn edges, aged paper), centred at the bottom. The paper, the rolls and the ink come from the page's theme (--ink, --accent,
 * --soft, --paper), so it follows the couple's colours. The seal and the script wordmark are inline vectors so they stay sharp on any screen.
 * `alt` and `{ light }` are kept for the callers that still pass them.
 */
const inside = (raw) => raw.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "").replace(/<title>.*?<\/title>/, "");
const MARK = inside(markRaw).replaceAll('fill="#6B2119"', 'fill="currentColor"').replaceAll('stroke="#F5EDE0"', 'class="detail-line"').replaceAll('fill="#F5EDE0"', 'class="detail-fill"');
const WORD = inside(wordRaw).replaceAll('fill="#2B1B18"', 'fill="currentColor"');
const svg = (cls, box, body) => { const el = document.createElementNS("http://www.w3.org/2000/svg", "svg"); el.setAttribute("class", cls); el.setAttribute("viewBox", box); el.setAttribute("aria-hidden", "true"); el.setAttribute("focusable", "false"); el.innerHTML = body; return el; };

export const creditNode = (alt) => h("div", { class: "warkah-credit" },
  h("a", { class: "credit-scroll", href: "https://kenang.warkah.com.my", target: "_blank", rel: "noopener noreferrer", "aria-label": `${alt || t("Kad oleh warkah")} · kenang.warkah.com.my` },
    h("span", { class: "roll", "aria-hidden": "true" }),
    h("span", { class: "paper" }, h("span", { class: "credit-by" }, t("Kad oleh")), svg("credit-mark", "0 0 200 200", MARK), svg("credit-name", "0 0 671 240", WORD), h("span", { class: "credit-dot", "aria-hidden": "true" }, "·"), h("span", { class: "credit-domain" }, "kenang.warkah.com.my")),
    h("span", { class: "roll roll-r", "aria-hidden": "true" })));
