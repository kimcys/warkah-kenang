import { doneHere } from "../lib/challenges.js";
import { guestHeader,guestReading } from '../lib/guest-shell.js';
import { guestVisit,publicMemories,guestDestination } from '../lib/guest-navigation.js';
import { memoryCard } from '../lib/memory-card.js';
import { openGuestMemory } from './wall.js';
import { demoNotice } from "../lib/demo-notice.js";
import { recoveryLink } from "../lib/upload-recovery.js";
import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { t, langSwitch, getLang } from "../lib/i18n.js";
import { timeLabel, longDate } from "../lib/when.js";
import { quizFor } from "../lib/quiz.js";
import { toneOf } from "../lib/frames.js";
import { envelope, linerFor, initialsOf } from "../lib/envelope.js";
import { reducedMotion } from "../lib/motion.js";
import { creditNode } from "../lib/credit.js";
import { soundSwitch, play } from "../lib/sound.js";
import { quizCard } from "../lib/quiz-card.js";
import { heroOpen } from "../lib/hero-open.js";
import { laptopComposer } from "../lib/laptop-composer.js";

// Landing (what a guest sees after scanning the QR): the couple's letter on its envelope, one action under it, and the latest
// memories as small prints. When the couple has turned the welcome on, the envelope is closed first and opens once per visit.
// The welcome opening shows on every fresh load of a guest page (arriving, or a refresh). Moving around inside the app does not repeat it.


