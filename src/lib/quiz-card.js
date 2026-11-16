import { displayNames } from "./names.js";
import { h, icon } from "./dom.js";
import { t } from "./i18n.js";

/**
 * The "Guess the couple" invitation, drawn so a guest cannot miss it: a card with a question mark that wiggles, a headline and the number of questions.
 * `go` opens the quiz. `compact` is the slim version for the wall and the thank-you page.
 */
export function quizCard({ event, count, go, compact = false }) {
  const first = event.couple?.first || ""; const second = event.couple?.second || "";
  return h("button", { type: "button", class: `qc${compact ? " compact" : ""}`, onclick: go },
    h("span", { class: "qc-ic", "aria-hidden": "true" }, icon("quiz"), h("i", { class: "qc-ring" })),
    h("span", { class: "qc-tx" },
      h("small", {}, count === 1 ? t("1 soalan") : t("{n} soalan", { n: count })),
      h("strong", {}, t("Teka Pengantin")),
      compact ? null : h("span", {}, t("Sejauh mana anda kenal {names}?", { names: displayNames(first, second) }))),
    h("span", { class: "qc-go" }, t("Main"), icon("arrow")));
}
