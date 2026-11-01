import { h, icon, toast } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { setPageMeta } from "../lib/site.js";
import { sitePhoto } from "../lib/site-photos.js";
import { reducedMotion, inkLine, whenSeen, parallax } from "../lib/motion.js";
import { printQr } from "../lib/qr.js";
import { play } from "../lib/sound.js";
import { tvTable, fitStage } from "../lib/tv-table.js";
import { tvArrival } from "../lib/tv-arrival.js";
import { siteHeader, siteFooter } from "./marketing.js";

// The home page (v2): a letter that opens, then a scroll story. Every picture is one of the couple's real photos (hosted in R2, see
// src/lib/site-photos.js); every number and name on it is a clearly marked sample. Design: docs/ui-audit/v2/Warkah v2 Public Site v2.dc.html.

const COUPLE = { first: "Aiman", second: "Alyana" };
const TAG = "#AimanAlyana2026";

/** A responsive <img> of one of the site photos (null if the slot is missing, so the page still builds). */
const pic = (slot, props = {}) => {
  const p = sitePhoto(slot);
  return p ? h("img", { src: p.src, srcset: p.srcset, sizes: props.sizes || "(min-width: 900px) 40vw, 100vw", alt: props.alt ?? "", width: p.width, height: p.height, loading: props.eager ? "eager" : "lazy", draggable: "false", class: props.class || null }) : null;
};
const photoUrl = (slot) => sitePhoto(slot)?.src || "";

const sec = (id, cls, ...kids) => h("section", { class: `hv-sec ${cls || ""}`, id: id || null, "data-sec": id || null }, h("div", { class: "hv-wrap" }, ...kids));
const kicker = (text) => h("span", { class: "hv-k" }, h("i", {}), text);
const rise = (el) => { el.classList.add("hv-rise"); whenSeen(el, { threshold: 0.15 }); return el; };

// ---- the samples (they are labelled "Contoh" wherever they show) ----
const BASE = () => [
  { k: "photo", img: "cake", from: "Mak Long" }, { k: "wish", txt: t("Semoga berkekalan hingga ke syurga."), from: "Kak Ita" },
  { k: "photo", img: "sofa-kiss", from: "Danish" }, { k: "voice", from: "Tok Wan", dur: "0:14" },
  { k: "photo", img: "bw-steps", from: "Aina" }, { k: "video", img: "standing", from: "Hafiz", dur: "0:12" },
  { k: "photo", img: "hands-close", from: "Farid" }, { k: "wish", txt: t("Bahagia dunia akhirat."), from: "Pak Su" },
  { k: "photo", img: "sofa-wide", from: "Nurul" }
];
const kindName = (k) => ({ photo: t("gambar"), wish: t("ucapan"), voice: t("nota suara"), video: "video" }[k]);
const kindIcon = (k) => ({ photo: "photo", wish: "wish", voice: "voice", video: "video" }[k]);
const MAKE = [
  (i) => ({ k: "photo", img: ["park-standing", "pelamin-wide", "sofa-kiss"][i % 3], from: ["Haziq", "Kak Long", "Syafiq", "Mira", "Pak Ngah"][i % 5] }),
  (i) => ({ k: "wish", txt: [t("Tahniah! Semoga bahagia selalu."), t("Semoga dikurniakan zuriat yang soleh."), t("Selamat pengantin baru, Aiman & Alyana.")][i % 3], from: ["Haziq", "Kak Long", "Syafiq", "Mira", "Pak Ngah"][i % 5] }),
  (i) => ({ k: "voice", from: ["Haziq", "Kak Long", "Syafiq", "Mira", "Pak Ngah"][i % 5], dur: `0:${12 + (i % 40)}` }),
  (i) => ({ k: "video", img: "park-sitting", from: ["Haziq", "Kak Long", "Syafiq", "Mira", "Pak Ngah"][i % 5], dur: `0:1${i % 6}` })
];

