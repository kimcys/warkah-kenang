import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { sitePhoto } from "./site-photos.js";
import { reducedMotion } from "./motion.js";
import { qrDataUrl } from "./qr.js";

// "Cara ia berfungsi": the home page's earlier how-it-works section (a phone that follows the scroll through four steps),
// kept as it was before the marketing refresh. It owns its scroll tracking, so home-v2.js only mounts it.
const COUPLE = "Aiman & Alyana";
const photo = (slot) => sitePhoto(slot)?.src || "";
const bgOf = (slot, pos = "center") => `url(${photo(slot)}) ${pos}/cover`;
const wideNow = () => innerWidth >= 900;
const rm = () => reducedMotion();
const kicker = (text, color = "#5C4A3E") => h("span", { style: `display:flex;align-items:center;gap:8px;font:500 12px Jost;letter-spacing:.22em;text-transform:uppercase;color:${color}` }, h("span", { style: "width:28px;height:1px;background:#B98A3E" }), text);
const h2 = (text, extra = "") => h("span", { class: "dh2", style: extra }, text);

export function classicHow() {
  const cleanups = [];
  const state = { step: 0, frm: 0 };
  let root = null;
  qrDataUrl(`${location.origin}/demo`, { size: 480 }).then((u) => { root?.querySelectorAll("[data-qr]").forEach((n) => n.style.setProperty("--qr", `url("${u}")`)); }).catch(() => {});
  const qrBox = (size, extra = "", pct = "100%") => h("div", { "data-qr": "1", style: `position:relative;width:${size}px;height:${size}px;background:#FBF7F0 var(--qr) center/${pct} no-repeat;${extra}` });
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
    const s0 = scr(0, "", h("div", { style: `position:absolute;inset:-10px;background:${bgOf("cake")};filter:blur(3px) brightness(.55)` }),
      h("div", { style: "position:absolute;left:50%;top:120px;width:170px;margin-left:-85px;background:#FBF7F0;padding:14px 14px 12px;display:flex;flex-direction:column;align-items:center;gap:8px;transform:rotate(-3deg);box-shadow:0 20px 30px -16px rgba(0,0,0,.8)" },
        mk("span", "font:500 8px Jost;letter-spacing:.2em;text-transform:uppercase;color:#5C4A3E", t("Imbas · kongsi kenangan")), qrBox(120, "", "100%"), mk("span", "font:italic 500 15px 'Cormorant Garamond',serif;color:#6B2119", COUPLE)),
      mk("div", "position:absolute;left:46px;right:46px;top:96px;height:240px;border:2px solid #F5EDE0;clip-path:polygon(0 0,22% 0,22% 3px,3px 3px,3px 18%,0 18%,0 82%,3px 82%,3px calc(100% - 3px),22% calc(100% - 3px),22% 100%,78% 100%,78% calc(100% - 3px),calc(100% - 3px) calc(100% - 3px),calc(100% - 3px) 82%,100% 82%,100% 18%,calc(100% - 3px) 18%,calc(100% - 3px) 3px,78% 3px,78% 0,100% 0,100% 100%,0 100%)"),
      mk("div", "position:absolute;left:52px;right:52px;height:2px;background:#F5EDE0;box-shadow:0 0 12px rgba(245,237,224,.9);animation:wkSweep 2.4s ease-in-out infinite"),
      mk("div", "position:absolute;left:18px;right:18px;bottom:40px;height:48px;border-radius:24px;background:#F5EDE0;color:#2B1B18;display:flex;align-items:center;gap:8px;padding:0 16px;font-size:13px", icon("link"), "kenang.aimanhakimcy.com/demo"));
    const s1 = scr(1, "", mk("div", `position:absolute;inset:0 0 120px;background:${bgOf("park-standing", "center 35%")}`), mk("div", "position:absolute;inset:0 0 120px;background:#FFFFFF;animation:wkFlash 2.6s linear infinite"),
      mk("div", "position:absolute;left:12px;right:12px;top:14px;display:flex;justify-content:space-between", mk("span", "height:30px;padding:0 10px;border-radius:15px;background:rgba(22,15,13,.6);color:#F5EDE0;display:flex;align-items:center;gap:5px;font-size:11px", icon("camera"), t("Gambar")), mk("span", "height:30px;padding:0 10px;border-radius:15px;background:rgba(22,15,13,.6);color:#F5EDE0;display:flex;align-items:center;font-size:11px", `${t("Baki")} 7`)),
      mk("div", "position:absolute;left:0;right:0;bottom:0;height:120px;display:flex;align-items:center;justify-content:space-around;padding:0 24px", mk("span", `width:40px;height:40px;border-radius:9px;background:${bgOf("pelamin-wide")}`), mk("span", "width:66px;height:66px;border-radius:50%;border:3px solid #F5EDE0;display:flex;align-items:center;justify-content:center", mk("span", "width:52px;height:52px;border-radius:50%;background:#F5EDE0")), mk("span", "width:40px;height:40px;display:flex;align-items:center;justify-content:center;color:#F5EDE0", icon("undo"))));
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
  const el = how();
  root = el;
  let raf = 0;
  const track = () => {
    raf = 0;
    const y = scrollY, vh = innerHeight;
    const stepTops = el.stepEls.map((s) => s.getBoundingClientRect().top + y);
    let step = 0; stepTops.forEach((top, i) => { if (top - y < vh * 0.55) step = i; });
    const prog = Math.max(0, Math.min(1, (y + vh * 0.55 - stepTops[0]) / Math.max(1, stepTops[3] - stepTops[0])));
    state.step = step; el.update(prog);
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(track); };
  const onResize = () => { el.layout(); onScroll(); };
  addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onResize);
  cleanups.push(() => { cancelAnimationFrame(raf); removeEventListener("scroll", onScroll); removeEventListener("resize", onResize); });
  requestAnimationFrame(() => { el.layout(); track(); });
  return { el, cleanup: () => cleanups.forEach((f) => f()) };
}
