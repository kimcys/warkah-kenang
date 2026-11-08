import { PAID_PLANS } from "../lib/pricing.js";
import { h, icon, toast } from "../lib/dom.js";
import { iconUrl } from "../lib/icons.js";
import { t } from "../lib/i18n.js";
import { setPageMeta } from "../lib/site.js";
import { sitePhoto } from "../lib/site-photos.js";
import { reducedMotion, inkLine, whenSeen, parallax } from "../lib/motion.js";
import { qrDataUrl } from "../lib/qr.js";
import { play } from "../lib/sound.js";
import { openMemoryViewer } from "../lib/memory-viewer.js";
import { siteHeader, siteFooter, pricingSummary } from "./marketing.js";

// The home page (v2), built from the design file docs/ui-audit/v2/Warkah v2 Public Site v2.dc.html: the markup, the sizes and the timings below
// are that file's. Every picture is one of the couple's real photos (R2, see src/lib/site-photos.js); every name and number on it is a sample.

const COUPLE = "Aiman & Alyana";
const photo = (slot) => sitePhoto(slot)?.src || "";
const bgOf = (slot, pos = "center") => `url(${photo(slot)}) ${pos}/cover`;
const wideNow = () => innerWidth >= 900;
const rm = () => reducedMotion();

const SECTIONS = () => [["hero", t("Utama")], ["how", t("Cara")], ["qr", "QR"], ["wall", t("Dinding")], ["tv", "TV"], ["setup", t("Pasangan")], ["try", t("Cuba")]];

// ---- the samples ----
const BASE = () => [
  { k: "photo", img: "cake", from: "Mak Long", txt: t("Manisnya hari ini. Semoga bahagia selalu, Aiman & Alyana!") }, { k: "wish", txt: t("Semoga berkekalan hingga ke syurga."), from: "Kak Ita" },
  { k: "photo", img: "sofa-kiss", from: "Danish", txt: t("Senyuman paling bahagia hari ini.") }, { k: "voice", from: "Tok Wan", dur: "0:14" },
  { k: "photo", img: "bw-steps", from: "Aina", txt: t("Langkah pertama menuju kenangan seumur hidup.") }, { k: "video", img: "standing", from: "Hafiz", dur: "0:12" },
  { k: "photo", img: "hands-close", from: "Farid" }, { k: "wish", txt: t("Bahagia dunia akhirat."), from: "Pak Su" },
  { k: "photo", img: "sofa-wide", from: "Nurul" }
];
const NAMES5 = ["Haziq", "Kak Long", "Syafiq", "Mira", "Pak Ngah"];
const kindName = (k) => ({ photo: t("gambar"), wish: t("ucapan"), voice: t("nota suara"), video: "video" }[k]);
const kindIcon = (k) => ({ photo: "photo", wish: "wish", voice: "voice", video: "video" }[k]);
const MAKE = (k, i) => {
  const from = NAMES5[i % 5];
  if (k === "photo") return { k, img: ["park-standing", "pelamin-wide", "sofa-kiss"][i % 3], from };
  if (k === "wish") return { k, txt: [t("Tahniah! Semoga bahagia selalu."), t("Semoga dikurniakan zuriat yang soleh."), t("Selamat pengantin baru, Aiman & Alyana.")][i % 3], from };
  if (k === "voice") return { k, from, dur: `0:${12 + (i % 40)}` };
  return { k: "video", img: "park-sitting", from, dur: `0:1${i % 6}` };
};

// ---- small builders ----
const kicker = (text, color = "#5C4A3E") => h("span", { style: `display:flex;align-items:center;gap:8px;font:500 12px Jost;letter-spacing:.22em;text-transform:uppercase;color:${color}` }, h("span", { style: "width:28px;height:1px;background:#B98A3E" }), text);
const h2 = (text, extra = "") => h("span", { class: "dh2", style: extra }, text);
const bars = ["30%", "70%", "45%", "95%", "60%", "85%", "40%", "75%", "35%"];