/** A sample as the kind of memory object the TV wall draws. */
const asMemory = (m, i) => ({ id: `s${i}-${m.k}-${m.from}`, name: m.from, type: m.k === "wish" ? "message" : m.k === "photo" ? "photo" : m.k, message: m.txt || "", mediaUrl: m.img ? photoUrl(m.img) : "", posterUrl: m.img ? photoUrl(m.img) : "", source: "guest" });

// ================= 1. the letter hero =================
function hero(go) {
  const words = t("Setiap jemputan, satu kenangan.").split(" ");
  const h1 = h("h1", { class: "hv-h1" }, words.map((w, i) => h("span", { class: i === words.length - 1 ? "it" : "", style: `--d:${i * 90}ms` }, w + " ")));
  const ink = inkLine(220); ink.classList.add("gold");
  const how3 = h("div", { class: "hv-how3" }, [["qr", t("Imbas QR")], ["camera", t("Hantar kenangan")], ["tv", t("Muncul di TV")]].map(([i, n], k) => h("span", { style: `--d:${500 + k * 120}ms` }, icon(i), n, k < 2 ? h("i", { class: "ln" }) : null)));
  const copy = h("div", { class: "hv-copy" },
    h("span", { class: "hv-kick" }, icon("seal"), t("Dinding kenangan majlis")), h1, ink,
    h("p", { class: "hv-lead" }, t("Tetamu imbas kod QR di meja dan hantar gambar, ucapan, nota suara dan video ke dinding majlis anda. Tiada aplikasi, tiada akaun.")),
    how3,
    h("div", { class: "hv-cta" },
      h("a", { class: "hv-btn", href: "/app", onclick: (e) => { e.preventDefault(); go("/app"); } }, icon("plus"), t("Cipta majlis percuma")),
      h("a", { class: "hv-priceline", href: "/harga", onclick: (e) => { e.preventDefault(); go("/harga"); } }, h("b", {}, t("Percuma · dari RM79")), h("span", {}, t("Lihat harga"), icon("arrow")))));

  // the panel: a closed envelope with a wax seal (tap it, or drag it). The seal breaks, the card rises, and the photo grows to fill the panel.
  const panel = h("div", { class: "hv-panel", "data-hs": "0" });
  const photoBg = h("div", { class: "hv-photo-bg" }, pic("hands-stage", { sizes: "(min-width: 900px) 50vw, 100vw", eager: true }));
  const halves = ["l", "r"].map((s) => h("span", { class: `hv-half ${s}` }, h("img", { src: "/brand/seal.webp", alt: "", draggable: "false" })));
  const seal = h("button", { class: "hv-seal", type: "button", "aria-label": t("Buka warkah") }, h("i", { class: "pulse" }), ...halves);
  const cardPh = h("div", { class: "hv-cardph" }, pic("hands-stage", { sizes: "300px" }));
  const env = h("div", { class: "hv-env" }, h("div", { class: "sh" }), h("div", { class: "bk" }), h("div", { class: "cd" }, cardPh, h("div", { class: "cp" }, `${COUPLE.first} & ${COUPLE.second}`)), h("div", { class: "fr" }), h("div", { class: "fl" }, h("i", { class: "f" }), h("i", { class: "b" })), seal);
  const photo = h("div", { class: "hv-photo" }, photoBg, h("div", { class: "hv-photo-shade" }), h("div", { class: "hv-photo-cap" }, h("span", {}, `${COUPLE.first} & ${COUPLE.second}`), h("small", {}, t("Gambar: majlis Aiman & Alyana"))));
  const float1 = h("div", { class: "hv-float a paper-float" }, pic("cake", { sizes: "100px" }));
  const float2 = h("div", { class: "hv-float b paper-float b" }, h("span", {}, t("Semoga berkekalan.")));
  const hint = h("div", { class: "hv-hint" }, h("span", {}, icon("swipe"), t("Ketik atau seret meterai")), h("button", { type: "button", class: "hv-skip", onclick: () => open(true) }, icon("arrow"), t("Langkau")));
  panel.append(float1, float2, env, photo, hint);

  let timers = [];
  const clip = () => {
    const p = panel.getBoundingClientRect(); const c = cardPh.getBoundingClientRect();
    panel.style.setProperty("--clip", `${Math.max(0, c.top - p.top)}px ${Math.max(0, p.right - c.right)}px ${Math.max(0, p.bottom - c.bottom)}px ${Math.max(0, c.left - p.left)}px`);
  };
  function open(skip = false) {
    if (panel.dataset.hs !== "0") return;
    timers.forEach(clearTimeout); timers = [];
    if (skip || reducedMotion()) { clip(); panel.dataset.hs = "5"; return; }
    play("thump"); try { navigator.vibrate?.([14, 30, 24]); } catch { /* not every phone */ }
    [[0, 1], [420, 2], [950, 3], [1500, 4], [2300, 5]].forEach(([ms, s]) => timers.push(setTimeout(() => { if (s === 4) clip(); panel.dataset.hs = String(s); }, ms)));
  }
  // a tap opens it; a drag of more than 46 px does too (the seal follows the finger a little)
  let d0 = null;
  seal.addEventListener("pointerdown", (e) => { d0 = { x: e.clientX, y: e.clientY }; try { seal.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
  seal.addEventListener("pointermove", (e) => { if (!d0) return; const dx = e.clientX - d0.x; const dy = e.clientY - d0.y; if (Math.hypot(dx, dy) > 46) { d0 = null; seal.style.transform = ""; open(); } else seal.style.transform = `translate(${dx * 0.6}px,${dy * 0.6}px)`; });
  const up = () => { if (!d0) return; const moved = seal.style.transform; d0 = null; seal.style.transform = ""; if (!moved) open(); };
  seal.addEventListener("pointerup", up); seal.addEventListener("pointercancel", () => { d0 = null; seal.style.transform = ""; });
  seal.addEventListener("click", (e) => { if (e.detail === 0) open(); }); // keyboard
  const el = h("section", { class: "hv-hero", "data-sec": "hero" }, copy, panel);
  requestAnimationFrame(() => { el.classList.add("in"); ink.classList.add("in"); });
  // it opens by itself after a moment, so nobody has to find the seal
  if (!reducedMotion()) timers.push(setTimeout(() => open(), 2600)); else panel.dataset.hs = "5";
  const stopPar = parallax(panel, [[photoBg, 24]]);
  el.cleanup = () => { timers.forEach(clearTimeout); stopPar(); };
  return el;
}

// ================= ticker =================
function ticker() {
  const items = BASE().slice(0, 8).map((m, i) => h("span", { class: "hv-tk" }, icon(kindIcon(m.k)), h("b", {}, m.from), `${kindName(m.k)} · ${i === 0 ? t("baru tadi") : t("{n} min lalu", { n: i * 3 })}`));
  return h("div", { class: "hv-ticker", "aria-label": t("Contoh kenangan yang masuk") }, h("span", { class: "hv-sample" }, h("i", {}), t("Contoh")),
    h("div", { class: "hv-tk-clip" }, h("div", { class: "hv-tk-run" }, ...items, ...items.map((n) => n.cloneNode(true)))));
}

// ================= 2. how it works: a phone that follows the scroll =================
function how() {
  const STEPS = [
    ["qr", t("Imbas"), t("Tetamu halakan kamera telefon ke kad di meja. Halaman majlis terbuka serta-merta.")],
    ["camera", t("Ambil gambar"), t("Kamera penuh skrin, terus dalam pelayar. Atau tulis ucapan, rakam suara atau video.")],
    ["frame", t("Pilih bingkai"), t("Leret untuk tukar bingkai. Nama pasangan dan tarikh sudah tercetak.")],
    ["postmark", t("Hantar"), t("Dicop pos dan masuk ke peti kenangan. Pasangan lulus, dan ia muncul di TV.")]
  ];
  const screen = (n, ...kids) => h("div", { class: `hv-scr s${n}` }, ...kids);
  const frames = [["Tema", "tema"], ["Marun", "marun"], ["Polaroid", "pola"]];
  const frameChip = h("span", { class: "fc" }, "Tema");
  const frameBox = h("div", { class: "fb tema" }, h("div", { class: "fph" }, pic("park-standing", { sizes: "200px" })), h("div", { class: "fcap" }, `${COUPLE.first} & ${COUPLE.second}`));
  const phone = h("div", { class: "hv-phone", "data-step": "0" },
    h("div", { class: "hv-notch" }),
    screen(0, h("div", { class: "card" }, h("small", {}, t("Imbas · kongsi kenangan")), h("div", { class: "qrm" }, h("i", { class: "sweep" })), h("b", {}, `${COUPLE.first} & ${COUPLE.second}`)), h("div", { class: "url" }, icon("link"), "kenang.aimanhakimcy.com/demo")),
    screen(1, h("div", { class: "vf" }, pic("hands-stage", { sizes: "220px" }), h("i", { class: "flash" })), h("div", { class: "modes" }, h("span", {}, icon("camera"), t("Gambar")), h("span", {}, "Jalur")), h("div", { class: "shut" })),
    screen(2, frameBox, h("div", { class: "chips" }, frames.map(([n]) => h("span", {}, n))), h("small", {}, icon("swipe"), t("Leret untuk tukar"))),
    screen(3, h("div", { class: "post" }, h("small", {}, t("Untuk")), h("b", {}, `${COUPLE.first} & ${COUPLE.second}`), h("i", {}), h("em", {}, t("Tahniah! Semoga bahagia selalu.")), h("span", {}, `${t("Daripada")} Haziq`), h("div", { class: "pm" }, h("span", {}, t("DIHANTAR")), h("b", {}, "20 · 06"), h("span", {}, "2026"))), h("span", { class: "go" }, icon("envelope"), t("Hantar"))));
  void frameChip;
  let cycle = 0; let cycleTimer = 0;
  const setStep = (n) => {
    phone.dataset.step = String(n);
    list.querySelectorAll(".hv-step").forEach((s, i) => s.classList.toggle("on", i === n));
    fill.style.setProperty("--p", String(n / (STEPS.length - 1)));
    clearInterval(cycleTimer);
    if (n === 2 && !reducedMotion()) cycleTimer = setInterval(() => { cycle++; const [name, cls] = frames[cycle % 3]; frameBox.className = `fb ${cls}`; frameBox.parentElement.querySelectorAll(".chips span").forEach((c, i) => c.classList.toggle("on", i === cycle % 3)); void name; }, 1300);
  };
  const fill = h("i", { class: "fill" });
  const list = h("div", { class: "hv-steps" }, h("div", { class: "hv-rail" }, fill),
    ...STEPS.map(([i, hd, p], k) => h("button", { type: "button", class: `hv-step${k === 0 ? " on" : ""}`, "data-step": String(k), onclick: () => list.children[k + 1].scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "center" }) },
      h("span", { class: "sk" }, h("i", {}), `${t("Langkah")} ${k + 1}`), h("span", { class: "sh" }, icon(i), hd), h("span", { class: "sp" }, p))));
  const el = sec("how", "dark", h("div", { class: "hv-head" }, kicker(t("01 · Cara ia berfungsi")), h("h2", {}, t("Empat ketikan, kurang 30 saat."))),
    h("div", { class: "hv-howgrid" }, h("div", { class: "hv-stick" }, phone), list));
  const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setStep(Number(e.target.dataset.step)); }), { rootMargin: "-42% 0px -42% 0px" }) : null;
  requestAnimationFrame(() => list.querySelectorAll(".hv-step").forEach((s) => io?.observe(s)));
  el.cleanup = () => { io?.disconnect(); clearInterval(cycleTimer); };
  setStep(0);
  return el;
}

