import { displayNames } from "../lib/names.js";
import { managementTrail } from "../lib/management-trail.js";
import { managementReturnPath } from "../lib/dashboard-navigation.js";
import { browserSetupStorage, detailsFingerprint, saveSetup, setupLinks } from "../lib/setup-progress.js";
import { h, icon, toast } from "../lib/dom.js";
import { printQr } from "../lib/qr.js";
import { kenangUrl } from "../lib/events.js";
import { MAX, SIZES, TEMPLATES, defaultDesign, draftKey, normalizeDesign, pageRule, printEnquiry, sheetDate } from "../lib/standee.js";
import { mailLink } from "../lib/site.js";
import { t } from "../lib/i18n.js";
import "../styles/qr-strip-designs.css";
import "../styles/strip-fonts.css";

// The QR designer, for the couple: 1 pick a look and a paper size, 2 the words, 3 check and print (or save as PDF for a print shop).
// The draft is kept on this phone as it is edited. The sheet is built from the same function for the big preview, the small look
// pickers and the printed page, and everything on it is sized in cqw (a share of the sheet's width), so all three always match.
const STEPS = [["design", "Reka bentuk"], ["words", "Ayat"], ["print", "Semak & cetak"]];
const positions=new Map(),drafts=new Map();

function loadDraft(slug) {
  try { return normalizeDesign(JSON.parse(localStorage.getItem(draftKey(slug)))); } catch { return normalizeDesign(null); }
}

/** The printable sheet. `design` is a normalized design; `qr` is a data URL. */
export function sheetNode({ event, design, qr, url }) {
  // the address guests type is this site's own (kenang.warkah.com.my on the live site), taken from the page's link, never a fixed name
  const host = new URL(url).host;
  return h("section", { class: `qrs tpl-${design.template} size-${design.size}` },
    design.template === "qr-pos-udara-v1" ? h("img", {class:"qrs-post-seal",src:"/brand/seal.webp",alt:"","aria-hidden":"true"}) : null,
    design.template === "qr-warta-pengantin-v1" ? h("div", {class:"qrs-masthead","aria-hidden":"true"}, "Warta Pengantin") : null,
    design.template === "qr-pas-pelepasan-v1" ? h("div", {class:"qrs-pass-edge","aria-hidden":"true"}) : null,
    design.template === "qr-tayangan-perdana-v1" ? h("div", {class:"qrs-clapper","aria-hidden":"true"}) : null,
    design.template === "qr-lagu-kita-v1" ? h("div", {class:"qrs-music-track","aria-hidden":"true"}, h("i"), h("span",{},"‹   ◁   ▷   ▷   ›")) : null,
    h("div", { class: "qrs-frame" },
      h("div", { class: "qrs-in" },
        h("div", { class: "qrs-top" },
          design.occasion ? h("span", { class: "qrs-eyebrow" }, defaultWords(design.occasion)) : null,
          h("h2", { class: "qrs-names" }, `${displayNames(event.couple.first, event.couple.second)}`),
          event.date ? h("span", { class: "qrs-date" }, sheetDate(event.date)) : null),
        design.tagline ? h("p", { class: "qrs-tag" }, defaultWords(design.tagline)) : null,
        h("div", { class: "qrs-qrbox" }, h("img", { class: "qrs-qr", src: qr, alt: t("Kod QR kenangan") })),
        design.showSteps ? h("div", { class: "qrs-steps" }, h("span", {}, t("1 · Imbas")), h("i", {}, "·"), h("span", {}, t("2 · Swafoto / ucapan")), h("i", {}, "·"), h("span", {}, t("3 · Hantar"))) : null,
        h("div", { class: "qrs-code" },
          design.showHashtag && event.hashtag ? h("strong", {}, event.hashtag) : null,
          design.showCode && event.eventCode ? h("span", {}, t("atau taip kod {code} di {host}/join", { code: event.eventCode, host })) : null,
          design.note ? h("em", {}, design.note) : null),
        // the flat, one-colour seal and plain text: it prints the same in colour and in black and white
        h("div", { class: "qrs-credit" }, h("img", { class: "qrs-seal", src: "/brand/mark-onecolour-ink.png", alt: "" }), h("span", {}, `${t("Kad oleh warkah")} · ${host}`)))));
}

// The words the designer starts with are stored as written (BM); while they are unchanged, an English page shows them in English.
const DEFAULT_WORDS = new Set([defaultDesign().tagline, defaultDesign().occasion]);
const defaultWords = (text) => (DEFAULT_WORDS.has(text) ? t(text) : text);

