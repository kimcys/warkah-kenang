import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { quizFor } from "../lib/quiz.js";
import { t, langSwitch } from "../lib/i18n.js";

// "Teka pengantin": one question at a time, instant right/wrong, a score at the end. The best score stays on this phone.
export function quiz({ event, slug, go, rerender }) {
  const questions = quizFor(event, getStore().getSettings?.(slug));
  const root = h("main", { class: "page flow quiz" });
  const bestKey = `kenang-quiz-${slug}`;
  const best = () => { try { return Number(localStorage.getItem(bestKey)) || 0; } catch { return 0; } };
  const header = h("header", { class: "bar" },
    h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: () => go(`/${slug}`) }, icon("back")),
    h("h1", { class: "serif" }, t("Teka Pengantin")));
  const set = (...nodes) => root.replaceChildren(header, h("div", { class: "lang-row" }, langSwitch(rerender)), ...nodes.filter(Boolean));
  let i = 0;
  let score = 0;

  const question = () => {
    const q = questions[i];
    let answered = false;
    const feedback = h("p", { class: "feedback", "aria-live": "polite" });
    const nextBtn = h("button", { class: "btn primary", hidden: true, onclick: () => { i += 1; i < questions.length ? question() : finish(); } }, i + 1 < questions.length ? t("Soalan seterusnya") : t("Lihat skor"));
    const buttons = q.options.map((text, idx) => h("button", { class: "opt", onclick: () => {
      if (answered) return;
      answered = true;
      const right = idx === q.answer;
      if (right) score += 1;
      buttons.forEach((b, k) => { b.disabled = true; if (k === q.answer) b.classList.add("right"); else if (k === idx) b.classList.add("wrong"); });
      feedback.textContent = right ? t("Betul! 🎉") : t("Alamak, bukan itu. 😅");
      nextBtn.hidden = false;
    } }, text));
    set(
      h("p", { class: "muted center" }, t("Soalan {i} / {n}", { i: i + 1, n: questions.length })),
      h("section", { class: "panel qbox" }, h("h2", { class: "serif" }, q.q), h("div", { class: "opts" }, buttons), feedback),
      nextBtn);
  };

  const finish = () => {
    const prev = best();
    try { if (score > prev) localStorage.setItem(bestKey, String(score)); } catch { /* private mode */ }
    const ratio = score / questions.length;
    const verdict = ratio === 1 ? t("Sempurna! Anda kenal pengantin dengan sangat baik. 💍") : ratio >= 0.6 ? t("Hebat! Anda memang rapat dengan pengantin.") : t("Tak mengapa, ada lagi yang boleh dikenali. 😄");
    set(h("div", { class: "sent" },
      h("span", { class: "tick" }, icon("check")),
      h("h1", { class: "serif" }, t("Skor anda: {score}/{n}", { score, n: questions.length })),
      h("p", {}, verdict),
      score > prev && prev > 0 ? h("p", { class: "badge gold" }, t("Rekod baharu!")) : null,
      h("button", { class: "btn primary", onclick: () => { i = 0; score = 0; question(); } }, t("Main semula")),
      h("button", { class: "btn light", onclick: () => go(`/${slug}/create`) }, t("Cipta Kenangan")),
      h("button", { class: "btn light", onclick: () => go(`/${slug}`) }, t("Kembali"))));
  };

  if (!questions.length) set(h("p", { class: "muted center" }, t("Belum ada kuiz untuk majlis ini.")));
  else question();
  return root;
}
