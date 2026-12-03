import { PAID_PLANS } from "../lib/pricing.js";
import { h, icon } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { setPageMeta } from "../lib/site.js";
import { sitePhoto } from "../lib/site-photos.js";
import { reducedMotion, inkLine, parallax } from "../lib/motion.js";
import { play } from "../lib/sound.js";
import { marketingExperience } from "../lib/marketing-experience.js";
import { marketingMotion } from "../lib/marketing-motion.js";
import { roughMark } from "../lib/rough-notes.js";
import { classicHow } from "../lib/marketing-how-classic.js";
import { formatExplorer, coupleBenefits, marketingHeading } from "../lib/marketing-sections.js";
import { everyOccasion } from "../lib/marketing-occasions.js";
import { siteHeader, siteFooter, pricingSummary, faqList } from "./marketing.js";

const COUPLE = "Aiman & Alyana";
const photo = slot => sitePhoto(slot)?.src || "";
const rm = () => reducedMotion();

function home(ctx) {
  const { go } = ctx, cleanups = [];
  setPageMeta("Warkah Kenang: dinding kenangan majlis anda", t("Untuk perkahwinan, hari jadi, rumah terbuka dan majlis korporat. Tetamu hantar gambar, video, ucapan dan nota suara melalui kod QR. Tanpa aplikasi. Mula percuma."));
  // ================= the letter hero =================
  function hero() {
    const words = t("Setiap majlis, kenangan yang bermakna.").split(" ");
    const h1 = h("h1", { class: "hv-h1 mk-hero-title" }, words.map((w, i) => h("span", { class: i === words.length - 1 ? "it" : "", style: `--d:${i * 90}ms` }, w + " ")));
    const ink = inkLine(220); ink.classList.add("gold");
    const copy = h("div", { class: "hv-copy wk-market-copy" },
      h("span", { class: "hv-kick" }, icon("seal"), t("Dinding kenangan majlis")), h1, ink,
      h("p", { class: "hv-lead" }, t("Untuk perkahwinan, hari jadi, rumah terbuka, majlis korporat dan banyak lagi. Tetamu imbas QR dan kongsi gambar, video, ucapan atau nota suara, semuanya di satu tempat.")),
      h("div", { class: "hv-cta" },
        h("a", { class: "hv-btn", href: "/app", onclick: (e) => { e.preventDefault(); go("/app"); } }, icon("plus"), t("Cipta majlis percuma")),
        h("a", { class: "hv-demo", href: "/demo?event=suit-dress&welcome", target: "_blank", rel: "noopener" }, icon("images"), t("Cuba demo"), " ↗"),
        h("a", { class: "hv-priceline", href: "/harga", onclick: (e) => { e.preventDefault(); go("/harga"); } }, h("b", {}, t("Majlis percuma · berbayar dari RM{price}", { price: PAID_PLANS[0].priceRM })), h("span", {}, t("Lihat harga"), icon("arrow")))),
      h("p", { class: "mk-hero-reassurance" }, t("Tanpa aplikasi atau akaun tetamu. Demo tanpa pendaftaran.")));
    // the panel: a closed envelope with the wax seal (tap it, or drag it). It breaks, the card rises, and the photo grows to fill the panel.
    const panel = h("div", { class: "hv-panel", "data-hs": "0" });
    const heroPhoto = sitePhoto("cake");
    const photoBg = h("div", { class: "hv-photo-bg" }, h("img", { ...heroPhoto, alt: "", sizes: "(max-width: 899px) 100vw, 50vw", loading: "eager", fetchpriority: "high", draggable: "false" }));
    const halves = ["l", "r"].map((s) => h("span", { class: `hv-half ${s}` }, h("img", { src: "/brand/seal-w.webp", alt: "", draggable: "false" })));
    const seal = h("button", { class: "hv-seal", type: "button", "aria-label": t("Buka warkah") }, h("i", { class: "pulse" }), ...halves);
    const cardPh = h("div", { class: "hv-cardph" }, h("img", { src: photo("cake"), alt: "" }));
    const env = h("div", { class: "hv-env" }, h("div", { class: "sh" }), h("div", { class: "bk" }), h("div", { class: "cd" }, cardPh, h("div", { class: "cp" }, COUPLE)), h("div", { class: "fr" }), h("div", { class: "fl" }, h("i", { class: "f" }), h("i", { class: "b" })), seal);
    const shot = h("div", { class: "hv-photo" }, photoBg, h("div", { class: "hv-photo-shade" }), h("div", { class: "hv-photo-cap" }, h("span", {}, COUPLE), h("small", {}, t("Gambar: majlis Aiman & Alyana"))));
    const float2 = h("div", { class: "hv-float b paper-float b" }, h("span", {}, t("Semoga berkekalan.")));
    const hint = h("div", { class: "hv-hint wk-market-open-controls" }, h("span", {}, icon("swipe"), t("Ketik atau seret meterai")));
    panel.append(float2, env, shot, hint);
    let timers = [];
    const clip = () => { const p = panel.getBoundingClientRect(); const c = cardPh.getBoundingClientRect(); panel.style.setProperty("--clip", `${Math.max(0, c.top - p.top)}px ${Math.max(0, p.right - c.right)}px ${Math.max(0, p.bottom - c.bottom)}px ${Math.max(0, c.left - p.left)}px`); };
    function open(skip = false) {
      if (skip) { timers.forEach(clearTimeout); timers = []; hint.removeAttribute("data-opening"); clip(); panel.dataset.hs = "5"; return; }
      if (panel.dataset.hs !== "0") return;
      timers.forEach(clearTimeout); timers = [];
      if (skip || rm()) { clip(); panel.dataset.hs = "5"; return; }
      play("thump"); try { navigator.vibrate?.([14, 30, 24]); } catch { /* not every phone */ }
      [[0, 1], [420, 2], [950, 3], [1500, 4], [2300, 5]].forEach(([ms, s]) => timers.push(setTimeout(() => { if (s === 4) clip(); hint.toggleAttribute("data-opening", s < 5); panel.dataset.hs = String(s); }, ms)));
    }
    let d0 = null;
    seal.addEventListener("pointerdown", (e) => { d0 = { x: e.clientX, y: e.clientY }; try { seal.setPointerCapture(e.pointerId); } catch { /* ignore */ } });
    seal.addEventListener("pointermove", (e) => { if (!d0) return; const dx = e.clientX - d0.x; const dy = e.clientY - d0.y; if (Math.hypot(dx, dy) > 46) { d0 = null; seal.style.transform = ""; open(); } else seal.style.transform = `translate(${dx * 0.6}px,${dy * 0.6}px)`; });
    seal.addEventListener("pointerup", () => { if (!d0) return; const moved = seal.style.transform; d0 = null; seal.style.transform = ""; if (!moved) open(); });
    seal.addEventListener("pointercancel", () => { d0 = null; seal.style.transform = ""; });
    seal.addEventListener("click", (e) => { if (e.detail === 0) open(); });
    const el = h("section", { class: "hv-hero", "data-sec": "hero", id: "hero" }, copy, panel);
    el.openNow = () => open(true); // used to keep the letter open across a language/size re-render
    requestAnimationFrame(() => { el.classList.add("in"); ink.classList.add("in"); });
    if (!rm()) timers.push(setTimeout(() => open(), 2600)); else panel.dataset.hs = "5";
    const stopPar = parallax(panel, [[photoBg, 24]]);
    cleanups.push(() => { timers.forEach(clearTimeout); stopPar(); });
    return el;
  }


  const heroEl=hero(), how=classicHow(),steps=how.el, experience=marketingExperience(), formats=formatExplorer(), benefits=coupleBenefits(ctx), occasions=everyOccasion();
  cleanups.push(how.cleanup,experience.cleanup,formats.cleanup,benefits.cleanup,occasions.cleanup);
  const pricing=pricingSummary(ctx);pricing.id="pricing";pricing.dataset.sec="pricing";
  const faq=faqList({compact:true});cleanups.push(()=>faq.cleanup?.());
  const questions=h("section",{class:"wk-ui mk-section mk-faq dwrap",id:"faq","data-sec":"faq"},marketingHeading("Sebelum anda bermula","Soalan lazim"),faq);
  const final=h("section",{class:"wk-ui mk-section mk-final dwrap",id:"try","data-sec":"try"},marketingHeading("Cuba sendiri","Kenangan bermula dengan satu imbasan."),
    h("p",{},t("Buka demo sebagai tetamu, atau cipta majlis anda sendiri.")),
    h("div",{class:"mk-final-actions"},h("a",{class:"mk-button mk-primary",href:"/app",onclick:e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();go("/app");}},t("Cipta majlis percuma")),
      h("a",{class:"mk-button",href:"/demo?event=suit-dress&welcome",target:"_blank",rel:"noopener"},t("Cuba demo")," ↗")));
  const rerender=async()=>{
    const y=scrollY,focus=document.activeElement?.textContent,opened=heroEl.querySelector(".hv-panel")?.dataset.hs==="5";
    const anchor=order.map(([,el])=>el).find(el=>el.getBoundingClientRect().bottom>120);
    const offset=anchor?-anchor.getBoundingClientRect().top:0;
    await ctx.rerender();
    requestAnimationFrame(()=>{if(location.pathname!=="/")return;if(opened)document.querySelector(".hv-hero")?.openNow?.();
      const target=anchor?document.getElementById(anchor.id):null;
      window.scrollTo(0,target?target.getBoundingClientRect().top+scrollY+Math.min(offset,target.offsetHeight-120):y);
      [...document.querySelectorAll(".site-head button")].find(b=>b.textContent===focus)?.focus({preventScroll:true});});
  };
  // pen marks on two headlines: the four-tap promise and the closing line
  const finalH=final.querySelector("h2"); if(finalH){const inner=h("span",{},finalH.textContent);finalH.replaceChildren(inner);cleanups.push(roughMark(inner,{kind:"underline",padX:2,padY:2,width:2,seed:3}));}
  const howH=steps.querySelector(".dh2"); if(howH){const inner=h("span",{},howH.textContent);howH.replaceChildren(inner);cleanups.push(roughMark(inner,{kind:"underline",padX:2,padY:2,width:2,seed:5}));}
  // pen marks: the free start is underlined in the hero; the launch price is circled and the reference price struck through
  cleanups.push(roughMark(heroEl.querySelector(".hv-priceline b"),{kind:"underline",padX:2,padY:2,width:1.8,delay:900}));
  pricing.querySelectorAll(".plan-card.featured .plan-price").forEach(p=>{cleanups.push(roughMark(p.querySelector("s"),{kind:"strike",color:"#8C2A20",padX:2,padY:0,width:1.8}));cleanups.push(roughMark(p.querySelector("strong"),{kind:"circle",padX:14,padY:10,width:1.4,delay:350}));});
  const header=siteHeader({...ctx,rerender},"home");
  const order=[["hero",heroEl],["occasions",occasions.el],["how",steps],["experiences",experience.el],["formats",formats.el],["setup",benefits.el],["pricing",pricing],["faq",questions],["try",final]];
  const revealMotion=marketingMotion();revealMotion.observe(order.filter(([id])=>id!=="hero").map(([,el])=>el));cleanups.push(()=>revealMotion.dispose());
  const main=h("main",{class:"mk-home-main"},...order.map(([,el])=>el));
  const footer=siteFooter({...ctx,rerender});cleanups.push(()=>footer.cleanup?.());
  const page=h("div",{class:"site-page hv dhome wk-market mk-refresh"},header,main,footer);
  let raf=0,disposed=false;
  const track=()=>{raf=0;let active="hero";for(const[key,el]of order)if(el.getBoundingClientRect().top<innerHeight*.4)active=key;header.setActive?.(active==="experiences"?experience.panel:active);};
  const scroll=()=>{if(!raf)raf=requestAnimationFrame(track);};
  const surface=id=>{if(id==="wall"||id==="tv"){experience.select(id);scroll();}};
  const hash=()=>{const id=location.hash.slice(1);surface(id);const target=id==="wall"||id==="tv"?experience.el:page.querySelector(`#${CSS.escape(id)}`);if(target)target.scrollIntoView({behavior:"auto",block:"start"});};
  // Alias anchors keep old deep links and cross-page links valid. Their state is local.
  experience.el.prepend(h("span",{id:"wall",class:"mk-anchor","aria-hidden":"true"}),h("span",{id:"tv",class:"mk-anchor","aria-hidden":"true"}));
  const requestSurface=e=>surface(e.detail);
  experience.el.addEventListener("click",scroll);
  addEventListener("warkah:marketing-surface",requestSurface);addEventListener("hashchange",hash);addEventListener("scroll",scroll,{passive:true});
  requestAnimationFrame(()=>{if(!disposed){if(location.hash)hash();track();}});
  page.cleanup=()=>{disposed=true;header.cleanup?.();cancelAnimationFrame(raf);removeEventListener("scroll",scroll);removeEventListener("hashchange",hash);removeEventListener("warkah:marketing-surface",requestSurface);cleanups.forEach(fn=>fn());};
  return page;
}
export { home };