export function standee({ event, slug, go,mount }) {
  const url = kenangUrl(slug);
  const setupStorage = browserSetupStorage();
  saveSetup(setupStorage, slug, { qrOpenedAt: Date.now() });
  const requested = (kind) => saveSetup(setupStorage, slug, { qrAttemptFor: detailsFingerprint(event), qrAttemptKind: kind, qrSavedFor: null, qrScannedFor: null });
  let design = normalizeDesign(drafts.get(slug)||loadDraft(slug));
  let step = positions.get(slug)||"design",alive=true;mount?.(()=>{alive=false;positions.set(slug,step);});
  let qr = "";

  const v3 = slug === "demo";   // the accepted redesign (preview on the left, every control in one column on the right) is for the demo; real events keep the three steps
  const pageStyle = h("style", {});
  const preview = h("div", { class: "qrs-stage" });
  const panel = h("div", { class: "qrs-panel no-print" });
  const tabs = h("div", { class: "qrs-tabs no-print", role: "tablist" });
  const savedNote = h("p", { class: "muted center no-print qrs-saved", role: "status" });

  const persist = () => {
    drafts.set(slug,{...design});
    try { localStorage.setItem(draftKey(slug), JSON.stringify(design)); savedNote.textContent = t("Draf disimpan di telefon ini."); } catch { savedNote.textContent = t("Draf tidak dapat disimpan. Kekalkan halaman ini terbuka."); }
  };
  const change = (patch, { redrawPanel = false } = {}) => {
    design = normalizeDesign({ ...design, ...patch });
    pageStyle.textContent = pageRule(design.size);
    drawPreview();
    if (redrawPanel) drawPanel();
    persist();
  };

  const drawPreview = () => { if (qr) preview.replaceChildren(sheetNode({ event, design, qr, url })); };

  const drawTabs = () => tabs.replaceChildren(...STEPS.map(([id, label], i) =>
    h("button", { role: "tab", "aria-selected": String(step === id), class: step === id ? "on" : "", onclick: () => { step = id; drawTabs(); drawPanel(); } }, `${i + 1} · ${t(label)}`)));

  const toggle = (key, label) => h("label", { class: "consent slim" },
    h("input", { type: "checkbox", checked: design[key], onchange: (e) => change({ [key]: e.target.checked }) }), h("span", {}, label));
  const field = (key, label, hint) => {
    const el = h("input", { type: "text", maxlength: MAX[key], value: design[key], autocomplete: "off" });
    el.addEventListener("input", () => change({ [key]: el.value }));
    return h("label", { class: "field flat" }, label, el, hint ? h("span", { class: "muted" }, hint) : null);
  };

  const designPanel = () => [
    h("p", { class: "eyebrow section-label" }, t("Pilih rekaan")),
    h("div", { class: "qrs-looks" }, TEMPLATES.map(([id, label]) =>
      h("button", { class: `qrs-look${design.template === id ? " on" : ""}`, "aria-pressed": String(design.template === id), onclick: () => change({ template: id }, { redrawPanel: true }) },
        h("span", { class: "qrs-mini" }, qr ? sheetNode({ event, design: { ...design, template: id, size: "a6" }, qr, url }) : null),
        h("strong", {}, t(label))))),
    h("div", { class: "btnrow" }, h("button", { class: "btn primary", onclick: () => { step = "words"; drawTabs(); drawPanel(); } }, t("Seterusnya: ayat")))
  ];
  const wordsPanel = () => [
    field("occasion", t("Jenis majlis"), t("Cth. Walimatul Urus, Majlis Pertunangan, Aqiqah.")),
    field("tagline", t("Ayat jemputan")),
    field("note", t("Pesanan tambahan (pilihan)"), t("Cth. Sila senyum dan kongsi!")),
    h("div", { class: "qrs-toggles" },
      toggle("showSteps", t("Tunjuk 3 langkah (Imbas, Swafoto, Hantar)")),
      toggle("showHashtag", t("Tunjuk hashtag")),
      toggle("showCode", t("Tunjuk kod majlis untuk yang tidak boleh mengimbas"))),
    h("div", { class: "btnrow" }, h("button", { class: "btn primary", onclick: () => { step = "print"; drawTabs(); drawPanel(); } }, t("Seterusnya: semak & cetak")))
  ];
  const printPanel = () => [
    h("p", { class: "eyebrow section-label" }, t("Saiz kertas")),
    h("div", { class: "qrs-sizes", role: "radiogroup", "aria-label": t("Saiz kertas") }, SIZES.map((s) =>
      h("button", { class: `qrs-size${design.size === s.id ? " on" : ""}`, role: "radio", "aria-checked": String(design.size === s.id), onclick: () => change({ size: s.id }, { redrawPanel: true }) },
        h("strong", {}, t(s.label)), h("span", {}, t(s.use)), h("small", {}, `${s.w} × ${s.h} mm`)))),
    h("div", { class: "fstack" },
      h("button", { class: "btn primary", disabled:!qr,onclick: () => { requested("print"); window.print(); } }, icon("download"), t("Cetak / simpan PDF")),
      h("button", { class: "btn light", disabled:!qr,onclick: downloadQr }, icon("download"), t("Muat turun kod QR sahaja (PNG)"))),
    h("p", { class: "muted" }, t("Pada dialog cetak, pilih saiz kertas yang sama, skala 100% dan tiada pengepala. Untuk kedai cetak, pilih \"Save as PDF\" dan hantar fail itu.")),
    h("p", { class: "muted" }, t("Kod QR membawa tetamu terus ke halaman anda, jadi ia tidak perlu dicetak semula jika anda menukar rekaan.")),
    h("p", { class: "muted" }, t("Dicetak dari pelayar: tiada tanda potong atau bleed. Setiap helaian muat tepat pada kertas dengan tepi putih kira-kira 5 mm, dan kod QR dicetak hitam di atas putih supaya mudah diimbas. Cuba cetak satu dan imbas dahulu sebelum mencetak banyak.")),
    printForMe()
  ];
  // t("Cetak untuk saya"): an e-mail with the design, size and quantity already written (Warkah quotes; nothing is ordered or paid here)
  function printForMe() {
    const qty = h("input", { type: "number", min: "1", max: "500", value: "10", inputmode: "numeric" });
    const link = h("a", { class: "btn light" }, icon("envelope"), t("Tanya harga cetakan melalui e-mel"));
    const update = () => { link.href = mailLink(printEnquiry({ names: `${displayNames(event.couple.first, event.couple.second)}`, design, qty: qty.value, url })); };
    qty.addEventListener("input", update); update();
    return h("section", { class: "panel" },
      h("h2", { class: "serif" }, t("Cetak untuk saya")),
      h("p", { class: "muted" }, t("Tidak mahu mencari kedai cetak? E-mel kami rekaan, saiz dan kuantiti, dan kami beri harga.")),
      h("label", { class: "field flat" }, t("Kuantiti"), qty), link);
  }
  // demo: one column, in the order of the artboard: size, look, the words, then download
  const demoPanel = () => {
    const chips = (items, current, pick, label) => h("div", { class: "v3-sd-chips", role: "radiogroup", "aria-label": label }, items.map(([id, text, hint]) =>
      h("button", { type: "button", class: "v3-chip", role: "radio", "aria-checked": String(current === id), "aria-pressed": String(current === id), title: hint || "", onclick: () => pick(id) }, text)));
    const tag = h("input", { class: "v3-input", id: "v3-sd-occasion", type: "text", maxlength: MAX.occasion, value: design.occasion, autocomplete: "off" });
    tag.addEventListener("input", () => change({ occasion: tag.value }));
    const msg = h("textarea", { class: "v3-input", id: "v3-sd-tagline", maxlength: MAX.tagline, autocomplete: "off" }, design.tagline);
    const count = h("span", { class: "v3-hint" }, t("{n} / {max} aksara", { n: design.tagline.length, max: MAX.tagline }));
    msg.addEventListener("input", () => { change({ tagline: msg.value }); count.textContent = t("{n} / {max} aksara", { n: design.tagline.length, max: MAX.tagline }); });
    const note = h("input", { class: "v3-input", id: "v3-sd-note", type: "text", maxlength: MAX.note, value: design.note, autocomplete: "off" });
    note.addEventListener("input", () => change({ note: note.value }));
    const sw = (key, label) => h("label", { class: "v3-sd-check" }, h("input", { type: "checkbox", checked: design[key], onchange: (e) => change({ [key]: e.target.checked }) }), h("span", {}, label));
    return [
      h("div", { class: "v3-field" }, h("span", { class: "v3-lbl" }, t("Saiz cetakan")), chips(SIZES.map((x) => [x.id, x.label, `${t(x.use)} · ${x.w} × ${x.h} mm`]), design.size, (id) => change({ size: id }, { redrawPanel: true }), t("Saiz kertas"))),
      h("div", { class: "v3-field" }, h("span", { class: "v3-lbl" }, t("Gaya")), chips(TEMPLATES.map(([id, label]) => [id, t(label)]), design.template, (id) => change({ template: id }, { redrawPanel: true }), t("Pilih rekaan"))),
      h("div", { class: "v3-field" }, h("label", { for: "v3-sd-occasion" }, t("Tajuk kecil")), tag, h("span", { class: "v3-hint" }, t("Cth. Walimatul Urus, Majlis Pertunangan, Aqiqah."))),
      h("div", { class: "v3-field" }, h("label", { for: "v3-sd-tagline" }, t("Mesej")), msg, count),
      h("div", { class: "v3-field" }, h("label", { for: "v3-sd-note" }, t("Pesanan tambahan (pilihan)")), note),
      h("div", { class: "v3-sd-toggles" },
        sw("showSteps", t("Tunjuk 3 langkah (Imbas, Swafoto, Hantar)")),
        sw("showHashtag", t("Tunjuk hashtag")),
        sw("showCode", t("Tunjuk kod majlis untuk yang tidak boleh mengimbas"))),
      h("hr", { class: "v3-divider" }),
      h("button", { type: "button", class: "v3-btn v3-btn-primary v3-btn-block", disabled: !qr, onclick: () => { requested("print"); window.print(); } }, icon("download"), t("Cetak / simpan PDF")),
      h("button", { type: "button", class: "v3-btn v3-btn-secondary v3-btn-block", disabled: !qr, onclick: downloadQr }, t("Muat turun PNG")),
      h("p", { class: "v3-t-meta" }, t("Uji imbas dari jarak 1 meter sebelum mencetak.")),
      h("p", { class: "v3-t-meta" }, t("Pada dialog cetak, pilih saiz kertas yang sama, skala 100% dan tiada pengepala. Untuk kedai cetak, pilih \"Save as PDF\" dan hantar fail itu.")),
      printForMe()
    ];
  };
  const drawPanel = () => panel.replaceChildren(...(v3 ? demoPanel() : ({ design: designPanel, words: wordsPanel, print: printPanel }[step])()));

  async function downloadQr() {
    try {
      const big = await printQr(url, 2000);
      const a = h("a", { href: big, download: `kod-qr-${slug}.png` });
      document.body.append(a); a.click(); a.remove(); requested("png");
    } catch (e) { console.error(e); toast(t("Tidak dapat menyediakan kod QR.")); }
  }

  pageStyle.textContent = pageRule(design.size);
  drawTabs(); drawPanel();
  const loadQr=()=>printQr(url,1600).then(data=>{if(!alive)return;qr=data;drawPreview();drawPanel();}).catch(()=>{if(alive)preview.replaceChildren(h('p',{role:'alert'},t('Tidak dapat menyediakan kod QR.')),h('button',{type:'button',class:'wk-btn',onclick:loadQr},t('Cuba lagi')));});loadQr();

  if (v3) return h("main", { class: "page standee wk-ui wk-tool-page v3-sd" },
    managementTrail({ slug, go, current: t("Pereka kod QR"), tab: new URLSearchParams(location.search).get("returnTab") || (new URLSearchParams(location.search).has("setup") ? "persediaan" : "ringkasan") }),
    pageStyle,
    h("header", { class: "v3-sd-head no-print" }, h("h1", {}, t("Standee kod QR"))),
    h("div", { class: "v3-sd-grid" }, h("div", { class: "v3-sd-stage" }, preview), panel),
    savedNote,
    h("div", { class: "setup-return no-print" }, h("a", { href: setupLinks(slug).checklist, onclick: (e) => { e.preventDefault(); go(setupLinks(slug).checklist); } }, t("Kembali ke persediaan"))));
  return h("main", { class: "page standee wk-ui wk-tool-page wk-sd-real" },
    pageStyle,
    h("header", { class: "bar no-print wk-sd-head" }, h("h1", {}, t("Reka kod QR")),
      h("p", { class: "wk-sd-lead" }, t("Pilih rupa dan saiz, tulis ayat anda, kemudian cetak atau simpan sebagai PDF untuk kedai cetak."))),
    h("div", { class: "wk-sd-grid" },
      h("div", { class: "wk-sd-stage" }, preview),
      h("div", { class: "wk-sd-side" }, tabs, panel, savedNote,
        h("div", { class: "setup-return no-print" }, h("a", { href: setupLinks(slug).checklist, onclick: (e) => { e.preventDefault(); go(setupLinks(slug).checklist); } }, t("Kembali ke persediaan"))))));
}