// ================= 3. the QR cards =================
function cards(scrollToWall) {
  const url = `${location.origin}/demo`;
  const qr = h("img", { class: "qrimg", alt: t("Kod QR"), width: 200, height: 200 });
  printQr(url, 400).then((u) => (qr.src = u)).catch(() => {});
  const TABS = [["qr", t("Kad meja")], ["frame", t("Standi")], ["print", t("Cetakan A6")]];
  let cur = 0; let scanning = false;
  const sweep = h("i", { class: "sweep" });
  const stage = h("div", { class: "hv-cardstage" });
  const draw = () => {
    stage.className = `hv-cardstage c${cur}`;
    const qbox = h("div", { class: "qbox" }, qr, scanning ? sweep : null);
    stage.replaceChildren(
      cur === 0 ? h("div", { class: "hv-card tc" }, h("small", {}, icon("camera"), t("Imbas · kongsi kenangan")), qbox, h("b", {}, `${COUPLE.first} & ${COUPLE.second}`), h("span", {}, "20 · 06 · 2026"))
      : cur === 1 ? h("div", { class: "hv-card sd" }, h("i", { class: "foot" }), h("div", { class: "face" }, h("b", {}, `${COUPLE.first} ${"&"} ${COUPLE.second}`), qbox, h("small", {}, t("Imbas · kongsi kenangan"))))
      : h("div", { class: "hv-card a6" }, h("i", { class: "tape" }), h("div", { class: "face" }, h("b", {}, `${COUPLE.first} & ${COUPLE.second}`), qbox, h("small", {}, t("Cetakan A6")))));
  };
  const tabs = h("div", { class: "hv-tabs", role: "group" });
  const drawTabs = () => tabs.replaceChildren(...TABS.map(([i, n], k) => h("button", { type: "button", class: k === cur ? "on" : "", "aria-pressed": String(k === cur), onclick: () => flip(k) }, icon(i), n)));
  const flip = (k) => {
    if (k === cur) return;
    if (reducedMotion()) { cur = k; draw(); drawTabs(); return; }
    stage.classList.add("flip");
    setTimeout(() => { cur = k; draw(); drawTabs(); stage.classList.remove("flip"); }, 170);
  };
  const scanBtn = h("button", { type: "button", class: "hv-btn light", onclick: () => {
    if (scanning) return;
    scanning = true; draw();
    setTimeout(() => { scanning = false; draw(); toast(t("Dinding contoh dibuka"), "qr"); scrollToWall(); }, reducedMotion() ? 200 : 1400);
  } }, icon("qr"), t("Cuba imbas"));
  draw(); drawTabs();
  return sec("qr", "", h("div", { class: "hv-twocol" }, h("div", { class: "hv-stagebox" }, stage),
    h("div", { class: "hv-text" }, kicker(t("02 · Di majlis")), h("h2", {}, t("Satu kad di setiap meja.")), h("p", {}, t("Cetak kad meja, standi dan cetakan A6 dari PDF yang kami sediakan. Ketik kad untuk lihat setiap satu.")), tabs,
      h("div", { class: "hv-row" }, scanBtn, h("span", { class: "hv-pdf" }, icon("print"), t("PDF sedia cetak"))))));
}

