import { guestHeader,guestReading } from '../lib/guest-shell.js';
import { guestVisit,guestReturn,guestDestination } from '../lib/guest-navigation.js';
import { reducedMotion } from '../lib/motion.js';
import { h, icon } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { quizFor } from "../lib/quiz.js";
import { t, langSwitch } from "../lib/i18n.js";

// "Teka Pengantin": one question at a time with a progress bar, instant right / wrong and an optional note from the
// couple, then a score on a maroon page. The best score stays on this phone.
export function quiz({ event, slug, go, rerender,mount }) {
  const questions = quizFor(event, getStore().getSettings?.(slug));
  const visit=guestVisit(slug),fingerprint=JSON.stringify(questions);
  if(visit.quiz?.fingerprint!==fingerprint)visit.quiz={fingerprint,index:0,answers:[],done:false};
  const draft=visit.quiz,reading=guestReading({slug,screen:'quiz',mount,rerender});
  const root = h("main", { class: "page flow quiz wk-ui wk-guest-quiz",'data-event-theme':'' });
  const bestKey = `kenang-quiz-${slug}`;
  const best = () => { try { return Number(localStorage.getItem(bestKey)) || 0; } catch { return 0; } };
  const header=()=>guestHeader({event,slug,go,onLanguage:reading.language,title:'Teka Pengantin',back:()=>go(guestReturn(slug,'quiz'))});
  const set=(cls,...nodes)=>{root.className=`page flow quiz wk-ui wk-guest-quiz ${cls}`;root.replaceChildren(...nodes.flat().filter(Boolean));};
  let i=draft.index;
  const scoreNow=()=>questions.reduce((n,q,k)=>n+(draft.answers[k]===q.answer?1:0),0);
  const demo = slug === "demo";
  const arrow = () => { const s = h("span", { class: "v3-ico", "aria-hidden": "true" }); s.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'; return s.firstChild; };
  // Redesigned demo markup (accepted artboards): steps bar + eyebrow, one raised card with the seal, lettered radiogroup, footer.
  const questionV3 = () => {
    const q = questions[i], total = questions.length;
    let chosen = draft.answers[i] ?? -1;
    const keys = "ABCDEFGH";
    const feedback = h("p", { class: "qq-feedback", role: "status", "aria-live": "polite", hidden: true });
    const nextBtn = h("button", { type: "button", class: "v3-btn v3-btn-primary qq-next", disabled: true, onclick: () => { i += 1; draft.index = i; i < total ? questionV3() : finish(); window.scrollTo(0, 0); } }, i + 1 < total ? t("Soalan seterusnya") : t("Lihat skor"), arrow());
    const buttons = q.options.map((text, idx) => h("button", { type: "button", role: "radio", "aria-checked": "false", class: "v3-opt", onclick: () => { if (chosen >= 0) return; chosen = idx; draft.answers[i] = idx; paintAnswer(); } },
      h("span", { class: "v3-k" }, keys[idx] || String(idx + 1)), h("span", { class: "qq-text" }, text), h("span", { class: "v3-st" })));
    const paintAnswer = () => {
      if (chosen < 0) return;
      buttons.forEach((b, k) => {
        const st = b.querySelector(".v3-st");
        b.setAttribute("aria-checked", String(k === chosen));
        if (k === q.answer) { b.className = "v3-opt is-correct v3-is-correct"; st.textContent = t("Betul"); }
        else if (k === chosen) { b.className = "v3-opt is-wrong v3-is-wrong"; st.textContent = t("Bukan ini"); }
        else b.className = "v3-opt is-disabled v3-is-disabled";
        b.setAttribute("aria-disabled", "true"); b.tabIndex = k === chosen ? 0 : -1;
      });
      feedback.textContent = `${chosen === q.answer ? t("Betul!") : t("Alamak, bukan itu.")}${q.note ? " " + q.note : ""}`;
      feedback.hidden = false; nextBtn.disabled = false;
    };
    paintAnswer();
    const restart = () => { i = 0; draft.index = 0; draft.answers = []; draft.done = false; draft.previousBest = null; questionV3(); window.scrollTo(0, 0); };
    set("qq", header(),
      h("div", { class: "qq-progress" },
        h("div", { class: "v3-steps", role: "progressbar", "aria-valuemin": "1", "aria-valuemax": String(total), "aria-valuenow": String(i + 1), "aria-label": t("Soalan {i} daripada {n}", { i: i + 1, n: total }) }, questions.map((_, k) => h("i", { class: k <= i ? "v3-on" : "" }))),
        h("div", { class: "qq-meta" }, h("span", { class: "v3-eyebrow" }, t("Soalan {i} daripada {n}", { i: i + 1, n: total })), h("span", { class: "qq-score" }, t("Markah {s} / {n}", { s: scoreNow(), n: total })))),
      h("section", { class: "v3-card qq-card" },
        h("img", { class: "qq-seal", src: "/brand/seal.webp", alt: "", width: 64, height: 64 }),
        h("h2", { class: "qq-q" }, q.q),
        h("div", { class: "qq-opts", role: "radiogroup", "aria-label": t("Pilihan jawapan") }, buttons),
        feedback),
      h("div", { class: "qq-foot" },
        h("button", { type: "button", class: "v3-btn v3-btn-ghost qq-restart", onclick: restart }, t("Mula semula")), nextBtn));
  };
  const question = () => {
    if (demo) return questionV3();
    const q = questions[i];
    let chosen = draft.answers[i]??-1;
    const feedback = h("div", { class: "qnote", hidden: true, "aria-live": "polite" });
    const nextBtn = h("button", { class: "btn primary", hidden: true, onclick: () => { i += 1;draft.index=i;i < questions.length ? question() : finish();window.scrollTo(0,0); } }, i + 1 < questions.length ? t("Soalan seterusnya") : t("Lihat skor"));
    const feedbackFor=idx=>{
      buttons.forEach((b,k)=>{b.disabled=true;if(k===q.answer){b.classList.add('right');b.append(h('span',{class:'mark'},icon('check')));}else if(k===idx){b.classList.add('wrong');b.append(h('em',{},t('Pilihan anda')));}});
      feedback.textContent=`${idx===q.answer?t('Betul!'):t('Alamak, bukan itu.')}${q.note?' '+q.note:''}`;
      feedback.hidden=false;nextBtn.hidden=false;
    };
    const buttons=q.options.map((text,idx)=>h('button',{class:'opt',onclick:()=>{
      if(chosen>=0)return;chosen=idx;draft.answers[i]=idx;feedbackFor(idx);nextBtn.scrollIntoView({block:'nearest',behavior:reducedMotion()?'auto':'smooth'});
    }},h('span',{},text)));
    if(chosen>=0)feedbackFor(chosen);
    set("", header(),
      h("div", { class: "qprog", "aria-hidden": "true" }, questions.map((_, k) => h("i", { class: k <= i ? "on" : "" }))),
      h("div", { class: "qcard" },
        h("div", { class: "qhead" }, h("p", { class: "eyebrow" }, t("Soalan {i} daripada {n}", { i: i + 1, n: questions.length })), h("h2", {}, q.q)),
        h("div", { class: "opts" }, buttons), feedback),
      h("div", { class: "bottom" }, nextBtn));
  };

  const finish = () => {
    draft.done=true;const score=scoreNow();
    const prev = draft.previousBest ??= best();
    try { if (score > prev) localStorage.setItem(bestKey, String(score)); } catch { /* private mode */ }
    const ratio = score / questions.length;
    const title = ratio === 1 ? t("Kawan baik sejati!") : ratio >= 0.6 ? t("Hebat! Anda rapat dengan pengantin.") : t("Ada lagi yang boleh dikenali.");
    const text = ratio === 1 ? t("Anda kenal {names} dengan sangat baik.", { names: `${event.couple.first} & ${event.couple.second}` }) : t("Anda betul {score} daripada {n} soalan.", { score, n: questions.length });
    if (demo) {
      const names = `${event.couple.first} & ${event.couple.second}`;
      const restart = () => { i = 0; draft.index = 0; draft.answers = []; draft.done = false; draft.previousBest = null; questionV3(); window.scrollTo(0, 0); };
      set("qq qq-done", header(),
        h("section", { class: "v3-card qq-final" },
          h("img", { class: "qq-seal", src: "/brand/seal.webp", alt: "", width: 64, height: 64 }),
          h("span", { class: "v3-eyebrow" }, t("Skor anda")),
          h("div", { class: "qq-ring", role: "img", "aria-label": t("Anda betul {score} daripada {n} soalan.", { score, n: questions.length }) }, h("b", {}, String(score)), h("small", {}, `/ ${questions.length}`)),
          h("h2", { class: "qq-q" }, title),
          h("p", { class: "qq-lead" }, ratio === 1 ? t("Anda kenal {names} dengan sangat baik.", { names }) : text),
          score > prev && prev > 0 ? h("span", { class: "v3-tag v3-gold" }, t("Rekod baharu")) : null),
        h("div", { class: "qq-foot qq-foot-done" },
          h("button", { type: "button", class: "v3-btn v3-btn-ghost", onclick: restart }, t("Main semula")),
          h("button", { type: "button", class: "v3-btn v3-btn-secondary", onclick: () => go(guestReturn(slug, "quiz")) }, t("Kembali")),
          h("button", { type: "button", class: "v3-btn v3-btn-primary", onclick: () => go(guestDestination(slug, "create", `/${slug}/quiz`)) }, t("Cipta Kenangan"), arrow())));
      return;
    }
    set("done",header(),
      h("div", { class: "qdone" },
        h("p", { class: "gold-eyebrow" }, t("Skor anda")),
        h("div", { class: "scorering" }, h("div", {}, String(score), h("small", {}, `/${questions.length}`))),
        h("h2", {}, title), h("p", { class: "lead" }, text),
        score > prev && prev > 0 ? h("span", { class: "newrec" }, t("Rekod baharu")) : null),
      h("div", { class: "qdone-actions" },
        h("button", { class: "btn cream", onclick: () => go(guestDestination(slug,"create",`/${slug}/quiz`)) }, t("Cipta Kenangan")),
        h("div", { class: "pair dark" },
          h("button", { class: "btn light", onclick: () => { i = 0;draft.index=0;draft.answers=[];draft.done=false;draft.previousBest=null;question(); } }, t("Main semula")),
          h("button", { class: "btn light", onclick: () => go(guestReturn(slug,"quiz")) }, t("Kembali")))));
  };

  if (!questions.length) set("", header(), h("p", { class: "muted center pad2" }, t("Belum ada kuiz untuk majlis ini.")));
  else if(draft.done)finish();else question();
  reading.restore();
  return root;
}
