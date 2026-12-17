import { PAID_PLANS } from "../lib/pricing.js";
import { h, icon } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { SITE_SLOTS, sitePhoto } from "../lib/site-photos.js";
import { marketingExperience } from "../lib/marketing-experience.js";
import { scrollMotion } from "../lib/scroll-motion.js";
import { homeSeo } from "../lib/seo-site.js";
import { roughMark } from "../lib/rough-notes.js";
import { classicHow } from "../lib/marketing-how-classic.js";
import { formatExplorer, coupleBenefits, marketingHeading } from "../lib/marketing-sections.js";
import { everyOccasion } from "../lib/marketing-occasions.js";
import { siteHeader, siteFooter, pricingSummary, faqList } from "./marketing.js";

const COUPLE = "Aiman & Alyana";
const photo = slot => sitePhoto(slot)?.src || "";
// A filled play triangle (the icon set has none): used on the sample video and voice note in the hero window.
const playGlyph = () => { const s = document.createElement("span"); s.className = "cs-glyph"; s.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>'; return s; };

function privacySection() {
  const safeguards = [
    ["frame", "Pengasingan data", "Setiap majlis mempunyai galeri sendiri. Penganjur majlis lain tidak boleh mengakses kiriman peribadi anda."],
    ["lock", "Penyulitan data", "Cloudflare menyulitkan rekod majlis, foto dan video yang disimpan pada pelayannya."],
    ["hide", "Paparan terhad", "Sebahagian alamat e-mel anda disembunyikan dalam senarai majlis pentadbir."],
    ["user", "Pengesahan dua langkah", "Pentadbir Warkah perlu memasukkan kod e-mel dan kod aplikasi pengesah untuk log masuk."],
    ["clock", "Log audit", "Kami merekodkan aktiviti seperti log masuk dan perubahan tetapan majlis untuk menyiasat isu keselamatan."],
    ["place", "Lokasi data", "Penyedia perkhidmatan kami mungkin menyimpan atau memproses data anda di luar Malaysia."],
    ["seal", "Hak anda di bawah PDPA", "Anda boleh menghubungi kami untuk meminta akses kepada data peribadi anda atau membetulkannya."]
  ];
  return h("section", { class: "wk-ui mk-section dwrap", id: "pdpa", "data-sec": "pdpa", "aria-label": t("Keselamatan data") },
    marketingHeading("Keselamatan data", "Cara kami menjaga privasi anda.", "Warkah Kenang komited untuk mematuhi Akta Perlindungan Data Peribadi 2010 (PDPA) Malaysia."),
    h("div", { class: "privacy-grid" }, ...safeguards.map(([symbol, title, body]) =>
      h("article", {}, h("span", { class: "privacy-icon", "aria-hidden": "true" }, icon(symbol)),
        h("h3", {}, t(title)), h("p", {}, t(body))))),
    h("a", { class: "privacy-notice", href: "/privasi" }, t("Baca Notis Privasi"), icon("arrow")));
}

function home(ctx) {
  const { go } = ctx, cleanups = [];
  /**
   * The headline's photo tiles change, one at a time, to other photos of the site (mobbin.com's hero): the next tile in turn every
   * 1.6 s, the new photo popping in over the old. Pauses while the page is hidden or the hero is off screen; still for reduced motion.
   */
  function rotateTiles(els, shown) {
    if (!els.length || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pool = SITE_SLOTS.filter((s) => !shown.includes(s) && sitePhoto(s));
    if (!pool.length) return;
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const now = shown.slice(0, els.length);
    let turn = 0, next = 0, visible = true;
    const io = "IntersectionObserver" in window ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }) : null;
    io?.observe(els[0]);
    const timer = setInterval(() => {
      if (!els[0].isConnected) { clearInterval(timer); io?.disconnect(); return; }
      if (document.hidden || !visible) return;
      const k = turn % els.length, el = els[k];
      const slot = pool[next % pool.length];
      pool[next % pool.length] = now[k]; now[k] = slot;
      turn++; next++;
      const ph = sitePhoto(slot);
      const img = h("img", { src: ph.src, srcset: ph.srcset, sizes: "80px", alt: "", draggable: "false", class: "cs-tile-in" });
      const old = el.querySelector("img");
      const show = () => { el.append(img); el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); setTimeout(() => { old?.remove(); img.classList.remove("cs-tile-in"); }, 520); };
      if (img.complete) show(); else { img.addEventListener("load", show, { once: true }); img.addEventListener("error", () => img.remove(), { once: true }); }
    }, 1600);
    cleanups.push(() => { clearInterval(timer); io?.disconnect(); });
  }

  // ================= the hero: centred type with photo "icons" in the line, then a window onto a real wall =================
  function hero() {
    // Photo tiles sit between words, the way an app icon sits in a sentence. They go after words 1, 3 and 5 (fewer on short translations).
    const words = t("Setiap majlis, kenangan yang bermakna.").split(" ");
    const tiles = ["cake", "sofa-kiss", "park-standing"];
    const at = new Map([[0, 0], [2, 1], [4, 2]].filter(([i]) => i < words.length - 1));
    // the small first line says what this is in the words people search for ("buku tetamu digital"), inside the heading so it counts as one
    const h1 = h("h1", { class: "cs-hero-title" }, h("span", { class: "cs-hero-kicker" }, t("Buku tetamu digital & dinding kenangan QR")), words.flatMap((w, i) => {
      const word = h("span", { class: "cs-word", style: `--d:${i * 70}ms` }, w);
      const br = i === 1 && words.length > 3 ? [h("br", { class: "cs-br" })] : [];
      if (!at.has(i)) return [word, " ", ...br];
      const ph = sitePhoto(tiles[at.get(i)]);
      return [word, " ", h("span", { class: "cs-tile", style: `--d:${i * 70 + 120}ms`, "aria-hidden": "true" }, h("img", { src: ph?.src, srcset: ph?.srcset, sizes: "80px", alt: "", loading: "eager", draggable: "false" })), " "];
    }));
    rotateTiles([...h1.querySelectorAll(".cs-tile")], tiles);
    const nav = (href) => (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(href); };
    const copy = h("div", { class: "cs-hero-copy" }, h1,
      h("p", { class: "cs-hero-lead" }, t("Untuk perkahwinan, hari jadi, rumah terbuka, majlis korporat dan banyak lagi. Tetamu imbas QR dan kongsi gambar, video, ucapan atau nota suara, semuanya di satu tempat.")),
      h("div", { class: "cs-hero-cta" },
        h("a", { class: "cs-btn cs-btn-primary", href: "/app", onclick: nav("/app") }, t("Cipta majlis percuma")),
        h("a", { class: "cs-btn cs-btn-soft", href: "/demo?event=suit-dress&welcome", target: "_blank", rel: "noopener" }, t("Cuba demo"), icon("arrow"))),
      h("p", { class: "cs-hero-note" }, h("a", { href: "/harga", onclick: nav("/harga") }, t("Majlis percuma · berbayar dari RM{price}", { price: PAID_PLANS[0].priceRM })), h("span", { "aria-hidden": "true" }, " · "), t("Tanpa aplikasi atau akaun tetamu.")));
    // The window: a sample wall as guests and the couple see it. Every picture is a real photo from the owner's packs.
    const card = (cls, ...kids) => h("div", { class: `cs-mem ${cls}` }, ...kids);
    const print = (slot, name) => { const ph = sitePhoto(slot); return card("is-photo", h("figure", { class: "cs-print" }, h("img", { src: ph?.src, srcset: ph?.srcset, sizes: "(max-width: 760px) 45vw, 240px", alt: ph?.alt || "", loading: "lazy" })), h("p", { class: "cs-mem-by" }, name)); };
    const wave = h("span", { class: "cs-wave", "aria-hidden": "true" }, ...Array.from({ length: 28 }, (_, i) => h("i", { style: `--h:${[30, 55, 80, 45, 95, 60, 35, 70, 100, 50, 25, 65, 85, 40][i % 14]}%` })));
    const grid = h("div", { class: "cs-window-grid" },
      print("park-sitting", "Haziq"),
      card("is-wish", h("p", { class: "cs-wish" }, t("Semoga bahagia hingga ke Jannah. Terima kasih kerana menjemput kami.")), h("p", { class: "cs-mem-by" }, "Mak Long")),
      print("standing", "Aina"),
      card("is-video", h("figure", { class: "cs-print" }, h("img", { src: photo("pelamin-wide"), alt: "", loading: "lazy" }), h("span", { class: "cs-play", "aria-hidden": "true" }, playGlyph())), h("p", { class: "cs-mem-by" }, "Danish")),
      card("is-voice", h("span", { class: "cs-voice-btn", "aria-hidden": "true" }, playGlyph()), wave, h("p", { class: "cs-mem-by" }, t("Nota suara"), " · 0:24 · Pak Su")),
      print("hands-stage", "Farah"),
      print("bw-steps", "Syafiq"),
      card("is-wish", h("p", { class: "cs-wish" }, t("Tahniah! Majlis paling indah tahun ini.")), h("p", { class: "cs-mem-by" }, "Kak Yan")));
    const windowEl = h("div", { class: "cs-window", "aria-label": t("Contoh dinding kenangan"), role: "img" },
      h("div", { class: "cs-window-bar" },
        h("span", { class: "cs-window-name" }, h("img", { src: "/brand/seal-w.webp", alt: "", width: "22", height: "22" }), COUPLE),
        h("span", { class: "cs-window-tabs" }, ...["Semua", "Foto", "Ucapan", "Video", "Suara"].map((x, i) => h("span", { class: i ? "" : "on" }, t(x)))),
        h("span", { class: "cs-window-pill" }, playGlyph(), t("Tayangan slaid"))),
      grid);
    const el = h("section", { class: "cs-hero", "data-sec": "hero", id: "hero" }, copy, h("div", { class: "cs-window-wrap" }, windowEl));
    requestAnimationFrame(() => el.classList.add("in"));
    return el;
  }


  // the figures, as on Warkah Kad: four big gold numbers on a maroon band straight after the hero, all read from the plans
  const plan=PAID_PLANS[0];
  const figures=h("section",{class:"mk-figures",id:"angka","data-sec":"figures","aria-label":t("Warkah Kenang dalam angka")},
    h("div",{class:"mk-figures-in"},...[["RM0",t("untuk bermula, satu majlis")],[`RM${plan.priceRM}`,t("Premium, sekali bayar")],[String(plan.days),t("hari dinding dibuka selepas majlis")],["0",t("aplikasi untuk dimuat turun tetamu")]]
      .map(([n,label])=>h("p",{},h("strong",{},n),h("span",{},label)))));
  // the numbers count up once, the first time the band is on screen, as on Warkah Kad; still for reduced motion
  {
    const counters=[...figures.querySelectorAll("strong")].map(el=>{const m=el.textContent.match(/^(\D*)(\d+)$/);return m?{el,prefix:m[1],n:+m[2]}:null;}).filter(Boolean);
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches&&window.IntersectionObserver){
      const paint=x=>counters.forEach(({el,prefix,n})=>{el.textContent=prefix+Math.round(x*n);});
      paint(0);
      const io=new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)return;io.disconnect();const start=performance.now();
        const tick=now=>{const x=Math.max(0,Math.min(1,(now-start)/1300));paint(1-(1-x)**3);if(x<1&&figures.isConnected)requestAnimationFrame(tick);};requestAnimationFrame(tick);});
      io.observe(figures);cleanups.push(()=>io.disconnect());
    }
  }
  const heroEl=hero(), how=classicHow(),steps=how.el, experience=marketingExperience(), formats=formatExplorer(), benefits=coupleBenefits(ctx), occasions=everyOccasion();
  cleanups.push(how.cleanup,experience.cleanup,formats.cleanup,benefits.cleanup,occasions.cleanup);
  const pricing=pricingSummary(ctx);pricing.id="pricing";pricing.dataset.sec="pricing";
  const faq=faqList({compact:true});cleanups.push(()=>faq.cleanup?.());
  const questions=h("section",{class:"wk-ui mk-section mk-faq dwrap",id:"faq","data-sec":"faq"},marketingHeading("Soalan lazim","Sebelum anda bermula."),faq);
  const final=h("section",{class:"wk-ui mk-section mk-final dwrap",id:"try","data-sec":"try"},marketingHeading("Cuba sendiri","Kenangan bermula dengan satu imbasan."),
    h("p",{},t("Buka demo sebagai tetamu, atau cipta majlis anda sendiri.")),
    h("div",{class:"mk-final-actions"},h("a",{class:"mk-button mk-primary",href:"/app",onclick:e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();go("/app");}},t("Cipta majlis percuma")),
      h("a",{class:"mk-button",href:"/demo?event=suit-dress&welcome",target:"_blank",rel:"noopener"},t("Cuba demo")," ↗")));
  const rerender=async()=>{
    const y=scrollY,focus=document.activeElement?.textContent;
    const anchor=order.map(([,el])=>el).find(el=>el.getBoundingClientRect().bottom>120);
    const offset=anchor?-anchor.getBoundingClientRect().top:0;
    await ctx.rerender();
    requestAnimationFrame(()=>{if(location.pathname!=="/")return;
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
  const order=[["hero",heroEl],["figures",figures],["occasions",occasions.el],["how",steps],["experiences",experience.el],["formats",formats.el],["setup",benefits.el],["pricing",pricing],["pdpa",privacySection()],["faq",questions],["try",final]];
  const main=h("main",{class:"mk-home-main"},...order.map(([,el])=>el));
  const footer=siteFooter({...ctx,rerender});cleanups.push(()=>footer.cleanup?.());
  const page=h("div",{class:"site-page hv dhome wk-market mk-refresh wk-clean"},header,main,footer);
  homeSeo(page,t);   // title, description, share card and the data for search engines (src/lib/seo-site.js)
  // the scroll motion (src/lib/scroll-motion.js, shared with Warkah Kad): headings and panels rise in, rows of cards come in one
  // after another, the event-type preview drifts a little
  const stopMotion=scrollMotion(page,{
    blocks:".mk-section-heading, .dhead, .mk-sample-label, .mk-device-tabs, .mk-demo-link, .mk-format-tabs, .mk-format-panel, .mk-qr-intro, .mk-qr-explorer, .mk-qr-action-row, .mk-qr-host-footer, .home-pricing > h2, .home-pricing > p, .home-pricing > .btn, .privacy-notice, .faq2, .mk-final > p, .mk-final-actions, .mk-occ-controls",
    groups:".mk-figures-in, .mk-devices, .plan-wrap, .privacy-grid, .mk-qr-host-benefits",
    drift:".mk-format-preview"
  });cleanups.push(stopMotion);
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