// ================= 4. the washing line =================
function wallSection() {
  const mems = BASE();
  const track = h("div", { class: "hv-track" });
  const rope = (() => { const NS = "http://www.w3.org/2000/svg"; const s = document.createElementNS(NS, "svg"); s.setAttribute("class", "hv-rope"); s.setAttribute("aria-hidden", "true"); const p = document.createElementNS(NS, "path"); s.append(p); return s; })();
  const line = h("div", { class: "hv-line" }, rope, track);
  const count = h("span", { class: "hv-count" });
  const lightbox = h("div", { class: "hv-lb", hidden: true });
  const bars = ["30%", "70%", "45%", "95%", "60%", "85%", "40%", "75%", "35%"];
  const face = (m, big) => m.k === "wish" ? h("div", { class: "wp wish" }, m.txt)
    : m.k === "voice" ? h("div", { class: "wp voice" }, icon("voice"), h("div", { class: "bars" }, bars.map((b) => h("i", { style: `height:${b}` }))), h("span", {}, m.dur))
    : h("div", { class: `wp ph${m.k === "video" ? " vid" : ""}` }, pic(m.img, { sizes: big ? "320px" : "150px" }), m.k === "video" ? h("span", { class: "dur" }, icon("video"), m.dur) : null);
  const W = () => (innerWidth >= 900 ? 150 : 112); const SP = () => (innerWidth >= 900 ? 210 : 150);
  let lx = 40; let vel = 0; let raf = 0; let drag = null; let blocked = false; let lb = -1;
  const bounds = () => [Math.min(40, line.clientWidth - 40 - mems.length * SP()), 40];
  const paint = () => {
    const cw = line.clientWidth || 360; const sag = innerWidth >= 900 ? 70 : 44; const tilt = Math.max(-14, Math.min(14, -vel * 0.9));
    rope.setAttribute("viewBox", `0 0 ${cw} 200`); rope.querySelector("path").setAttribute("d", `M-10 36 Q${cw / 2} ${36 + sag * 2} ${cw + 10} 36`);
    [...track.children].forEach((n, i) => { const x = lx + i * SP(); const xc = (x + W() / 2) / cw; const y = 30 + sag * (1 - (2 * xc - 1) ** 2); n.style.transform = `translate(${x}px, ${y + 6}px)`; n.style.width = `${W()}px`; n.firstChild.style.rotate = `${tilt}deg`; });
  };
  const build = () => { track.replaceChildren(...mems.map((m, i) => h("button", { type: "button", class: `hv-wprint ${m.k}`, "aria-label": `${m.from}, ${kindName(m.k)}`, style: `--sd:${(-(i % 5) * 0.7).toFixed(1)}s`, onclick: () => open(i) }, h("div", { class: "in" }, h("i", { class: "peg" }), face(m), h("span", { class: "nm" }, m.from))))); count.textContent = t("{n} kenangan · contoh", { n: mems.length }); paint(); };
  const open = (i) => { if (blocked) return; lb = i; lightbox.hidden = false; showLb(); requestAnimationFrame(() => lightbox.classList.add("on")); };
  const close = () => { lightbox.classList.remove("on"); setTimeout(() => { lightbox.hidden = true; }, 300); lb = -1; };
  const showLb = () => { const m = mems[lb]; lightbox.replaceChildren(h("div", { class: "dim", onclick: close }), h("div", { class: `bigp ${m.k}` }, face(m, true), h("div", { class: "who" }, h("span", {}, icon(kindIcon(m.k)), m.from), h("small", {}, `${lb + 1} / ${mems.length}`))),
    h("div", { class: "bar" }, h("button", { type: "button", "aria-label": t("Sebelum"), onclick: () => step(-1) }, icon("back")), h("button", { type: "button", class: "put", onclick: close }, icon("close"), t("Tutup")), h("button", { type: "button", "aria-label": t("Seterusnya"), onclick: () => step(1) }, icon("forward")))); };
  const step = (d) => { lb = (lb + d + mems.length) % mems.length; showLb(); lightbox.classList.add("on"); };
  // dragging the line: it follows the finger, keeps going after a flick, and springs back at the ends
  const inertia = () => {
    const [mn, mx] = bounds(); lx += vel; vel *= 0.94;
    if (lx > mx) { vel *= 0.6; lx += (mx - lx) * 0.18; } if (lx < mn) { vel *= 0.6; lx += (mn - lx) * 0.18; }
    paint();
    if (Math.abs(vel) < 0.15 && lx <= mx + 0.5 && lx >= mn - 0.5) { vel = 0; paint(); return; }
    raf = requestAnimationFrame(inertia);
  };
  line.addEventListener("pointerdown", (e) => { cancelAnimationFrame(raf); drag = { x: e.clientX, lx, last: e.clientX, lt: performance.now(), moved: false, id: e.pointerId }; });
  line.addEventListener("pointermove", (e) => {
    if (!drag) return; const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; try { line.setPointerCapture(drag.id); } catch { /* ignore */ } }
    if (!drag.moved) return;
    const now = performance.now(); vel = ((e.clientX - drag.last) / Math.max(1, now - drag.lt)) * 16; drag.last = e.clientX; drag.lt = now;
    const [mn, mx] = bounds(); let v = drag.lx + dx; if (v > mx) v = mx + (v - mx) * 0.35; if (v < mn) v = mn + (v - mn) * 0.35; lx = v; paint();
  });
  const end = () => { const d = drag; drag = null; if (!d?.moved) return; blocked = true; setTimeout(() => (blocked = false), 60); if (reducedMotion()) { const [mn, mx] = bounds(); lx = Math.max(mn, Math.min(mx, lx)); vel = 0; paint(); } else raf = requestAnimationFrame(inertia); };
  line.addEventListener("pointerup", end); line.addEventListener("pointercancel", end);
  lightbox.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
  addEventListener("resize", paint);
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(paint) : null; // it is laid out after it is built: draw the line again at its real width
  ro?.observe(line);
  build();
  const el = sec("wall", "", h("div", { class: "hv-headrow" }, h("div", { class: "hv-head" }, kicker(t("03 · Dinding contoh")), h("h2", {}, t("Kenangan digantung, bukan bertimbun."))),
    h("div", { class: "hv-meta" }, h("span", { class: "hv-sample" }, h("i", {}), count), h("span", { class: "hv-hint2" }, icon("swipe"), t("Seret tali · ketik untuk lihat")))), line, lightbox);
  el.cleanup = () => { cancelAnimationFrame(raf); removeEventListener("resize", paint); ro?.disconnect(); };
  el.add = (m) => { mems.unshift(m); build(); };
  return el;
}