function home(ctx) {
  const { go } = ctx;
  setPageMeta("Warkah Kenang: dinding kenangan majlis anda", t("Tetamu hantar gambar, video, ucapan dan nota suara melalui kod QR. Tanpa aplikasi. Mula percuma."));
  const cleanups = [];
  const state = { step: 0, sec: "hero", frm: 0, card: 0, mems: BASE(), lb: -1 };
  let qrUrl = "";
  qrDataUrl(`${location.origin}/demo`, { size: 480 }).then((u) => { qrUrl = u; page.querySelectorAll("[data-qr]").forEach((n) => n.style.setProperty("--qr", `url("${u}")`)); }).catch(() => {});
  const qrBox = (size, extra = "", pct = "100%") => h("div", { "data-qr": "1", style: `position:relative;width:${size}px;height:${size}px;background:#FBF7F0 var(--qr) center/${pct} no-repeat;${extra}` });

  // ================= the letter hero =================
  function hero() {
    const words = t("Setiap jemputan, satu kenangan.").split(" ");
    const h1 = h("h1", { class: "hv-h1" }, words.map((w, i) => h("span", { class: i === words.length - 1 ? "it" : "", style: `--d:${i * 90}ms` }, w + " ")));
    const ink = inkLine(220); ink.classList.add("gold");
    const how3 = h("div", { class: "hv-how3" }, [["qr", t("Imbas QR")], ["camera", t("Hantar kenangan")], ["tv", t("Lihat bersama")]].map(([i, n], k) => h("span", { style: `--d:${500 + k * 120}ms` }, icon(i), n, k < 2 ? h("i", { class: "ln" }) : null)));
    const copy = h("div", { class: "hv-copy" },
      h("span", { class: "hv-kick" }, icon("seal"), t("Dinding kenangan majlis")), h1, ink,
      h("p", { class: "hv-lead" }, t("Tetamu imbas kod QR di meja dan hantar gambar, ucapan, nota suara dan video ke dinding majlis anda. Tiada aplikasi, tiada akaun.")),
      how3,
      h("div", { class: "hv-cta" },
        h("a", { class: "hv-btn", href: "/app", onclick: (e) => { e.preventDefault(); go("/app"); } }, icon("plus"), t("Cipta majlis percuma")),
        h("a", { class: "hv-demo", href: "/demo?welcome", onclick: (e) => { e.preventDefault(); go("/demo?welcome"); } }, icon("images"), t("Cuba demo")),
        h("a", { class: "hv-priceline", href: "/harga", onclick: (e) => { e.preventDefault(); go("/harga"); } }, h("b", {}, t("Majlis percuma · berbayar dari RM{price}", { price: PAID_PLANS[0].priceRM })), h("span", {}, t("Lihat harga"), icon("arrow")))));
    // the panel: a closed envelope with the wax seal (tap it, or drag it). It breaks, the card rises, and the photo grows to fill the panel.
    const panel = h("div", { class: "hv-panel", "data-hs": "0" });
    const photoBg = h("div", { class: "hv-photo-bg" }, h("img", { src: photo("hands-stage"), alt: "", draggable: "false" }));
    const halves = ["l", "r"].map((s) => h("span", { class: `hv-half ${s}` }, h("img", { src: "/brand/seal-w.webp", alt: "", draggable: "false" })));
    const seal = h("button", { class: "hv-seal", type: "button", "aria-label": t("Buka warkah") }, h("i", { class: "pulse" }), ...halves);
    const cardPh = h("div", { class: "hv-cardph" }, h("img", { src: photo("hands-stage"), alt: "" }));
    const env = h("div", { class: "hv-env" }, h("div", { class: "sh" }), h("div", { class: "bk" }), h("div", { class: "cd" }, cardPh, h("div", { class: "cp" }, COUPLE)), h("div", { class: "fr" }), h("div", { class: "fl" }, h("i", { class: "f" }), h("i", { class: "b" })), seal);
    const shot = h("div", { class: "hv-photo" }, photoBg, h("div", { class: "hv-photo-shade" }), h("div", { class: "hv-photo-cap" }, h("span", {}, COUPLE), h("small", {}, t("Gambar: majlis Aiman & Alyana"))));
    const float2 = h("div", { class: "hv-float b paper-float b" }, h("span", {}, t("Semoga berkekalan.")));
    const hint = h("div", { class: "hv-hint" }, h("span", {}, icon("swipe"), t("Ketik atau seret meterai")), h("button", { type: "button", class: "hv-skip", onclick: () => open(true) }, t("Langkau")));
    panel.append(float2, env, shot, hint);
    let timers = [];
    const clip = () => { const p = panel.getBoundingClientRect(); const c = cardPh.getBoundingClientRect(); panel.style.setProperty("--clip", `${Math.max(0, c.top - p.top)}px ${Math.max(0, p.right - c.right)}px ${Math.max(0, p.bottom - c.bottom)}px ${Math.max(0, c.left - p.left)}px`); };
    function open(skip = false) {
      if (panel.dataset.hs !== "0") return;
      timers.forEach(clearTimeout); timers = [];
      if (skip || rm()) { clip(); panel.dataset.hs = "5"; return; }
      play("thump"); try { navigator.vibrate?.([14, 30, 24]); } catch { /* not every phone */ }
      [[0, 1], [420, 2], [950, 3], [1500, 4], [2300, 5]].forEach(([ms, s]) => timers.push(setTimeout(() => { if (s === 4) clip(); panel.dataset.hs = String(s); }, ms)));
    }
    let d0 = null;
    seal.addEventListener("pointerdown", (e) => { d0 = { x: e.clientX, y: e.clientY }; try { seal.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
    seal.addEventListener("pointermove", (e) => { if (!d0) return; const dx = e.clientX - d0.x; const dy = e.clientY - d0.y; if (Math.hypot(dx, dy) > 46) { d0 = null; seal.style.transform = ""; open(); } else seal.style.transform = `translate(${dx * 0.6}px,${dy * 0.6}px)`; });
    seal.addEventListener("pointerup", () => { if (!d0) return; const moved = seal.style.transform; d0 = null; seal.style.transform = ""; if (!moved) open(); });
    seal.addEventListener("pointercancel", () => { d0 = null; seal.style.transform = ""; });
    seal.addEventListener("click", (e) => { if (e.detail === 0) open(); });
    const el = h("section", { class: "hv-hero", "data-sec": "hero", id: "hero" }, copy, panel);
    requestAnimationFrame(() => { el.classList.add("in"); ink.classList.add("in"); });
    if (!rm()) timers.push(setTimeout(() => open(), 2600)); else panel.dataset.hs = "5";
    const stopPar = parallax(panel, [[photoBg, 24]]);
    cleanups.push(() => { timers.forEach(clearTimeout); stopPar(); });
    return el;
  }

  // ================= the dark strip of sample activity =================
  function ticker() {
    const items = state.mems.slice(0, 8).map((m, i) => h("span", { class: "dtk" }, icon(kindIcon(m.k)), h("b", {}, m.from), `${kindName(m.k)} · ${i === 0 ? t("baru tadi") : t("{n} min lalu", { n: i * 3 })}`));
    return h("div", { class: "dticker", "aria-label": t("Contoh kenangan yang masuk") }, h("span", { class: "dsample" }, h("i", {}), t("Contoh")),
      h("div", { class: "dtk-clip" }, h("div", { class: "dtk-run" }, ...items, ...items.map((n) => n.cloneNode(true)))));
  }

  // ================= 01 how it works: the phone follows the scroll =================
  const FR = [["Tema", "#FBF7F0", "#6B2119", "1px solid #B98A3E"], ["Marun", "#6B2119", "#F5EDE0", "1px solid #B98A3E"], ["Polaroid", "#FFFFFF", "#2B1B18", "none"]];
  function how() {
    const st4 = [
      ["qr", t("Imbas"), t("Tetamu halakan kamera telefon ke kad di meja. Halaman majlis terbuka serta-merta.")],
      ["camera", t("Ambil gambar"), t("Kamera penuh skrin, terus dalam pelayar. Atau tulis ucapan, rakam suara atau video.")],
      ["frame", t("Pilih bingkai"), t("Leret untuk tukar bingkai. Nama pasangan dan tarikh sudah tercetak.")],
      ["postmark", t("Hantar"), t("Dicop pos dan masuk ke peti kenangan. Pasangan lulus, dan ia muncul di TV.")]
    ];
    const mk = (a, sty, ...k) => h(a, { style: sty }, ...k);
    const frChip = FR.map(([n]) => h("span", { style: "height:30px;padding:0 12px;border-radius:15px;display:flex;align-items:center;font-size:11.5px;transition:background 300ms" }, n));
    const frBox = h("div", { style: "width:200px;padding:10px 10px 0;transition:background 400ms;box-shadow:0 20px 30px -16px rgba(0,0,0,.8);transform:rotate(-2deg)" },
      h("div", { class: "fr-ph", style: `aspect-ratio:4/5;background:${bgOf("park-standing", "center 35%")}` }), h("div", { class: "fr-cap", style: "padding:9px 0 11px;text-align:center;font:italic 500 17px 'Cormorant Garamond',serif;transition:color 400ms" }, COUPLE));
    const paintFrame = () => {
      const f = FR[state.frm % 3];
      frBox.style.background = f[1]; frBox.querySelector(".fr-ph").style.outline = f[3]; frBox.querySelector(".fr-ph").style.outlineOffset = "-6px"; frBox.querySelector(".fr-cap").style.color = f[2];
      frChip.forEach((c, i) => { const on = i === state.frm % 3; c.style.background = on ? "#F5EDE0" : "rgba(245,237,224,.16)"; c.style.color = on ? "#2B1B18" : "#F5EDE0"; });
    };
    const scr = (n, sty, ...k) => h("div", { class: `dscr s${n}`, style: `position:absolute;inset:0;transition:opacity 450ms;${sty}` }, ...k);
    const s0 = scr(0, "", h("div", { style: `position:absolute;inset:-10px;background:${bgOf("pelamin-wide")};filter:blur(3px) brightness(.55)` }),
      h("div", { style: "position:absolute;left:50%;top:120px;width:170px;margin-left:-85px;background:#FBF7F0;padding:14px 14px 12px;display:flex;flex-direction:column;align-items:center;gap:8px;transform:rotate(-3deg);box-shadow:0 20px 30px -16px rgba(0,0,0,.8)" },
        mk("span", "font:500 8px Jost;letter-spacing:.2em;text-transform:uppercase;color:#5C4A3E", t("Imbas · kongsi kenangan")), qrBox(120, "", "100%"), mk("span", "font:italic 500 15px 'Cormorant Garamond',serif;color:#6B2119", COUPLE)),
      mk("div", "position:absolute;left:46px;right:46px;top:96px;height:240px;border:2px solid #F5EDE0;clip-path:polygon(0 0,22% 0,22% 3px,3px 3px,3px 18%,0 18%,0 82%,3px 82%,3px calc(100% - 3px),22% calc(100% - 3px),22% 100%,78% 100%,78% calc(100% - 3px),calc(100% - 3px) calc(100% - 3px),calc(100% - 3px) 82%,100% 82%,100% 18%,calc(100% - 3px) 18%,calc(100% - 3px) 3px,78% 3px,78% 0,100% 0,100% 100%,0 100%)"),
      mk("div", "position:absolute;left:52px;right:52px;height:2px;background:#F5EDE0;box-shadow:0 0 12px rgba(245,237,224,.9);animation:wkSweep 2.4s ease-in-out infinite"),
      mk("div", "position:absolute;left:18px;right:18px;bottom:40px;height:48px;border-radius:24px;background:#F5EDE0;color:#2B1B18;display:flex;align-items:center;gap:8px;padding:0 16px;font-size:13px", icon("link"), "kenang.aimanhakimcy.com/demo"));
    const s1 = scr(1, "", mk("div", `position:absolute;inset:0 0 120px;background:${bgOf("park-standing", "center 35%")}`), mk("div", "position:absolute;inset:0 0 120px;background:#FFFFFF;animation:wkFlash 2.6s linear infinite"),
      mk("div", "position:absolute;left:12px;right:12px;top:14px;display:flex;justify-content:space-between", mk("span", "height:30px;padding:0 10px;border-radius:15px;background:rgba(22,15,13,.6);color:#F5EDE0;display:flex;align-items:center;gap:5px;font-size:11px", icon("camera"), t("Gambar")), mk("span", "height:30px;padding:0 10px;border-radius:15px;background:rgba(22,15,13,.6);color:#F5EDE0;display:flex;align-items:center;font-size:11px", `${t("Baki")} 7`)),
      mk("div", "position:absolute;left:0;right:0;bottom:0;height:120px;display:flex;align-items:center;justify-content:space-around;padding:0 24px", mk("span", `width:40px;height:40px;border-radius:9px;background:${bgOf("cake")}`), mk("span", "width:66px;height:66px;border-radius:50%;border:3px solid #F5EDE0;display:flex;align-items:center;justify-content:center", mk("span", "width:52px;height:52px;border-radius:50%;background:#F5EDE0")), mk("span", "width:40px;height:40px;display:flex;align-items:center;justify-content:center;color:#F5EDE0", icon("undo"))));
    const s2 = scr(2, "display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px", frBox, mk("div", "display:flex;gap:6px", ...frChip), mk("span", "display:flex;align-items:center;gap:6px;font-size:11.5px;color:#E6D9C5", icon("swipe"), t("Leret untuk tukar")));
    const s3 = scr(3, "background:#F5EDE0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;padding:0 20px",
      mk("div", "position:relative;width:220px;height:280px;background:#FBF7F0;box-shadow:0 18px 30px -18px rgba(43,27,24,.6);padding:20px 18px;display:flex;flex-direction:column;gap:10px;transform:rotate(1.5deg)",
        mk("span", "font:500 9px Jost;letter-spacing:.24em;text-transform:uppercase;color:#5C4A3E", t("Untuk")), mk("span", "font:500 24px/1 'Cormorant Garamond',serif;color:#2B1B18", COUPLE), mk("span", "height:1px;background:rgba(185,138,62,.7)"),
        mk("span", "font:italic 500 17px/1.35 'Cormorant Garamond',serif;color:#2B1B18", t("Tahniah! Semoga bahagia selalu.")), mk("span", "margin-top:auto;font-size:12px;color:#3E2E28", `${t("Daripada")} Haziq`),
        mk("div", "position:absolute;right:12px;bottom:36px;width:88px;height:88px;border-radius:50%;border:2.5px solid #6B2119;outline:1px solid #6B2119;outline-offset:-8px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#6B2119;animation:wkStamp 2.8s cubic-bezier(.5,1.6,.5,1) infinite", mk("span", "font:500 9px Jost;letter-spacing:.14em", t("DIHANTAR")), mk("span", "font:600 20px/1.1 'Cormorant Garamond',serif", "20 · 06"), mk("span", "font:500 9px Jost;letter-spacing:.14em", "2026"))),
      mk("span", "width:100%;height:50px;border-radius:12px;background:#6B2119;color:#F5EDE0;display:flex;align-items:center;justify-content:center;gap:8px;font:500 15px Jost", icon("envelope"), t("Hantar")));
    const screens = [s0, s1, s2, s3];
    const phone = h("div", { class: "dphone", style: "position:relative;width:280px;height:580px;border-radius:36px;background:#2B1B18;padding:9px;box-shadow:0 40px 60px -30px rgba(0,0,0,.6);transform-origin:50% 0" },
      h("div", { style: "position:relative;width:100%;height:100%;border-radius:28px;overflow:hidden;background:#160F0D" }, ...screens));
    const stick = h("div", { class: "dstick" }, phone);
    const rail = h("div", { class: "drail" }); const fill = h("div", { class: "drailfill" });
    const stepEls = st4.map(([i, hd, p], k) => h("div", { class: "dstep", "data-step": String(k), onclick: () => window.scrollTo({ top: stepEls[k].getBoundingClientRect().top + scrollY - innerHeight * 0.3, behavior: rm() ? "auto" : "smooth" }) },
      h("span", { class: "dsk" }, h("i", { class: "dot" }), `${t("Langkah")} ${k + 1}`), h("span", { class: "dsh" }, icon(i), hd), h("span", { class: "dsp" }, p)));
    const steps = h("div", { class: "dsteps" }, rail, fill, ...stepEls);
    const el = h("div", { class: "dsec dhow", "data-sec": "how", id: "how" },
      h("div", { class: "dwrap dhead" }, kicker(t("01 · Cara ia berfungsi"), "#E6D9C5"), h2(t("Empat ketikan, kurang 30 saat."))),
      h("div", { class: "dwrap dhowgrid" }, stick, steps));
    const layout = () => {
      const w = wideNow(); const vh = innerHeight; const min = w ? Math.round(vh * 0.62) : 300;
      el.style.setProperty("--stepmin", `${min}px`); el.style.setProperty("--railtop", `${Math.round(min / 2)}px`);
      stick.style.top = w ? `${Math.max(80, (vh - 580) / 2 + 20)}px` : "56px";
      const s = w ? Math.min(1, (vh - 120) / 580) : 0.5; phone.style.transform = `scale(${s})`; phone.style.marginBottom = w ? "0" : "-290px";
      stick.style.background = w ? "transparent" : "#6B2119"; stick.style.padding = w ? "0" : "10px 0 6px";
    };
    el.update = (prog) => {
      screens.forEach((s2, i) => { s2.style.opacity = i === state.step ? "1" : "0"; });
      stepEls.forEach((s2, i) => { const on = i === state.step; s2.querySelector(".dsk").style.color = on ? "#F5EDE0" : "#E6D9C5"; s2.querySelector(".dsp").style.color = on ? "#F5EDE0" : "#E6D9C5"; s2.querySelector(".dot").style.background = state.step >= i ? "#F5EDE0" : "#6B2119"; s2.querySelector(".dsh").style.transform = on && !rm() ? "translateX(6px)" : "none"; });
      fill.style.height = `${Math.round((parseFloat(el.style.getPropertyValue("--stepmin")) || 500) * 3 * prog)}px`;
    };
    el.stepEls = stepEls; el.layout = layout;
    const timer = setInterval(() => { if (state.step === 2 && !rm()) { state.frm++; paintFrame(); } }, 1300);
    cleanups.push(() => clearInterval(timer));
    layout(); paintFrame();
    return el;
  }

  // ================= 02 the QR cards =================
  function cards(scrollToWall) {
    let scanning = false; let flipping = false;
    const stage = h("div", { class: "dcardwrap" });
    const tabs = h("div", { style: "display:flex;flex-wrap:wrap;gap:6px" });
    const TABS = [["qr", t("Kad meja")], ["frame", t("Standi")], ["print", t("Cetakan A6")]];
    const sweep = () => scanning ? h("div", { style: "position:absolute;left:-6px;right:-6px;height:2px;background:#6B2119;box-shadow:0 0 10px rgba(107,33,25,.6);animation:wkSweep 1.2s ease-in-out infinite" }) : null;
    const rot = () => ["-3deg", "2deg", "-1.5deg"][state.card];
    const drawCard = () => {
      const c = state.card;
      stage.style.transform = `translate(-50%,-50%) rotate(${rot()}) scaleX(${flipping ? 0.02 : 1})`;
      const q = (size, pct) => { const b = qrBox(size, "", pct); const s = sweep(); if (s) b.append(s); return b; };
      stage.replaceChildren(c === 0
        ? h("div", { style: "width:260px;background:#FBF7F0;padding:22px 22px 18px;display:flex;flex-direction:column;align-items:center;gap:10px;border-top:1px solid #B98A3E;border-bottom:1px solid #B98A3E;box-shadow:0 34px 50px -24px rgba(0,0,0,.65)" },
            h("span", { style: "display:flex;align-items:center;gap:6px;font:500 9.5px Jost;letter-spacing:.22em;text-transform:uppercase;color:#5C4A3E" }, icon("camera"), t("Imbas · kongsi kenangan")), q(170, "100%"),
            h("span", { style: "font:italic 500 24px/1 'Cormorant Garamond',serif;color:#6B2119" }, COUPLE), h("span", { style: "font:500 10px Jost;letter-spacing:.28em;color:#5C4A3E" }, "20 · 06 · 2026"))
        : c === 1
        ? h("div", { style: "width:240px;background:#6B2119;padding:12px;box-shadow:0 34px 50px -24px rgba(0,0,0,.7)" }, h("div", { style: "border:1px solid #B98A3E;padding:12px;display:flex;flex-direction:column;align-items:center;gap:10px;color:#F5EDE0;text-align:center" },
            h("div", { style: `width:100%;aspect-ratio:4/3;background:${bgOf("hands-stage", "center 30%")}` }), h("span", { style: "font:500 26px/1 'Cormorant Garamond',serif" }, "Aiman ", h("span", { style: "font-style:italic" }, "&"), " Alyana"), q(120, "92%"),
            h("span", { style: "font:500 9.5px Jost;letter-spacing:.2em;text-transform:uppercase" }, t("Imbas · kongsi kenangan"))))
        : h("div", { style: `width:${wideNow() ? 380 : 320}px;display:grid;grid-template-columns:1fr 1fr;background:#FBF7F0;box-shadow:0 34px 50px -24px rgba(0,0,0,.65)` },
            h("div", { style: `background:${bgOf("park-sitting", "center 40%")};min-height:200px` }),
            h("div", { style: "padding:16px 14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;border-left:1px solid #B98A3E" }, h("span", { style: "font:italic 500 19px/1 'Cormorant Garamond',serif;color:#6B2119" }, COUPLE), q(96, "100%"), h("span", { style: "font:500 8.5px Jost;letter-spacing:.2em;text-transform:uppercase;color:#5C4A3E" }, t("Cetakan A6")))));
      if (qrUrl) stage.querySelectorAll("[data-qr]").forEach((n) => n.style.setProperty("--qr", `url("${qrUrl}")`));
    };
    const drawTabs = () => tabs.replaceChildren(...TABS.map(([i, n], k) => { const on = state.card === k; return h("span", { role: "button", tabindex: "0", style: `cursor:pointer;height:44px;padding:0 14px 0 11px;border-radius:10px;display:flex;align-items:center;gap:8px;font-size:14.5px;border:1px solid ${on ? "#6B2119" : "rgba(107,33,25,.35)"};background:${on ? "#6B2119" : "transparent"};color:${on ? "#F5EDE0" : "#6B2119"};transition:background 160ms`, onclick: () => flipTo(k), onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flipTo(k); } } }, icon(i), n); }));
    function flipTo(k) {
      if (flipping || k === state.card) return;
      if (rm()) { state.card = k; drawCard(); drawTabs(); return; }
      flipping = true; stage.style.transform = `translate(-50%,-50%) rotate(${rot()}) scaleX(.02)`;
      setTimeout(() => { state.card = k; flipping = false; drawCard(); drawTabs(); }, 170);
    }
    const scanBtn = h("span", { role: "button", tabindex: "0", class: "dbtn", style: "cursor:pointer;height:54px;padding:0 22px 0 18px;border-radius:13px;background:#6B2119;color:#F5EDE0;display:flex;align-items:center;gap:10px;font:500 15.5px Jost" }, icon("qr"), t("Cuba imbas"));
    const doScan = () => { if (scanning) return; scanning = true; drawCard(); scanBtn.lastChild.textContent = t("Mengimbas…"); setTimeout(() => { scanning = false; scanBtn.lastChild.textContent = t("Cuba imbas"); drawCard(); toast(t("Dinding contoh dibuka"), "qr"); scrollToWall(); }, rm() ? 200 : 1400); };
    scanBtn.addEventListener("click", doScan); scanBtn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); doScan(); } });
    stage.addEventListener("click", () => flipTo((state.card + 1) % 3));
    drawTabs();
    const left = h("div", { class: "dqrphoto", style: `background:${bgOf("pelamin-wide")}` }, h("div", { style: "position:absolute;inset:0;background:linear-gradient(90deg,rgba(43,27,24,.05),rgba(43,27,24,.35))" }), stage);
    const right = h("div", { class: "dqrtext" }, kicker(t("02 · Di majlis")), h2(t("Satu kad di setiap meja.")), h("span", { style: "font-size:16px;line-height:1.6;color:#3E2E28;max-width:460px" }, t("Cetak kad meja, standi dan cetakan A6 dari PDF yang kami sediakan. Ketik kad untuk lihat setiap satu.")), tabs,
      h("div", { style: "display:flex;flex-wrap:wrap;align-items:center;gap:12px 18px" }, scanBtn, h("span", { style: "display:flex;align-items:center;gap:8px;font-size:13.5px;color:#3E2E28" }, icon("print"), t("PDF sedia cetak"))));
    const el = h("div", { class: "dsec dqr", "data-sec": "qr", id: "qr", style: "background:#FBF7F0" }, left, right);
    const place = () => { stage.style.left = wideNow() ? "72%" : "50%"; };
    place(); drawCard();
    el.layout = () => { place(); drawCard(); };
    return el;
  }

  // ================= 03 the washing line =================
  function wallSection() {
    const track = h("div", { class: "dline" });
    const NS = "http://www.w3.org/2000/svg";
    const rope = document.createElementNS(NS, "svg"); rope.setAttribute("style", "position:absolute;left:0;top:0;overflow:visible"); rope.setAttribute("height", "200"); const ropePath = document.createElementNS(NS, "path"); ropePath.setAttribute("fill", "none"); ropePath.setAttribute("stroke", "#5C4A3E"); ropePath.setAttribute("stroke-width", "1.25"); rope.append(ropePath);
    const items = h("div", { style: "position:absolute;inset:0" });
    track.append(rope, items);
    const count = h("span", { style: "display:flex;align-items:center;gap:8px;font:500 30px/1 'Cormorant Garamond',serif;color:#6B2119" });
    let viewer = null;
    const printFace = (m, big) => {
      const sz = big ? { wish: "28px/1.3", bw: 4, bh: 36, gap: 16, dur: 14, pad: 28, out: -7 } : { wish: `${wideNow() ? 15 : 12.5}px/1.25`, bw: 3, bh: 22, gap: 10, dur: 11.5, pad: 12, out: -5 };
      if (m.k === "wish") return h("div", { style: `aspect-ratio:4/5;outline:1px solid #B98A3E;outline-offset:${sz.out}px;display:flex;align-items:center;justify-content:center;padding:${sz.pad}px;text-align:center;font:italic 500 ${sz.wish} 'Cormorant Garamond',serif;color:#F5EDE0` }, m.txt);
      if (m.k === "voice") return h("div", { style: `aspect-ratio:4/5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:${sz.gap}px;color:#6B2119;border:1px solid rgba(185,138,62,.6)` }, icon("voice"), h("div", { style: `display:flex;align-items:center;gap:${big ? 4 : 3}px;height:${sz.bh}px` }, bars.map((b, i) => h("span", { style: `width:${sz.bw}px;height:${b};border-radius:2px;background:#6B2119;${big && !rm() ? `transform-origin:50% 50%;animation:dBar ${0.7 + (i % 5) * 0.13}s ease-in-out ${(i % 7) * -0.1}s infinite alternate` : ""}` }))), h("span", { style: `font-size:${sz.dur}px;color:#3E2E28` }, m.dur));
      return h("div", { style: `position:relative;aspect-ratio:4/5;background:${bgOf(m.img, "center 30%")}` }, m.k === "video" ? h("span", { style: `position:absolute;left:${big ? 10 : 6}px;bottom:${big ? 10 : 6}px;height:${big ? 30 : 22}px;padding:0 ${big ? 10 : 7}px;border-radius:${big ? 6 : 5}px;background:rgba(22,15,13,.75);color:#F5EDE0;display:flex;align-items:center;gap:${big ? 6 : 4}px;font-size:${big ? 13 : 11}px` }, icon("video"), m.dur) : null);
    };
    let lx = 40; let vel = 0; let raf = 0; let drag = null; let blocked = false;
    const W = () => (wideNow() ? 150 : 112); const SP = () => (wideNow() ? 210 : 150);
    const bounds = () => [Math.min(40, track.clientWidth - 40 - state.mems.length * SP()), 40];
    const paint = () => {
      const cw = track.clientWidth || innerWidth; const sag = wideNow() ? 70 : 44; const top = 30; const tilt = Math.max(-14, Math.min(14, -vel * 0.9));
      rope.setAttribute("width", String(cw)); ropePath.setAttribute("d", `M-20 ${top - 2} Q${cw / 2} ${top + 2 * sag} ${cw + 20} ${top - 2}`);
      [...items.children].forEach((n, i) => { const x = lx + i * SP(); const xc = (x + W() / 2) / cw; const y = top + sag * (1 - (2 * xc - 1) ** 2); n.style.left = `${x}px`; n.style.top = `${y + 6}px`; n.style.width = `${W()}px`; n.style.transform = `rotate(${tilt}deg)`; });
    };
    const build = () => {
      items.replaceChildren(...state.mems.map((m, i) => { const wish = m.k === "wish"; return h("div", { role: "button", tabindex: "0", "aria-label": `${m.from}, ${kindName(m.k)}`, style: "position:absolute;transform-origin:50% 0;transition:transform 420ms cubic-bezier(.3,1.5,.5,1);cursor:pointer", onclick: () => openLb(i), onkeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLb(i); } } },
        h("div", { style: `background:${wish ? "#6B2119" : "#FBF7F0"};padding:${wish ? "6px" : "6px 6px 8px"};transform-origin:50% 0;box-shadow:0 14px 22px -12px rgba(43,27,24,.55);position:relative` },
          h("span", { style: "position:absolute;left:50%;top:-10px;width:8px;height:20px;margin-left:-4px;border-radius:2px;background:#5C4A3E;z-index:2" }), printFace(m, false), h("span", { style: `display:block;padding-top:6px;text-align:center;font-size:11px;color:${wish ? "#F5EDE0" : "#3E2E28"}` }, m.from)));
      }));
      count.replaceChildren(h("span", { style: "width:8px;height:8px;border-radius:50%;background:#C8553D" }), t("{n} kenangan", { n: state.mems.length })); paint();
    };
    const openSample = (list, start) => {
      viewer?.close();
      viewer = openMemoryViewer({
        list: list.map((m) => ({ type: m.k === "wish" ? "message" : m.k, name: m.from, message: m.txt || "", mediaUrl: m.img ? photo(m.img) : "", original: m })),
        start, sample: true,
        renderMedia: (m) => m.type === "photo"
          ? h("img", { class: "mv-photo", src: m.mediaUrl, alt: m.message || t("Kenangan"), draggable: "false" })
          : printFace(m.original, true),
        describe: () => t("Contoh sahaja · tiada kiriman sebenar"),
        onClose: () => { viewer = null; }
      });
    };
    const openLb = (i) => { if (!blocked) openSample(state.mems, i); };
    cleanups.push(() => viewer?.close());
    const inertia = () => { const [mn, mx] = bounds(); lx += vel; vel *= 0.94; if (lx > mx) { vel *= 0.6; lx += (mx - lx) * 0.18; } if (lx < mn) { vel *= 0.6; lx += (mn - lx) * 0.18; } paint(); if (Math.abs(vel) < 0.15 && lx <= mx + 0.5 && lx >= mn - 0.5) { vel = 0; paint(); return; } raf = requestAnimationFrame(inertia); };
    track.addEventListener("pointerdown", (e) => { cancelAnimationFrame(raf); drag = { x: e.clientX, lx, last: e.clientX, lt: performance.now(), moved: false, id: e.pointerId }; });
    track.addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; try { track.setPointerCapture(drag.id); } catch { /* ignore */ } track.style.cursor = "grabbing"; } if (!drag.moved) return; const now = performance.now(); vel = ((e.clientX - drag.last) / Math.max(1, now - drag.lt)) * 16; drag.last = e.clientX; drag.lt = now; const [mn, mx] = bounds(); let v = drag.lx + dx; if (v > mx) v = mx + (v - mx) * 0.35; if (v < mn) v = mn + (v - mn) * 0.35; lx = v; paint(); });
    const end = () => { const d = drag; drag = null; track.style.cursor = "grab"; if (!d?.moved) return; blocked = true; setTimeout(() => (blocked = false), 60); if (rm()) { const [mn, mx] = bounds(); lx = Math.max(mn, Math.min(mx, lx)); vel = 0; paint(); } else raf = requestAnimationFrame(inertia); };
    track.addEventListener("pointerup", end); track.addEventListener("pointercancel", end);
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(paint) : null; ro?.observe(track);
    // A complete memory, with manual controls, before the decorative hanging prints.
    const examples = state.mems.filter((m) => m.k === "photo" && m.txt);
    let exampleIndex = 0;
    const sampleImage = h("img", { loading: "lazy" });
    const sampleCaption = h("p", { class: "memory-caption" });
    const sampleSender = h("figcaption", {});
    const sampleCount = h("span", { "aria-live": "polite", "aria-atomic": "true" });
    const paintSample = () => {
      const m = examples[exampleIndex];
      sampleImage.src = photo(m.img); sampleImage.alt = m.txt;
      sampleCaption.textContent = m.txt;
      sampleSender.textContent = `${t("Daripada")} ${m.from}`;
      sampleCount.textContent = `${exampleIndex + 1} / ${examples.length}`;
    };
    const changeSample = (dir) => { exampleIndex = (exampleIndex + dir + examples.length) % examples.length; paintSample(); };
    const sample = h("div", { class: "dwrap memory-sample" },
      h("figure", { class: "memory-sample-print" }, h("button", { type: "button", class: "memory-sample-open", "aria-label": t("Buka contoh kenangan"), onclick: () => openSample(examples, exampleIndex) }, sampleImage, h("span", {}, icon("images"), t("Buka gambar"))), sampleCaption, sampleSender),
      h("div", { class: "memory-sample-copy" }, h("h3", {}, t("Gambar, ucapan dan nama. Satu kenangan lengkap.")),
        h("p", {}, t("Baca ikut masa sendiri. Gambar hanya bertukar apabila anda tekan anak panah.")),
        h("div", { class: "memory-sample-controls", role: "group", "aria-label": t("Lihat kenangan tetamu") },
          h("button", { type: "button", "aria-label": t("Sebelum"), onclick: () => changeSample(-1) }, icon("back")), sampleCount,
          h("button", { type: "button", "aria-label": t("Seterusnya"), onclick: () => changeSample(1) }, icon("forward"))),
        h("a", { class: "btn light", href: "/demo/wall", onclick: (e) => { e.preventDefault(); go("/demo/wall"); } }, t("Lihat kenangan tetamu"))));
    paintSample();
    const el = h("div", { class: "dsec dwall", "data-sec": "wall", id: "wall", style: "position:relative;background:#EFE5D5;overflow:hidden" },
      h("div", { class: "dwrap dwallhead" }, h("div", { style: "display:flex;flex-direction:column;gap:12px;max-width:760px" }, kicker(t("03 · Galeri tetamu")), h2(t("Kenangan digantung, bukan bertimbun.")), h("span", { class: "sample-label" }, t("Contoh sahaja · tiada kiriman sebenar"))),
        h("div", { style: "display:flex;flex-direction:column;gap:8px;align-items:flex-start" }, count, h("span", { style: "display:flex;align-items:center;gap:8px;font-size:13.5px;color:#3E2E28" }, icon("swipe"), t("Seret tali · ketik untuk lihat")))),
      h("p", { class: "dwrap sample-explain" }, t("Kenangan yang diluluskan pengantin boleh dilihat oleh semua tetamu.")),
      sample, track);
    el.add = (m) => { state.mems.unshift(m); build(); };
    el.layout = paint;
    cleanups.push(() => { cancelAnimationFrame(raf); ro?.disconnect(); });
    build();
    return el;
  }

  // ================= 04 the hall TV (the design's own small TV) =================
  const TVS = [[4, 7, 12, -6], [17, 31, 11, 4], [73, 9, 12, 5], [86, 28, 10, -4], [31, 40, 9, 3], [62, 39, 10, -3]];
  function tvSection(wall) {
    const prints = h("div", { style: "position:absolute;inset:0;transition:filter 600ms" });
    const dim = h("div", { style: "position:absolute;inset:0;background:rgba(26,18,16,.7);opacity:0;transition:opacity 600ms" });
    const ch1 = h("div", { style: "position:absolute;left:3cqw;top:2.6cqw;font:500 2.8cqw 'Cormorant Garamond',serif;white-space:nowrap;color:#F5EDE0;transition:opacity 500ms" }, "Aiman ", h("span", { style: "font-style:italic" }, "&"), " Alyana");
    const cnt = h("div", { style: "position:absolute;right:3cqw;top:3cqw;display:flex;align-items:center;gap:.8cqw;font:500 1.2cqw Jost;letter-spacing:.2em;text-transform:uppercase;color:#F5EDE0;transition:opacity 500ms" });
    const scan = h("div", { style: "position:absolute;right:3cqw;bottom:3cqw;display:flex;align-items:center;gap:1cqw;transition:opacity 500ms" }, h("span", { style: "font:500 1.1cqw Jost;letter-spacing:.16em;text-transform:uppercase;color:#F5EDE0;text-align:right" }, t("Imbas untuk hantar")), h("div", { "data-qr": "1", style: "width:6cqw;height:6cqw;background:#FBF7F0 var(--qr) center/88% no-repeat" }));
    const chrome = [ch1, cnt, scan];
    const seal = (side) => h("div", { style: `position:absolute;${side === "l" ? "left:0" : "left:4.5cqw"};top:0;width:4.5cqw;height:9cqw;overflow:hidden;transition:transform ${side === "l" ? 500 : 540}ms cubic-bezier(.5,0,.8,.6),opacity ${side === "l" ? 500 : 540}ms` }, h("img", { src: "/brand/seal-w.webp", alt: "", style: `width:9cqw;height:9cqw;display:block;${side === "r" ? "margin-left:-4.5cqw" : ""}` }));
    const sL = seal("l"); const sR = seal("r");
    const flap = h("div", { style: "position:absolute;left:0;right:0;top:0;height:13cqw;transform-origin:50% 0;transition:transform 420ms cubic-bezier(.5,0,.25,1);z-index:5" }, h("div", { style: "position:absolute;inset:0;background:linear-gradient(180deg,#EFE5D5,#E2D3BD);clip-path:polygon(0 0,100% 0,50% 100%)" }));
    const env = h("div", { style: "position:absolute;left:36cqw;top:29cqw;width:28cqw;height:27.3cqw;transform:translateY(60cqw);opacity:0;transition:transform 700ms cubic-bezier(.2,1,.3,1),opacity 400ms" },
      h("div", { style: "position:absolute;inset:0;border-radius:.4cqw .4cqw 0 0;background:#3A0F0B;z-index:1" }), h("div", { style: "position:absolute;inset:0;background:linear-gradient(170deg,#FBF6EE,#EDE1CE);clip-path:polygon(0 0,50% 38%,100% 0,100% 100%,0 100%);z-index:5" }), flap,
      h("div", { style: "position:absolute;left:9.5cqw;top:8.5cqw;width:9cqw;height:9cqw;z-index:7" }, sL, sR));
    const itemLayer = h("div", { style: "position:absolute;inset:0;pointer-events:none" });
    const tvface = (m, isItem) => {
      const wishy = m.k === "wish";
      if (isItem) {
        const inner = m.k === "wish" ? h("div", { style: "aspect-ratio:4/5;outline:1px solid #B98A3E;outline-offset:-.6cqw;display:flex;align-items:center;justify-content:center;padding:2cqw;text-align:center;font:italic 500 2.2cqw/1.3 'Cormorant Garamond',serif;color:#F5EDE0" }, m.txt)
          : m.k === "voice" ? h("div", { style: "aspect-ratio:4/5;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2cqw;border:1px solid rgba(185,138,62,.6)" }, h("div", { style: `width:6cqw;height:6cqw;background:${iconUrl("voice", "#6B2119")} center/contain no-repeat` }), h("div", { style: "display:flex;align-items:center;gap:.4cqw;height:4cqw" }, bars.map((b, i) => h("span", { style: `width:.5cqw;height:${b};border-radius:.3cqw;background:#6B2119;${rm() ? "" : `animation:dBar ${0.7 + (i % 5) * 0.13}s ease-in-out ${(i % 7) * -0.1}s infinite alternate`}` }))), h("span", { style: "font:500 1.4cqw Jost;color:#3E2E28" }, m.dur))
          : h("div", { style: `position:relative;aspect-ratio:4/5;background:${bgOf(m.img, m.k === "video" ? "center 40%" : "center 30%")}` }, m.k === "video" ? h("div", { style: `position:absolute;left:50%;top:50%;width:6cqw;height:6cqw;margin:-3cqw 0 0 -3cqw;background:${iconUrl("arrow", "#F5EDE0")} center/60% no-repeat` }) : null);
        return h("div", { style: `background:${wishy ? "#6B2119" : "#FBF7F0"};padding:1cqw 1cqw 0;box-shadow:0 3cqw 5cqw -2cqw rgba(0,0,0,.8)` }, inner, h("div", { style: `padding:1cqw 0;text-align:center;font:italic 500 1.8cqw 'Cormorant Garamond',serif;color:${wishy ? "#F5EDE0" : "#6B2119"}` }, COUPLE));
      }
      return h("div", { style: `background:${wishy ? "#6B2119" : "#FBF7F0"};padding:.7cqw .7cqw 1.4cqw;box-shadow:0 2cqw 3cqw -1.6cqw rgba(0,0,0,.7)` },
        m.k === "wish" ? h("div", { style: "aspect-ratio:4/5;outline:1px solid #B98A3E;outline-offset:-.5cqw;display:flex;align-items:center;justify-content:center;padding:1cqw;text-align:center;font:italic 500 1.3cqw/1.25 'Cormorant Garamond',serif;color:#F5EDE0" }, m.txt)
        : m.k === "voice" ? h("div", { style: `aspect-ratio:4/5;background:${iconUrl("voice", "#6B2119")} center/40% no-repeat;border:1px solid rgba(185,138,62,.6)` })
        : h("div", { style: `aspect-ratio:4/5;background:${bgOf(m.img, "center 30%")}` }));
    };
    const drawPrints = () => { prints.replaceChildren(...state.mems.slice(0, 6).map((m, i) => { const s = TVS[(state.mems.length - 1 - i + 600) % 6]; const d = tvface(m, false); d.style.position = "absolute"; d.style.left = `${s[0]}cqw`; d.style.top = `${s[1]}cqw`; d.style.width = `${s[2]}cqw`; d.style.transform = `rotate(${s[3]}deg)`; return d; })); cnt.replaceChildren(h("span", { style: "width:.8cqw;height:.8cqw;border-radius:50%;background:#C8553D" }), `${t("Dinding contoh")} · ${state.mems.length}`); };
    const tv = h("div", { class: "dtv" }, prints, dim, ch1, cnt, scan, env, itemLayer);
    let kind = "photo"; let busy = false; let n = 0; const timers = [];
    const typeBox = h("div", { style: "display:flex;flex-wrap:wrap;gap:4px;padding:4px;border-radius:13px;background:rgba(245,237,224,.08)" });
    const KINDS = [["photo", t("Gambar")], ["wish", t("Ucapan")], ["voice", t("Nota suara")], ["video", "Video"]];
    const drawTypes = () => typeBox.replaceChildren(...KINDS.map(([k, nm]) => { const on = k === kind; return h("span", { role: "button", tabindex: "0", style: `cursor:pointer;height:44px;padding:0 14px 0 11px;border-radius:10px;display:flex;align-items:center;gap:8px;font-size:14.5px;background:${on ? "#F5EDE0" : "transparent"};color:${on ? "#2B1B18" : "#F5EDE0"};transition:background 160ms`, onclick: () => { if (!busy) { kind = k; drawTypes(); } }, onkeydown: (e) => { if ((e.key === "Enter" || e.key === " ") && !busy) { e.preventDefault(); kind = k; drawTypes(); } } }, icon(kindIcon(k)), nm); }));
    const sendBtn = h("span", { role: "button", tabindex: "0", class: "dbtn", style: "cursor:pointer;height:54px;padding:0 22px 0 18px;border-radius:13px;background:#F5EDE0;color:#6B2119;display:flex;align-items:center;gap:10px;font:500 15.5px Jost;transition:transform 160ms,opacity 200ms" }, icon("envelope"), t("Hantar kenangan baharu"));
    const later = (ms, fn) => timers.push(setTimeout(fn, ms));
    function send() {
      if (busy) return; busy = true; sendBtn.style.opacity = ".6"; sendBtn.lastChild.textContent = t("Sedang tiba…");
      const m = MAKE(kind, n++);
      const nextSlot = TVS[state.mems.length % 6];
      const item = h("div", { style: "position:absolute;opacity:0" }, tvface(m, true)); itemLayer.replaceChildren(item);
      const cap = h("div", { style: "position:absolute;left:56cqw;top:14cqw;width:38cqw;display:flex;flex-direction:column;gap:1.4cqw;color:#F5EDE0;opacity:0;transform:translateX(30px);transition:opacity 500ms,transform 700ms cubic-bezier(.2,1,.3,1)" },
        h("span", { style: "font:500 1.2cqw Jost;letter-spacing:.3em;text-transform:uppercase" }, t("Kenangan baharu")), h("span", { style: "font:italic 500 3.4cqw/1.15 'Cormorant Garamond',serif" }, m.k === "wish" ? `“${m.txt}”` : m.k === "voice" ? t("Nota suara untuk pengantin") : m.k === "video" ? t("Video ucapan") : t("Gambar dari meja 12")),
        h("span", { style: "display:flex;align-items:center;gap:.8cqw;font:500 1.6cqw Jost" }, h("span", { style: `width:1.6cqw;height:1.6cqw;background:${iconUrl(kindIcon(m.k), "#F5EDE0")} center/contain no-repeat` }), m.from));
      itemLayer.append(cap);
      const set = (s) => {
        const on = s >= 1 && s < 6;
        prints.style.filter = on ? "blur(3px)" : "none"; dim.style.opacity = on ? "1" : "0"; chrome.forEach((c) => { c.style.opacity = on ? "0.35" : "1"; });
        env.style.transform = s >= 5 ? "translateY(8cqw) scale(.92)" : s >= 1 ? "none" : "translateY(60cqw)"; env.style.opacity = s >= 5 ? "0" : s >= 1 ? "1" : "0";
        flap.style.transform = s >= 3 ? "scaleY(-1)" : "scaleY(1)"; flap.style.zIndex = s >= 3 ? "0" : "5";
        sL.style.transform = s >= 2 ? "translate(-5cqw,7cqw) rotate(-30deg)" : "none"; sR.style.transform = s >= 2 ? "translate(5cqw,8cqw) rotate(34deg)" : "none"; sL.style.opacity = sR.style.opacity = s >= 2 ? "0" : "1";
        let L = 40; let T = 31; let Wd = 20; let Z = 8; let O = s >= 3 ? 1 : 0; let X = "perspective(60cqw) rotateX(22deg)"; let Tr = "none";
        if (s >= 4) { T = -1; Tr = "top 620ms cubic-bezier(.25,.7,.3,1),transform 620ms cubic-bezier(.25,.7,.3,1)"; if (m.k === "wish") X = "perspective(60cqw) rotateX(22deg) scaleY(.55)"; }
        if (s >= 5) { L = 31; T = 6; Wd = 22; Z = 9; X = "rotate(-2deg)"; Tr = "left 900ms cubic-bezier(.2,.8,.3,1),top 900ms cubic-bezier(.5,0,.3,1.2),width 900ms cubic-bezier(.2,.8,.3,1),transform 700ms cubic-bezier(.2,1,.3,1)"; }
        if (s >= 6) { L = nextSlot[0]; T = nextSlot[1]; Wd = nextSlot[2]; X = `rotate(${nextSlot[3]}deg)`; Tr = "all 700ms cubic-bezier(.5,0,.2,1)"; }
        if (rm() && s) { L = 31; T = 6; Wd = 22; Z = 9; O = 1; X = "none"; Tr = "none"; }
        Object.assign(item.style, { left: `${L}cqw`, top: `${T}cqw`, width: `${Wd}cqw`, zIndex: String(Z), opacity: String(O), transform: X, transformOrigin: "50% 0", transition: Tr });
        cap.style.opacity = s >= 5 && s < 6 ? "1" : "0"; cap.style.transform = s >= 5 && s < 6 ? "none" : "translateX(30px)";
      };
      const done = () => { wall.add(m); drawPrints(); itemLayer.replaceChildren(); set(0); busy = false; sendBtn.style.opacity = "1"; sendBtn.lastChild.textContent = t("Hantar kenangan baharu"); toast(t("Ditambah ke dinding contoh"), "check"); };
      if (rm()) { set(5); later(1800, done); return; }
      set(1); play("chime");
      [[650, 2], [1050, 3], [1150, 4], [1800, 5], [3600, 6]].forEach(([ms, s]) => later(ms, () => { if (s === 2) play("thump"); set(s); })); later(4300, done);
    }
    sendBtn.addEventListener("click", send); sendBtn.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); send(); } });
    drawTypes(); drawPrints();
    const el = h("div", { class: "dsec dtvs", "data-sec": "tv", id: "tv", style: "background:#1A1210;color:#F5EDE0" },
      h("div", { class: "dwrap dtvbox" },
        h("div", { class: "dtvhead" }, h("div", { style: "display:flex;flex-direction:column;gap:12px" }, kicker(t("04 · Di TV dewan"), "#E6D9C5"), h2(t("Setiap satu tiba dalam sampul."))), h("span", { style: "font-size:16px;line-height:1.6;color:#E6D9C5;max-width:460px" }, t("Kenangan yang diluluskan muncul di skrin majlis. Cuba simulasi ini dengan memilih jenis kiriman."))),
        tv, h("div", { style: "display:flex;flex-wrap:wrap;align-items:center;gap:14px 18px" }, typeBox, sendBtn)));
    cleanups.push(() => timers.forEach(clearTimeout));
    return el;
  }

  // ================= 05 the couple's four steps =================
  function setup() {
    const S = [
      ["edit", t("Cipta majlis"), t("Enam soalan pendek: nama, tarikh, jenis majlis, gambar kulit warkah dan warna.")],
      ["print", t("Cetak kad QR"), t("Muat turun kad meja dan standi dalam PDF, sedia untuk dicetak.")],
      ["swipe", t("Semak pada malam majlis"), t("Pilih kelulusan automatik atau semak kiriman sebelum dipaparkan.")],
      ["download", t("Simpan selepasnya"), t("Muat turun kenangan sebelum dinding ditutup.")]
    ];
    const NS = "http://www.w3.org/2000/svg";
    const ink = document.createElementNS(NS, "svg"); ink.setAttribute("width", "100%"); ink.setAttribute("height", "20"); ink.setAttribute("viewBox", "0 0 1000 20"); ink.setAttribute("preserveAspectRatio", "none"); ink.setAttribute("class", "dsetink");
    const path = document.createElementNS(NS, "path"); path.setAttribute("d", "M0 12 C160 2 330 20 500 10 S840 2 1000 12"); path.setAttribute("fill", "none"); path.setAttribute("stroke", "#B98A3E"); path.setAttribute("stroke-width", "1.25"); path.setAttribute("vector-effect", "non-scaling-stroke"); path.setAttribute("stroke-dasharray", "1100"); path.setAttribute("stroke-dashoffset", rm() ? "0" : "1100"); path.style.transition = "stroke-dashoffset 1600ms cubic-bezier(.6,0,.3,1)"; ink.append(path);
    const steps = S.map(([i, hd, p], k) => h("div", { class: "dsetstep", style: `position:relative;display:flex;flex-direction:column;gap:12px;opacity:${rm() ? 1 : 0};transform:${rm() ? "none" : "translateY(24px)"};transition:opacity 600ms ${k * 120}ms,transform 700ms cubic-bezier(.2,1,.3,1) ${k * 120}ms` },
      h("div", { style: "display:flex;align-items:center;gap:12px" }, h("span", { style: "width:56px;height:56px;display:flex;align-items:center;justify-content:center;background:#F5EDE0;color:#6B2119" }, icon(i)), h("span", { style: "font:500 64px/1 'Cormorant Garamond',serif;color:#6B2119" }, String(k + 1))),
      h("span", { style: "font:500 28px/1.1 'Cormorant Garamond',serif" }, hd), h("span", { style: "font-size:15.5px;line-height:1.6;color:#3E2E28;max-width:300px" }, p)));
    const f1 = h("div", { class: "dfloat f1", style: "background:#FBF7F0;padding:7px 7px 22px;box-shadow:0 20px 30px -16px rgba(43,27,24,.5)" }, h("div", { style: `aspect-ratio:4/5;background:${bgOf("hands-close")}` }));
    const f2 = h("div", { class: "dfloat f2", style: "background:#FBF7F0;padding:6px 6px 18px;box-shadow:0 20px 30px -16px rgba(43,27,24,.5)" }, h("div", { style: `aspect-ratio:4/5;background:${bgOf("bw-steps")}` }));
    const el = h("div", { class: "dsec dsetup", "data-sec": "setup", id: "setup", style: "position:relative;background:#F5EDE0;overflow:hidden" }, f1, f2,
      h("div", { class: "dwrap dsetwrap" }, h("div", { style: "display:flex;flex-direction:column;gap:12px;max-width:760px" }, kicker(t("05 · Untuk pasangan")), h2(t("Siap dalam empat langkah."))),
        h("div", { class: "dsetgrid" }, ink, ...steps)));
    let shown = rm();
    el.reveal = () => { if (shown) return; shown = true; path.setAttribute("stroke-dashoffset", "0"); steps.forEach((s) => { s.style.opacity = "1"; s.style.transform = "none"; }); };
    return el;
  }

  // ================= 06 try it =================
  function tryIt() {
    const bg = h("div", { style: `position:absolute;inset:-30px;background:${bgOf("park-sitting", "center 40%")}` });
    const el = h("div", { class: "dsec dtry", "data-sec": "try", id: "try", style: "position:relative;display:flex;align-items:flex-end;overflow:hidden;background:#1A1210" }, bg, h("div", { style: "position:absolute;inset:0;background:linear-gradient(180deg,rgba(43,27,24,0) 25%,rgba(43,27,24,.86) 100%)" }),
      h("div", { class: "dtrywrap" }, kicker(t("06 · Cuba sendiri"), "#F5EDE0"), h2(t("Jadi tetamu selama 30 saat."), "max-width:820px"),
        h("span", { style: "font-size:16.5px;line-height:1.6;max-width:540px" }, t("Buka warkah, ambil gambar dan cuba hantar tanpa pendaftaran. Kandungan contoh, kiriman, reaksi dan komen demo disimpan dalam pelayar pada peranti ini sahaja.")),
        h("div", { style: "display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;padding-top:4px" },
          h("a", { class: "dbtn", href: "/demo?welcome", style: "height:58px;padding:0 26px 0 20px;border-radius:14px;background:#F5EDE0;color:#6B2119;display:flex;align-items:center;gap:10px;font:500 16.5px Jost", onclick: (e) => { e.preventDefault(); go("/demo?welcome"); } }, icon("envelope"), t("Cuba demo")),
          h("a", { href: "/app", style: "min-height:44px;display:flex;align-items:center;gap:8px;font:500 15px Jost;color:#F5EDE0;border-bottom:1px solid #B98A3E", onclick: (e) => { e.preventDefault(); go("/app"); } }, t("Cipta majlis percuma"), icon("arrow")))));
    el.par = (y) => { const top = el.getBoundingClientRect().top + scrollY; bg.style.transform = `translateY(${rm() ? 0 : Math.max(-30, Math.min(30, (y - top) * 0.06))}px)`; };
    return el;
  }

  function viewingOptions() {
    return h("section", { class: "dwrap viewing-options", "aria-label": t("Dua cara melihat kenangan") },
      h("article", {}, icon("images"), h("h2", {}, t("Galeri tetamu")),
        h("p", {}, t("Lihat di telefon, baca kapsyen, beri reaksi dan komen. Leret ikut masa sendiri.")),
        h("a", { href: "#wall", onclick: (e) => { e.preventDefault(); scrollToSec("wall"); } }, t("Cuba galeri"), icon("arrow"))),
      h("article", {}, icon("tv"), h("h2", {}, t("Skrin majlis")),
        h("p", {}, t("Tayangan automatik di TV atau projektor. Pengantin memilih susun atur dan tempoh setiap kenangan di dashboard.")),
        h("a", { href: "#tv", onclick: (e) => { e.preventDefault(); scrollToSec("tv"); } }, t("Lihat contoh skrin"), icon("arrow"))));
  }

  // ================= section dots and the follow-the-scroll tracker =================
  const wallEl = wallSection();
  const heroEl = hero(); const tickerEl = ticker(); const howEl = how(); const qrEl = cards(() => scrollToSec("wall")); const tvEl = tvSection(wallEl); const setupEl = setup(); const tryEl = tryIt();
  const order = [["hero", heroEl], ["how", howEl], ["qr", qrEl], ["wall", wallEl], ["tv", tvEl], ["setup", setupEl], ["try", tryEl]];
  const dots = h("div", { class: "ddots", "aria-label": t("Bahagian halaman") }, SECTIONS().map(([k, n]) => h("button", { type: "button", title: n, "aria-label": n, "data-k": k, onclick: () => scrollToSec(k) }, h("i", {}))));
  const header = siteHeader(ctx, "home");
  const mobCta = h("div", { class: "dmobcta" }, h("a", { href: "/app", onclick: (e) => { e.preventDefault(); go("/app"); } }, icon("plus"), t("Cipta majlis percuma")));
  function scrollToSec(k) { const el = order.find(([x]) => x === k)?.[1]; if (!el) return; window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - (k === "hero" ? 0 : 54), behavior: rm() ? "auto" : "smooth" }); }
  let raf = 0;
  const track = () => {
    raf = 0;
    const y = scrollY; const vh = innerHeight;
    let sec = "hero"; for (const [k, el] of order) if (el.getBoundingClientRect().top < vh * 0.4) sec = k;
    const stepTops = howEl.stepEls.map((s) => s.getBoundingClientRect().top + y);
    let step = 0; stepTops.forEach((top, i) => { if (top - y < vh * 0.55) step = i; });
    const prog = Math.max(0, Math.min(1, (y + vh * 0.55 - stepTops[0]) / Math.max(1, stepTops[3] - stepTops[0])));
    state.step = step; howEl.update(prog);
    if (setupEl.getBoundingClientRect().top < vh * 0.8) setupEl.reveal();
    if (sec !== state.sec) { state.sec = sec; header.setActive?.(sec); const dark = ["how", "tv", "try"].includes(sec); dots.querySelectorAll("button").forEach((b) => { b.classList.toggle("on", b.dataset.k === sec); b.classList.toggle("dk", dark); }); }
    mobCta.classList.toggle("in", y > heroEl.offsetHeight * 0.8); mobCta.classList.toggle("dk", ["how", "tv", "try"].includes(sec));
    tryEl.par(y);
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(track); };
  const onResize = () => { howEl.layout(); qrEl.layout(); wallEl.layout(); onScroll(); };
  addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onResize);
  cleanups.push(() => { removeEventListener("scroll", onScroll); removeEventListener("resize", onResize); });

  const page = h("div", { class: "site-page hv dhome" }, header, heroEl, viewingOptions(), tickerEl, howEl, qrEl, wallEl, tvEl, setupEl, pricingSummary(ctx), tryEl, siteFooter(ctx), dots, mobCta);
  page.cleanup = () => cleanups.forEach((f) => f());
  dots.querySelector('[data-k="hero"]')?.classList.add("on");
  requestAnimationFrame(() => { howEl.layout(); track(); });
  return page;
}

export { home };
