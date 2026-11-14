import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { reducedMotion } from "./motion.js";
import { play } from "./sound.js";
import { qrDataUrl } from "./qr.js";

// The owned event’s explicit Links & QR page. An envelope rises, opens, and the table card comes out of it; the QR
// is drawn from left to right and the wax seal is pressed beside it; then the buttons appear (3.2 s, tap anywhere to skip, not played with reduced
// motion). The QR is the real one for the guest page. The seal is pressed on the card's corner, not over the QR, so the code always scans.
// Design: docs/ui-audit/v2/Warkah v2 QR Ready Prototype.dc.html.

/** [state, ms]: 1 the heading and the envelope, 2 the flap opens, 3 the card rises, 4 it comes forward and the QR is drawn, 5 the seal is pressed, 7 the buttons. */
export const READY_STEPS = [[80, 1], [700, 2], [1100, 3], [1700, 4], [2700, 5], [3200, 7]];

/**
 * `s` is readySummary(...): { names, path, url, code, hashtag, dateLabel, activeUntil }. `links` holds what each button does:
 * { print(), guest: href, tv: href, edit(), dashboard(), upgrade (or null) }. Returns the element; it plays itself.
 */
export function readyView({ s, event, links, copy,hubUrl }) {
  const qr = h("img", { class: "rd-qrimg", alt: t("Kod QR untuk tetamu"), width: 200, height: 200 });
  qrDataUrl(s.url, { size: 480 }).then((src) => { qr.src = src; }).catch(() => { qr.hidden = true; });
  const wa = `https://wa.me/?text=${encodeURIComponent(`${t("Imbas atau buka untuk hantar kenangan anda")}: ${s.url}`)}`;

  const head = h("div", { class: "rd-head" }, h("span", { class: "rd-eb" }, t("Pautan & QR")), h("h1", {}, s.names), h("p", {}, [event.name, s.dateLabel].filter(Boolean).join(" · ")));
  // the envelope in two layers with the card between them, so the card really comes out of it
  const envBack = h("div", { class: "rd-env back" }, h("div", { class: "sh" }), h("div", { class: "bk" }), h("div", { class: "fl" }, h("i", {})));
  const envFront = h("div", { class: "rd-env front" }, h("div", { class: "fr" }));
  const card = h("div", { class: "rd-card" },
    h("small", {}, icon("camera"), t("Imbas · kongsi kenangan")),
    h("div", { class: "rd-qr" }, qr),
    h("b", {}, s.names), h("span", {}, s.dateLabel),
    h("img", { class: "rd-seal", src: "/brand/seal-w.webp", alt: "", width: 64, height: 64 }), h("i", { class: "rd-ring" }));
  const stage = h("div", { class: "rd-stage" }, envBack, card, envFront);

  const copyBtn = h("button", { type: "button", class: "hv-btn light wk-tool-action", onclick: () => copy(s.url) }, icon("copy"), t("Salin pautan"));
  const details = h("p", { class: "rd-details" }, [s.code && `${t("Kod majlis")} ${s.code}`, s.hashtag, s.activeUntil && `${t("Dinding aktif hingga")} ${s.activeUntil}`].filter(Boolean).join("  ·  "));
  const acts = h("div", { class: "rd-acts" },
    h("div", { class: "rd-main" },
      links.setup ? h("button", { type: "button", class: "hv-btn wk-tool-action", onclick: links.setup }, icon("check"), t("Semak persediaan majlis")) : null,
      h("button", { type: "button", class: "hv-btn wk-tool-action", onclick: links.print }, icon("print"), t("Cetak kad meja")),
      copyBtn,
      h("a", { class: "hv-btn light wk-tool-action", href: wa, target: "_blank", rel: "noopener" }, icon("whatsapp"), t("Kongsi WhatsApp"))),
    h("div", { class: "rd-links" },
      h("a", { href: links.guest, target: "_blank", rel: "noopener" }, icon("eye"), t("Lihat halaman tetamu")),
      h("a", { href: links.tv, target: "_blank", rel: "noopener" }, icon("tv"), t("Buka paparan TV"))),
    h("div", { class: "rd-quiet" },
      h("button", { type: "button", onclick: links.edit }, t("Pilih rupa halaman")),
      h("button", { type: "button", onclick: links.dashboard }, t("Buka dashboard pasangan")),
      links.upgrade ? h("button", { type: "button", onclick: links.upgrade }, t("Naik taraf pakej")) : null),
    details);

  const el = h("div", { class: "rd wk-ui wk-tool-links", "data-s": "0" }, head,h('div',{class:'wk-links-grid'},stage,h('section',{class:'wk-links-details'},
    h('label',{},t('Pautan tetamu'),h('input',{value:s.url,readonly:true})),
    h('label',{},t('Kod majlis'),h('input',{value:s.code||'',readonly:true})),
    s.code?h('button',{class:'wk-btn',type:'button',onclick:()=>copy(s.code)},t('Salin kod')):null,
    h('p',{},t('Kod QR dan kod majlis membawa tetamu ke majlis ini. Hashtag ialah hiasan; ia bukan carian umum.')),
    hubUrl?h('div',{},h('p',{},t('Satu pautan untuk semua majlis')),h('input',{value:hubUrl,readonly:true,'aria-label':t('Satu pautan untuk semua majlis')}),h('button',{class:'wk-btn',onclick:()=>copy(hubUrl)},t('Salin pautan')),h('a',{href:hubUrl,target:'_blank',rel:'noopener'},t('Buka dalam tab baharu'))):null,acts)));
  let timers = [];
  const set = (n) => { el.dataset.s = String(n); };
  const skip = () => { timers.forEach(clearTimeout); timers = []; set(7); };
  if (reducedMotion()) set(7);
  else {
    for (const [ms, n] of READY_STEPS) timers.push(setTimeout(() => { if (n === 5) { play("thump"); try { navigator.vibrate?.([16, 40, 30]); } catch { /* not every phone */ } } set(n); }, ms));
    el.addEventListener("pointerdown", () => { if (Number(el.dataset.s) < 7) skip(); }, { once: true });
  }
  el.cleanup = () => timers.forEach(clearTimeout);
  return el;
}