// ================= 5. the TV =================
function tvSection(wall) {
  const host = h("div", { class: "hv-tv" });
  const table = tvTable();
  host.append(table.el, h("div", { class: "hv-tv-names" }, `${COUPLE.first} `, h("i", {}, "&"), ` ${COUPLE.second}`), h("div", { class: "hv-tv-scan" }, h("span", {}, t("Imbas untuk hantar")), h("i", { class: "q" })));
  const base = BASE().map(asMemory);
  let kind = 0; let busy = false; let n = 0;
  const btn = h("button", { type: "button", class: "hv-btn light" }, icon("envelope"), t("Hantar kenangan baharu"));
  const types = h("div", { class: "hv-types" });
  const KINDS = [["photo", t("Gambar")], ["wish", t("Ucapan")], ["voice", t("Nota suara")], ["video", "Video"]];
  const drawTypes = () => types.replaceChildren(...KINDS.map(([i, nm], k) => h("button", { type: "button", class: k === kind ? "on" : "", "aria-pressed": String(k === kind), onclick: () => { if (!busy) { kind = k; drawTypes(); } } }, icon(kindIcon(i)), nm)));
  const send = () => {
    if (busy) return;
    busy = true; btn.disabled = true; btn.lastChild.textContent = t("Sedang tiba…");
    const m = MAKE[kind](n++); const mem = asMemory(m, 100 + n);
    const slot = table.reserve(); table.el.classList.add("dim");
    const a = tvArrival({ m: mem, event: { couple: COUPLE, hashtag: TAG }, target: slot, onSettle: () => { table.reveal(slot.index, mem); table.el.classList.remove("dim"); } });
    host.append(a.el);
    a.run().then(() => { busy = false; btn.disabled = false; btn.lastChild.textContent = t("Hantar kenangan baharu"); wall.add(m); toast(t("Ditambah ke dinding contoh")); });
  };
  btn.addEventListener("click", send);
  drawTypes();
  const el = sec("tv", "dark night", h("div", { class: "hv-twocol rev" },
    h("div", { class: "hv-text" }, kicker(t("04 · Di TV dewan")), h("h2", {}, t("Setiap satu tiba dalam sampul.")), h("p", {}, t("Selepas pasangan lulus, kenangan muncul di TV dalam 5 saat. Pilih jenis dan hantar satu.")), types, h("div", { class: "hv-row" }, btn)),
    h("div", { class: "hv-tvbox" }, host)));
  const fit = () => fitStage(table.stage, host);
  addEventListener("resize", fit);
  // the table is filled when the section comes near, so its pictures are not fetched for a visitor who never scrolls this far
  const io = typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { table.fill(base.slice(0, 10), { drop: true }); fit(); io.disconnect(); } }, { rootMargin: "300px" }) : null;
  if (io) io.observe(host); else { table.fill(base); requestAnimationFrame(fit); }
  requestAnimationFrame(fit);
  el.cleanup = () => { removeEventListener("resize", fit); io?.disconnect(); };
  return el;
}

