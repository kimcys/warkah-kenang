import { displayNames } from "../lib/names.js";
import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { quizFor } from "../lib/quiz.js";
import { t } from "../lib/i18n.js";
import { answerFeel, countUp, staggerIn } from "../lib/gsap-motion.js";
import { confetti } from "../lib/lottie-seal.js";

// "Teka Pengantin": one question at a time with a progress bar, instant right / wrong and an optional note from the
// couple, then a score on a maroon page. The best score stays on this phone.
export function quiz({ event, slug, go, rerender }) {
  const questions = quizFor(event, getStore().getSettings?.(slug));
  const root = h("main", { class: "page flow quiz" });
  const bestKey = `kenang-quiz-${slug}`;
  const best = () => { try { return Number(localStorage.getItem(bestKey)) || 0; } catch { return 0; } };
  const header = () => h("header", { class: "bar" },
    h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: () => go(`/${slug}`) }, icon("back")),
    h("h1", {}, t("Teka Pengantin")));
  const set = (cls, ...nodes) => { root.className = `page flow quiz ${cls}`; root.replaceChildren(...nodes.flat().filter(Boolean)); window.scrollTo(0, 0); };
  let i = 0;
  let score = 0;

  const question = () => {
    const q = questions[i];
    let chosen = -1;
    const feedback = h("div", { class: "qnote", hidden: true, "aria-live": "polite" });
    const nextBtn = h("button", { class: "btn primary", hidden: true, onclick: () => { i += 1; i < questions.length ? question() : finish(); } }, i + 1 < questions.length ? t("Soalan seterusnya") : t("Lihat skor"));
    const buttons = q.options.map((text, idx) => h("button", { class: "opt", onclick: () => {
      if (chosen >= 0) return;
      chosen = idx;
      const right = idx === q.answer;
      if (right) score += 1;
      buttons.forEach((b, k) => {
        b.disabled = true;
        if (k === q.answer) { b.classList.add("right"); b.append(h("span", { class: "mark" }, icon("check"))); }
        else if (k === idx) { b.classList.add("wrong"); b.append(h("em", {}, t("Pilihan anda"))); }
      });
      answerFeel(buttons[idx], right);
      feedback.textContent = `${right ? t("Betul!") : t("Alamak, bukan itu.")}${q.note ? ` ${q.note}` : ""}`;
      feedback.hidden = false; nextBtn.hidden = false;
      nextBtn.scrollIntoView({ block: "nearest", behavior: "smooth" });
    } }, h("span", {}, text)));
    set("", header(),
      h("div", { class: "qprog", "aria-hidden": "true" }, questions.map((_, k) => h("i", { class: k <= i ? "on" : "" }))),
      h("div", { class: "qhead" }, h("p", { class: "eyebrow" }, t("Soalan {i} daripada {n}", { i: i + 1, n: questions.length })), h("h2", {}, q.q)),
      h("div", { class: "opts" }, buttons), feedback,
      h("div", { class: "bottom" }, nextBtn));
    staggerIn(buttons);
  };

  const finish = () => {
    const prev = best();
    try { if (score > prev) localStorage.setItem(bestKey, String(score)); } catch { /* private mode */ }
    const ratio = score / questions.length;
    const title = ratio === 1 ? t("Kawan baik sejati!") : ratio >= 0.6 ? t("Hebat! Anda rapat dengan pengantin.") : t("Ada lagi yang boleh dikenali.");
    const text = ratio === 1 ? t("Anda kenal {names} dengan sangat baik.", { names: `${displayNames(event.couple.first, event.couple.second)}` }) : t("Anda betul {score} daripada {n} soalan.", { score, n: questions.length });
    const done = h("div", { class: "qdone" },
        h("p", { class: "gold-eyebrow" }, t("Skor anda")),
        h("div", { class: "scorering" }, h("div", {}, String(score), h("small", {}, `/${questions.length}`))),
        h("h2", {}, title), h("p", { class: "lead" }, text),
        score > prev && prev > 0 ? h("span", { class: "newrec" }, t("Rekod baharu")) : null);
    set("done", done,
      h("div", { class: "qdone-actions" },
        h("button", { class: "btn cream", onclick: () => go(`/${slug}/create`) }, t("Cipta Kenangan")),
        h("div", { class: "pair dark" },
          h("button", { class: "btn light", onclick: () => { i = 0; score = 0; question(); } }, t("Main semula")),
          h("button", { class: "btn light", onclick: () => go(`/${slug}`) }, t("Kembali")))));
    const num = h("span", {}, String(score)); const ringText = done.querySelector(".scorering > div"); ringText.firstChild.replaceWith(num); countUp([num]);
    if (ratio >= 0.6) setTimeout(() => confetti(done), 350);
  };

  if (!questions.length) set("", header(), h("p", { class: "muted center pad2" }, t("Belum ada kuiz untuk majlis ini.")));
  else question();
  return root;
}
