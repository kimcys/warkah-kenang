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
import { uploadsNotice, earlyNote } from "../lib/uploads-notice.js";
import { heroOpen } from "../lib/hero-open.js";
import { laptopComposer } from "../lib/laptop-composer.js";

// Landing (what a guest sees after scanning the QR): the couple's letter on its envelope, one action under it, and the latest
// memories as small prints. When the couple has turned the welcome on, the envelope is closed first and opens once per visit.
// The welcome opening shows on every fresh load of a guest page (arriving, or a refresh). Moving around inside the app does not repeat it.
let welcomed = false;

export function landing({ event, slug, go, rerender }) {
  const { couple } = event;
  const lang = getLang();
  const reduced = reducedMotion();
  const initials = initialsOf(couple.first, couple.second);
  const eyebrow = [event.name, event.dateLabel].filter(Boolean); // two short lines, so a long event name never leaves a stray dot
  const when = [longDate(event.date, lang), timeLabel(event.time, lang), event.venue].filter(Boolean).join(" · ");
  const hasQuiz = quizFor(event, getStore().getSettings?.(slug)).length;
  const closed = event.uploadsOpen === false; // legacy events do not send this, so only an explicit false counts

  // The welcome opening: every guest sees it when they arrive, once per visit (the preview forces it). It no longer depends on a setting.
  const forced = new URLSearchParams(location.search).has("welcome");
  const welcome = forced || !welcomed;

  // The demo has no cover of its own, so it shows the website's real photo; a couple's own page shows their cover or none.
  const demoCover = slug === "demo" && !event.coverUrl ? { src: "/demo-media/cover.webp", srcset: null, alt: t("Gambar {names}", { names: `${couple.first} & ${couple.second}` }) } : null;
  // With a cover photo the page opens on the photo itself (v2): the opening is the seal breaking and the photo growing to fill the top.
  // A couple with no cover photo gets the same page: the hero is a drawn panel in their own colours (no stock picture of someone else).
  const plainCover = () => {
    const th = event.theme || {}, ink = /^#[0-9a-f]{3,8}$/i.test(th.ink || "") ? th.ink : "#6B2119", acc = /^#[0-9a-f]{3,8}$/i.test(th.accent || "") ? th.accent : "#B98A3E";
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${ink}"/><stop offset="1" stop-color="${acc}" stop-opacity=".92"/></linearGradient><radialGradient id="r" cx=".3" cy=".22" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".24"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="900" height="1200" fill="url(#g)"/><rect width="900" height="1200" fill="url(#r)"/><g fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="2"><circle cx="450" cy="520" r="200"/><circle cx="450" cy="520" r="250"/><circle cx="450" cy="520" r="300"/><circle cx="450" cy="520" r="350"/></g></svg>`;
    return { src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`, srcset: null, alt: t("Gambar {names}", { names: `${couple.first} & ${couple.second}` }) };
  };
  const photo = event.coverUrl ? { src: event.coverUrl, srcset: null, alt: t("Gambar {names}", { names: `${couple.first} & ${couple.second}` }) } : demoCover ? { src: demoCover.src, srcset: demoCover.srcset, alt: demoCover.alt } : plainCover();
  const classic = welcome && !photo; // the opening on an envelope of text, for a page with no photo
  const env = envelope({
    initials, liner: linerFor(event.theme?.decoration),
    state: welcome ? "closed" : "out",
    letter: photo
      ? { photo: photo.src, photoSrcset: photo.srcset, photoAlt: t("Gambar {names}", { names: `${couple.first} & ${couple.second}` }), names: [couple.first, couple.second] }
      : { eyebrow, names: [couple.first, couple.second], line: event.welcome || t("Tinggalkan sepatah doa atau sekeping gambar untuk kami simpan.") },
    label: t("Buka warkah"), onSeal: welcome ? () => open() : null
  });

  // ---- the page under the letter ----
  const strip = h("div", { class: "gl-prints", "aria-live": "polite" });
  const seeAll = h("a", { href: `/${slug}/wall`, hidden: true, onclick: (e) => { e.preventDefault(); go(`/${slug}/wall`); } });
  const recent = h("div", { class: "gl-sec" },
    h("div", { class: "gl-sec-head" }, h("h2", {}, t("Kenangan terbaru")), seeAll), strip);
  getStore().listMemories(slug, { status: "approved" }).then((items) => {
    if (!items.length) {
      strip.replaceWith(h("div", { class: "gl-empty" }, h("strong", {}, t("Belum ada kenangan di dinding.")), h("span", {}, t("Kenangan akan muncul di sini selepas diluluskan pengantin."))));
      return;
    }
    seeAll.textContent = t("Lihat semua · {n}", { n: items.length });
    seeAll.hidden = false;
    strip.replaceChildren(...items.slice(0, 3).map((m) => print(m, () => go(`/${slug}/wall`))));
  }).catch(() => {});

  const copy = h("button", { type: "button", onclick: async () => {
    try { await navigator.clipboard.writeText(event.hashtag); } catch { /* the chip text can still be selected by hand */ }
    copy.lastChild.textContent = t("Disalin");
    setTimeout(() => (copy.lastChild.textContent = t("Salin")), 2000);
  } }, icon("copy"), h("span", {}, t("Salin")));
  const tag = event.hashtag ? h("div", { class: "gl-tag" }, h("span", { class: "gl-chip" }, event.hashtag, copy)) : null;

  const primary = closed
    ? h("button", { class: "btn primary", onclick: () => go(`/${slug}/wall`) }, icon("images"), t("Lihat dinding kenangan"))
    : h("button", { class: "btn primary", onclick: () => go(`/${slug}/create`) }, icon("camera"), t("Cipta kenangan"));
  const body = h("div", { class: `gl-body${classic ? " pending" : ""}`, inert: classic ? true : null },
    when ? h("p", { class: "gl-when" }, when) : null,
    demoNotice(slug, { details: true }),
    event.memoryCap != null ? h("p", { class: "gl-browse-note" }, t("Majlis percuma · had {n} kiriman keseluruhan untuk semua tetamu, bukan setiap tetamu.", { n: event.memoryCap })) : null,
    primary,
    recoveryLink({ slug, go }),
    closed ? null : h("a", { class: "btn light gl-browse", href: `/${slug}/wall`, onclick: (e) => { e.preventDefault(); go(`/${slug}/wall`); } }, icon("images"), t("Lihat kenangan tetamu")),
    h("p", { class: "gl-browse-note" }, t(slug === "demo" ? "Cuba lihat kenangan contoh atau hantar kenangan anda sendiri." : "Kenangan yang diluluskan pengantin boleh dilihat oleh semua tetamu."), " ", t("Ketik gambar untuk lihat. Guna anak panah untuk gambar seterusnya, tanpa tayangan automatik.")),
    closed ? h("div", { class: "gl-note" }, icon("lock"), h("span", {}, uploadsNotice(event)?.text || "")) : null,
    earlyNote(event) ? h("div", { class: "gl-note" }, icon("clock"), h("span", {}, earlyNote(event))) : null,
    recent,
    hasQuiz ? quizCard({ event, count: hasQuiz, go: () => go(`/${slug}/quiz`) }) : null, tag);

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
    welcomed = true;
    intro?.classList.add("gone"); overlay?.classList.add("gone");
    setTimeout(() => overlay?.remove(), 400);
    if (instant || reduced) { env.set("out"); reveal(); return; }
    // the actions are tappable from 600 ms and fade in from 900 ms; a tap anywhere jumps to the end
    player = env.play("open");
    play("thump"); setTimeout(() => play("rustle"), 450); setTimeout(() => play("ting"), 1100);
    setTimeout(() => body.removeAttribute("inert"), 600);
    setTimeout(() => body.classList.remove("pending"), 900);
    const jump = () => { player?.finish(); reveal(); main.removeEventListener("pointerdown", jump); };
    main.addEventListener("pointerdown", jump, { once: true });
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
      h("div", { class: "gl-hero-bar" }, soundSwitch({ compact: true }), langSwitch(rerender)),
      heroText);
    const cta = body.querySelector(".btn.primary"); cta.classList.add("gl-cta");
    // on a laptop the page has a second column: the first step of a memory right here (a dropped picture, a wish, the microphone)
    const pageBody = h("div", { class: "gl-body gl-body2" }, h("p", { class: "gl-line" }, line), closed ? null : laptopComposer({ slug, event, go }), cta, ...[...body.children].filter((c) => c !== cta));
    const page = h("main", { class: `gl gl-photo gl-wide${welcome && !reduced ? " opening" : ""}` }, hero, pageBody);
    if (welcome && !reduced) {
      welcomed = true;
      const opening = heroOpen({
        photo: photo.src, srcset: photo.srcset, alt: photo.alt, names: [couple.first, couple.second], eyebrow: t("Warkah untuk anda"), dateLabel: event.dateLabel || "",
        hint: t("Ketik meterai untuk membuka"), openLabel: t("Buka warkah"), skipLabel: t("Langkau"), credit: creditNode(t("Kad oleh warkah")), heroEl: hero,
        onDone: () => { page.classList.remove("opening"); hero.inert = false; pageBody.inert = false; }
      });
      hero.inert = true; pageBody.inert = true; // the page waits behind the opening (it keeps its place for the photo to grow into)
      page.append(opening.el);
    }
    return page;
  }

  const main = h("main", { class: "gl" },
    h("div", { class: "gl-bar" }, skip, soundSwitch({ compact: true }), langSwitch(rerender)),
    h("div", { class: "gl-stage" }, intro, env.el),
    h("div", { class: "gl-under" }, body, overlay));
  return main;
}

// A small print for the "recent" row: a framed photo, a wish on maroon, a clip or a voice note.
function print(m, onOpen) {
  const who = h("div", { class: "who" }, m.sample ? `${t("Contoh")} · ${m.name || t("Tetamu")}` : m.name || t("Tetamu"));
  let pic;
  if (m.type === "photo" || m.type === "strip") pic = h("div", { class: "pic" }, h("img", { src: m.mediaUrl, alt: "", loading: "lazy" }));
  else if (m.type === "video" || m.type === "boomerang") pic = h("div", { class: "pic clip" }, icon("play"));
  else if (m.type === "voice") pic = h("div", { class: "pic clip" }, icon("mic"));
  else pic = h("div", { class: `pic wish tone-${toneOf(m)}` }, `“${(m.message || "").slice(0, 70)}”`);
  return h("button", { class: "gl-print", onclick: onOpen }, pic, m.type !== "message" && m.message ? h("span", { class: "memory-caption preview" }, m.message) : null, who);
}