// ================= 6. the couple's four steps, 7. try it, and the close =================
function setup() {
  const STEPS = [
    ["edit", t("Cipta majlis"), t("Enam soalan pendek: nama, tarikh, jenis majlis, gambar kulit warkah dan warna.")],
    ["print", t("Cetak kad QR"), t("Muat turun kad meja dan standi dalam PDF, sedia untuk dicetak.")],
    ["swipe", t("Semak pada malam majlis"), t("Leret untuk lulus. Kenangan tiba di TV dalam 5 saat.")],
    ["download", t("Simpan selepasnya"), t("Muat turun kenangan sebelum dinding ditutup.")]
  ];
  const ink = inkLine(1000); ink.classList.add("gold", "wide"); ink.setAttribute("preserveAspectRatio", "none");
  const el = sec("setup", "tint", h("div", { class: "hv-head" }, kicker(t("05 · Untuk pasangan")), h("h2", {}, t("Siap dalam empat langkah."))),
    h("div", { class: "hv-set" }, ink, ...STEPS.map(([i, hd, p], k) => rise(h("div", { class: "hv-setstep", style: `--i:${k}` }, h("div", { class: "top" }, h("span", { class: "ic" }, icon(i)), h("span", { class: "no" }, String(k + 1))), h("b", {}, hd), h("p", {}, p))))));
  whenSeen(ink, { threshold: 0.3 });
  return el;
}