export function landing({ event, slug, go, rerender,mount }) {
  const visit=guestVisit(slug,event.demoVariant),reading=guestReading({slug,screen:"home",mount,rerender,demoVariant:event.demoVariant});
  let active=true,viewer=null;const cards=[],timers=[];let cancelJump=()=>{};
  mount?.(()=>{active=false;viewer?.close();cards.forEach(c=>c.dispose());timers.forEach(clearTimeout);cancelJump();});
  const later=(fn,ms)=>timers.push(setTimeout(()=>{if(active)fn();},ms));
  const onLanguage=()=>reading.language();
  const navigate=path=>go(path.includes("/quiz")||path.includes("/create")?guestDestination(slug,path.includes("/quiz")?"quiz":"create",`/${slug}`)+(path.includes("?")?"?"+path.split("?")[1]:""):path);
  const { couple } = event;
  const lang = getLang();
  const reduced = reducedMotion();
  const initials = initialsOf(couple.first, couple.second);
  const eyebrow = [event.name, event.dateLabel].filter(Boolean); // two short lines, so a long event name never leaves a stray dot
  const when = [longDate(event.date, lang), timeLabel(event.time, lang), event.venue].filter(Boolean).join(" · ");
  const hasQuiz = quizFor(event, getStore().getSettings?.(slug)).length;
  const closed = event.uploadsOpen === false; // legacy events do not send this, so only an explicit false counts
  const demoCultureNote = slug === "demo" && event.demoCulture !== "malay"
    ? h("p", { class: "gl-browse-note demo-culture-empty", role: "status" }, t("Gambar contoh untuk majlis ini belum tersedia. Anda masih boleh mencuba kamera, menulis ucapan atau merakam suara dan video sendiri."))
    : null;

  // The welcome opening: every guest sees it when they arrive, once per visit (the preview forces it). It no longer depends on a setting.
  const forced = new URLSearchParams(location.search).has("welcome");
  const welcome = forced ? !visit.previewWelcomed : !visit.welcomed;

  // The demo has no cover of its own, so it shows the website's real photo; a couple's own page shows their cover or none.
  const demoCover = slug === "demo" && event.demoPhotosAvailable !== false && !event.coverUrl ? { src: "/demo-media/cover.webp", srcset: null, alt: t("Gambar {names}", { names: `${couple.first} & ${couple.second}` }) } : null;
  // With a cover photo the page opens on the photo itself (v2): the opening is the seal breaking and the photo growing to fill the top.
  const photo = event.coverUrl ? { src: event.coverUrl, srcset: null, alt: t("Gambar {names}", { names: `${couple.first} & ${couple.second}` }) } : demoCover ? { src: demoCover.src, srcset: demoCover.srcset, alt: demoCover.alt } : null;
  const classic = welcome && !photo; // the opening on an envelope of text, for a page with no photo
  const env = envelope({
    initials, liner: linerFor(event.theme?.decoration),
    state: welcome ? "closed" : "out",
    letter: event.coverUrl || demoCover
      ? { photo: event.coverUrl || demoCover.src, photoSrcset: event.coverUrl ? null : demoCover.srcset, photoAlt: t("Gambar {names}", { names: `${couple.first} & ${couple.second}` }), names: [couple.first, couple.second] }
      : { eyebrow, names: [couple.first, couple.second], line: event.welcome || t("Tinggalkan sepatah doa atau sekeping gambar untuk kami simpan.") },
    label: t("Buka warkah"), onSeal: welcome ? () => open() : null
  });

  // ---- the page under the letter ----
  const strip = h("div", { class: "gl-prints", "aria-live": "polite" });
  const seeAll = h("a", { href: `/${slug}/wall`, hidden: true, onclick: (e) => { e.preventDefault(); go(`/${slug}/wall`); } });
  const recent = h("div", { class: "gl-sec" },
    h("div", { class: "gl-sec-head" }, h("h2", {}, t("Kenangan terbaru")), seeAll), strip);
  getStore().listMemories(slug, { status: "approved" }).then((result) => {
    if(!active)return;const items=publicMemories(result);
    if (!items.length) {
      strip.replaceWith(h("div", { class: "gl-empty" }, h("strong", {}, t("Belum ada kenangan di dinding.")), h("span", {}, t("Kenangan akan muncul di sini selepas diluluskan pengantin."))));
      return;
    }
    seeAll.textContent = t("Lihat semua · {n}", { n: items.length });
    seeAll.hidden = false;
    strip.replaceChildren(...items.slice(0, 3).map((m) => {
      const card=memoryCard(m,{event,size:'thumb'});card.el.inert=true;cards.push(card);
      const button=h('button',{type:'button',class:'gl-print wk-recent-open','data-memory-id':m.id,'aria-label':`${t('Lihat kenangan')} · ${m.name||t('Tetamu')}`,onclick:()=>openRecent(m.id)},card.el);
      return button;
    }));
    function openRecent(id){visit.homeOpener||=id;viewer=openGuestMemory({list:items,start:items.findIndex(m=>m.id===id),event,slug,onLanguage,onChange:m=>{visit.homeMemory=m.id;},onClose:()=>{viewer=null;if(active){visit.homeMemory=null;visit.homeOpener=null;}}});}
    if(visit.homeMemory){requestAnimationFrame(()=>{if(!active)return;strip.querySelector(`[data-memory-id="${CSS.escape(visit.homeOpener||visit.homeMemory)}"]`)?.focus({preventScroll:true});openRecent(visit.homeMemory);});}
  }).catch(() => {if(active)strip.replaceChildren(h("p",{role:"status"},t("Tidak dapat memuatkan kenangan")));});

  const copy = h("button", { type: "button", onclick: async () => {
    try { await navigator.clipboard.writeText(event.hashtag); } catch { if (copy.isConnected) toast(t("Tidak dapat menyalin. Salin teks yang dipaparkan secara manual.")); return; }
    copy.lastChild.textContent = t("Disalin");
    later(() => (copy.lastChild.textContent = t("Salin")), 2000);
  } }, icon("copy"), h("span", {}, t("Salin")));
  const tag = event.hashtag ? h("div", { class: "gl-tag" }, h("span", { class: "gl-chip" }, event.hashtag, copy)) : null;

  const primary = closed
    ? h("button", { class: "btn primary", onclick: () => go(`/${slug}/wall`) }, icon("images"), t("Lihat dinding kenangan"))
    : h("button", { class: "btn primary", onclick: () => navigate(`/${slug}/create`) }, icon("camera"), t("Cipta kenangan"));
  const body = h("div", { class: `gl-body wk-ui wk-guest-home-body${classic ? " pending" : ""}`, "data-event-theme":"", inert: classic ? true : null },
    guestHeader({event,slug,go:navigate,onLanguage,preferences:false}),
    demoCultureNote,
    when ? h("p", { class: "gl-when" }, when) : null,
    demoNotice(slug, { details: true }),
    event.memoryCap != null ? h("p", { class: "gl-browse-note" }, t("Majlis percuma · had {n} kiriman keseluruhan untuk semua tetamu, bukan setiap tetamu.", { n: event.memoryCap })) : null,
    primary,
    recoveryLink({ slug, go:navigate }),
    closed ? null : h("a", { class: "btn light gl-browse", href: `/${slug}/wall`, onclick: (e) => { e.preventDefault(); go(`/${slug}/wall`); } }, icon("images"), t("Lihat kenangan tetamu")),
    h("p", { class: "gl-browse-note" }, t(slug === "demo" ? "Cuba lihat kenangan contoh atau hantar kenangan anda sendiri." : "Kenangan yang diluluskan pengantin boleh dilihat oleh semua tetamu."), " ", t("Ketik gambar untuk lihat. Guna anak panah untuk gambar seterusnya, tanpa tayangan automatik.")),
    closed ? h("div", { class: "gl-note" }, icon("lock"), h("span", {}, t("Pengantin telah menutup muat naik. Anda masih boleh melihat dinding dan memberi reaksi."))) : null,
    !closed&&event.prompts?.length?h('section',{class:'wk-home-challenges'},h('h2',{},t('Cabaran daripada pengantin')),event.prompts.map((prompt,i)=>h('button',{type:'button',class:'wk-btn',onclick:()=>navigate(`/${slug}/create?prompt=${i}`)},doneHere(slug).includes(prompt)?icon('check'):null,prompt))):null,
    recent,
    hasQuiz ? quizCard({ event, count: hasQuiz, go: () => navigate(`/${slug}/quiz`) }) : null, tag);

  // ---- the welcome opening ----
  const intro = classic ? h("div", { class: "gl-intro" },
    h("span", { class: "eb" }, eyebrow.map((line) => h("span", {}, line))), h("span", { class: "from" }, t("Sepucuk warkah daripada")),
    h("span", { class: "nm" }, couple.first, " ", h("i", {}, "&"), " ", couple.second)) : null;
  const skip = classic ? h("button", { class: "skip", onclick: () => open(true) }, t("Langkau")) : h("span", {});
  const openBtn = classic ? h("button", { class: "btn primary", onclick: () => open() }, t("Buka warkah")) : null;
  const overlay = classic ? h("div", { class: "gl-welcome" }, openBtn, h("span", { class: "hint" }, t("atau ketik meterai pada sampul")), creditNode(t("Kad oleh warkah"))) : null;

  let player = null, opened = false;
  const reveal = () => { body.removeAttribute("inert"); body.classList.remove("pending"); };
  function open(instant = false) {
    if (opened) return;
    opened = true;
    visit.welcomed = true;if(forced)visit.previewWelcomed=true;
    intro?.classList.add("gone"); overlay?.classList.add("gone");
    later(() => overlay?.remove(), 400);
    if (instant || reduced) { env.set("out"); reveal(); return; }
    // the actions are tappable from 600 ms and fade in from 900 ms; a tap anywhere jumps to the end
    player = env.play("open");
    play("thump"); later(() => play("rustle"), 450); later(() => play("ting"), 1100);
    later(() => body.removeAttribute("inert"), 600);
    later(() => body.classList.remove("pending"), 900);
    const jump = () => { player?.finish(); reveal(); main.removeEventListener("pointerdown", jump); };
    main.addEventListener("pointerdown", jump, { once: true });cancelJump=()=>{player?.cancel();main.removeEventListener("pointerdown",jump);};
  }


  // ---- the photo page (v2): the cover photo is the hero ----
  if (photo) {
    const line = event.welcome || t("Tinggalkan sepatah doa atau sekeping gambar untuk kami simpan.");
    const heroText = h("div", { class: "gl-hero-text" },
      h("span", { class: "eb" }, eyebrow.join(" · ")),
      h("span", { class: "nm" }, couple.first, " ", h("i", {}, "&"), " ", couple.second),
      event.hashtag ? h("span", { class: "tg" }, event.hashtag) : null);
    const hero = h("header", { class: "gl-hero" },
      h("img", { class: "gl-hero-img", src: photo.src, srcset: photo.srcset || null, sizes: "(min-width: 480px) 480px, 100vw", alt: photo.alt, fetchpriority: "high", draggable: "false" }),
      h("div", { class: "gl-hero-shade" }),
      h("div", { class: "gl-hero-bar" }, soundSwitch({ compact: true }), langSwitch(onLanguage)),
      heroText);
    const cta = body.querySelector(".btn.primary"); cta.classList.add("gl-cta");
    // on a laptop the page has a second column: the first step of a memory right here (a dropped picture, a wish, the microphone)
    const composer=closed?null:laptopComposer({slug,event,go:navigate,mount});
    const parts=[...body.children];
    const pageBody = h("div", { class: "gl-body gl-body2 wk-ui wk-guest-home-body", "data-event-theme":"" }, parts[0],h("p", { class: "gl-line" }, line),...parts.slice(1).flatMap(node=>node===recent?[composer,node]:[node]));
    const page = h("main", { class: `gl gl-photo gl-wide${welcome && !reduced ? " opening" : ""}` }, hero, pageBody);
    if (welcome && !reduced) {
      visit.welcomed = true;if(forced)visit.previewWelcomed=true;
      const opening = heroOpen({
        photo: photo.src, srcset: photo.srcset, alt: photo.alt, names: [couple.first, couple.second], eyebrow: t("Warkah untuk anda"), dateLabel: event.dateLabel || "",
        hint: t("Ketik meterai untuk membuka"), openLabel: t("Buka warkah"), skipLabel: t("Langkau"), credit: creditNode(t("Kad oleh warkah")), heroEl: hero,
        onDone: () => { page.classList.remove("opening"); hero.inert = false; pageBody.inert = false; }
      });
      mount?.(()=>opening.dispose());
      hero.inert = true; pageBody.inert = true; // the page waits behind the opening (it keeps its place for the photo to grow into)
      page.append(opening.el);
    }
    reading.restore();return page;
  }

  const main = h("main", { class: "gl" },
    h("div", { class: "gl-bar" }, skip, soundSwitch({ compact: true }), langSwitch(onLanguage)),
    h("div", { class: "gl-stage" }, intro, env.el),
    h("div", { class: "gl-under" }, body, overlay));
  reading.restore();return main;
}