function tryIt(go) {
  const bg = h("div", { class: "hv-try-bg" }, pic("pelamin-wide", { sizes: "100vw" }));
  const el = h("section", { class: "hv-sec hv-try", id: "cuba", "data-sec": "try" }, bg, h("div", { class: "hv-shade" }),
    h("div", { class: "hv-wrap" }, kicker(t("06 · Cuba sendiri")), h("h2", {}, t("Jadi tetamu selama 30 saat.")),
      h("p", {}, t("Buka warkah, ambil gambar, pilih bingkai dan hantar, dengan gambar majlis Aiman & Alyana. Tiada pendaftaran.")),
      h("div", { class: "hv-row" },
        h("a", { class: "hv-btn light", href: "/demo?welcome", onclick: (e) => { e.preventDefault(); go("/demo?welcome"); } }, icon("envelope"), t("Cuba sendiri")),
        h("a", { class: "hv-btn", href: "/app", onclick: (e) => { e.preventDefault(); go("/app"); } }, icon("plus"), t("Cipta majlis percuma")))));
  const stop = parallax(el, [[bg, 14]]);
  el.cleanup = stop;
  return el;
}

export function home(ctx) {
  const { go } = ctx;
  setPageMeta("Warkah Kenang: dinding kenangan majlis anda", t("Tetamu hantar gambar, video, ucapan dan nota suara melalui kod QR. Tanpa aplikasi. Mula percuma."));
  const wallEl = wallSection();
  const parts = [hero(go), ticker(), how(), cards(() => document.getElementById("wall")?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth" })), wallEl, tvSection(wallEl), setup(), tryIt(go)];
  const page = h("div", { class: "site-page hv" }, siteHeader(ctx, "home"), ...parts, siteFooter(ctx));
  page.cleanup = () => parts.forEach((p) => p?.cleanup?.());
  // the home page's own sections fade up as they come into view (not with reduced motion)
  page.querySelectorAll(".hv-head, .hv-text, .hv-stagebox, .hv-tvbox, .hv-line").forEach((n) => rise(n));
  return page;
}
