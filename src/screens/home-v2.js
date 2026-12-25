import { PAID_PLANS } from "../lib/pricing.js";
import { FRAME_IDS } from "../lib/frame-list.js";
import { h, icon } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { sitePhoto } from "../lib/site-photos.js";
import { marketingExperience } from "../lib/marketing-experience.js";
import { scrollMotion } from "../lib/scroll-motion.js";
import { homeSeo } from "../lib/seo-site.js";
import { roughMark } from "../lib/rough-notes.js";
import { classicHow } from "../lib/marketing-how-classic.js";
import { formatExplorer, coupleBenefits, marketingHeading, pen } from "../lib/marketing-sections.js";
import { everyOccasion } from "../lib/marketing-occasions.js";
import { siteHeader, siteFooter, pricingSummary, faqList } from "./marketing.js";
import "../styles/guides.css";
import "../styles/hero-art.css";
import { heroArt } from "../lib/hero-art.js";

// The hero's pictures (option C): seven objects around the headline and Dovi flying in, placed for a 1440 px wide window and, for
// smaller screens, two above the headline and three under the buttons (src/lib/hero-art.js, shared with Warkah Kad).
const HERO_ART = {
  items: [
    { src: "/brand/hero/qr-stand.webp", small: "/brand/hero/qr-stand-200.webp", priority: "high", wide: [5, 9, 210, -8], narrow: [5, "top", 4, 66] },
    { src: "/brand/hero/faq-bubble.webp", small: "/brand/hero/faq-bubble-200.webp", wide: [20, 7, 140, 6], narrow: [78, "top", 10, 60] },
    { src: "/brand/hero/guestbook.webp", wide: [80, 8, 210, 7] },
    { src: "/brand/hero/envelope.webp", small: "/brand/hero/envelope-200.webp", wide: [85, 38, 160, 5], narrow: [60, "bottom", 26, 70] },
    { src: "/brand/hero/polaroids.webp", small: "/brand/hero/polaroids-200.webp", wide: [3, 50, 200, 8], narrow: [4, "bottom", 30, 84] },
    { src: "/brand/hero/camera.webp", wide: [17, 79, 170, -4] },
    { src: "/brand/hero/lock.webp", wide: [57, 80, 140, -6] }
  ],
  dovi: { still: "/brand/mascot/dovi-terbang.webp", stillSmall: "/brand/mascot/dovi-terbang-200.webp", moving: "/brand/mascot/dovi-terbang-anim.webp", movingSmall: "/brand/mascot/dovi-terbang-anim-256.webp", wide: [75, 60, 290], narrow: [27, "bottom", 0, 128] }
};
import { guidesTeaser } from "../lib/guides-kit.js";
import { GUIDES, HOME_GUIDES, MASCOT } from "../lib/guides-content.js";

const COUPLE = "Aiman & Alyana";
// the camera frames a host can give guests ("none" and the host's own upload are not frames we made)
const CAMERA_FRAMES=FRAME_IDS.filter(f=>f!=="none"&&f!=="custom").length;
// the ways a guest can leave a memory
const SHARE_WAYS=["foto","nota suara","video","boomerang","photo strip","ucapan"];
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

/** The installable app for hosts (src/lib/pwa.js). Guests never need one, and the section says so first. */
function appSection(go) {
  const points = [
    ["plus", "Pasang terus dari pelayar", "Tidak perlu App Store atau Google Play. Log masuk, kemudian ikut arahan pemasangan di halaman Majlis saya."],
    ["bell", "Tahu bila ada yang menunggu", "Hidupkan notifikasi untuk dimaklumkan apabila kenangan menunggu kelulusan, paling kerap setiap 10 minit bagi setiap majlis."],
    ["lock", "Kekal peribadi pada skrin kunci", "Notifikasi memaparkan bilangan kenangan dan nama majlis sahaja, bukan nama atau ucapan tetamu."]
  ];
  const phone = h("div", { class: "mk-app-phone", role: "img", "aria-label": t("Contoh notifikasi pada telefon tuan rumah: 3 kenangan menunggu kelulusan") },
    h("p", { class: "mk-app-date" }, t("Sabtu, 20 Jun")), h("p", { class: "mk-app-time" }, "8:24"),
    h("div", { class: "mk-app-note" }, h("img", { src: "/pwa/icon-192.png", alt: "", width: 38, height: 38, loading: "lazy" }),
      h("div", {}, h("strong", {}, t("3 kenangan menunggu kelulusan")), h("span", {}, `${COUPLE} · ${t("Resepsi")}`))));
  return h("section", { class: "wk-ui mk-section mk-app dwrap", id: "aplikasi", "data-sec": "app" },
    marketingHeading("Aplikasi untuk tuan rumah", "Majlis anda di skrin utama.", "Pasang Warkah Kenang pada telefon anda untuk membuka majlis dan menyemak kiriman dengan cepat. Tetamu tetap tidak perlu memasang apa-apa.", "skrin utama"),
    h("div", { class: "mk-app-panel" }, h("div", { class: "mk-app-stage" }, phone),
      h("div", { class: "mk-app-copy" },
        h("ul", {}, ...points.map(([symbol, title, body]) => h("li", {}, h("span", { class: "mk-app-icon", "aria-hidden": "true" }, icon(symbol)), h("div", {}, h("h3", {}, t(title)), h("p", {}, t(body)))))),
        h("a", { class: "mk-button", href: "/app?intent=signin", onclick: (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go("/app?intent=signin"); } }, t("Log masuk untuk memasang")),
        h("p", { class: "mk-app-small" }, t("Pada iPhone, notifikasi memerlukan iOS 16.4 atau lebih baharu dan aplikasi yang sudah dipasang.")))));
}

// true once: the first time the home page is drawn in this visit, if the saved copy's hero is what is on screen now
let firstDraw = true;
const takeSavedHero = () => { const saved = firstDraw && Boolean(document.querySelector("#app .cs-hero.in")); firstDraw = false; return saved; };

function home(ctx) {
  const { go } = ctx, cleanups = [];
  // ================= the hero: centred type with photo "icons" in the line, then a window onto a real wall =================
  function hero() {
    // the headline in two lines; the pictures around it are option C's floating objects and Dovi (HERO_ART, src/lib/hero-art.js)
    const words = t("Setiap majlis, kenangan yang bermakna.").split(" ");
    const breakAfter = Math.ceil(words.length / 2) - 1;
    // the small first line says what this is in the words people search for ("buku tetamu digital"), inside the heading so it counts as one
    const h1 = h("h1", { class: "cs-hero-title" }, h("span", { class: "cs-hero-kicker" }, t("Buku tetamu digital & dinding kenangan QR")), words.flatMap((w, i) =>
      [h("span", { class: "cs-word", style: `--d:${i * 70}ms` }, w), " ", ...(i === breakAfter && words.length > 3 ? [h("br", { class: "cs-br" })] : [])]));
    const nav = (href) => (e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(href); };
    const art = heroArt(HERO_ART); cleanups.push(art.cleanup);
    const copy = h("div", { class: "cs-hero-copy ha-host" }, art, h1,
      h("p", { class: "cs-hero-lead" }, t("Untuk perkahwinan, hari jadi, rumah terbuka, majlis korporat dan banyak lagi. Tetamu imbas QR dan kongsi gambar, video, ucapan atau nota suara, semuanya di satu tempat.")),
      h("div", { class: "cs-hero-cta" },
        h("a", { class: "cs-btn cs-btn-primary", href: "/app", onclick: nav("/app") }, t("Cipta majlis percuma")),
        h("a", { class: "cs-btn cs-btn-soft", href: "/demo?event=suit-dress&welcome", target: "_blank", rel: "noopener" }, t("Cuba demo"), icon("arrow"))),
      h("p", { class: "cs-hero-note" }, h("a", { href: "/harga", onclick: nav("/harga") }, t("Majlis percuma · berbayar dari RM{price}", { price: PAID_PLANS[0].priceRM })), h("span", { "aria-hidden": "true" }, " · "), t("Tanpa aplikasi atau akaun tetamu.")));
    // The window: a sample wall as guests and the couple see it. Every picture is a real photo from the owner's packs.
    const card = (cls, ...kids) => h("div", { class: `cs-mem ${cls}` }, ...kids);
    const thumb = (slot, alt) => { const ph = sitePhoto(slot, 480); return h("img", { src: ph?.src, srcset: ph?.srcset, sizes: "(max-width: 760px) 45vw, 240px", alt: alt ?? ph?.alt ?? "", loading: "lazy", decoding: "async" }); };
    const print = (slot, name) => card("is-photo", h("figure", { class: "cs-print" }, thumb(slot)), h("p", { class: "cs-mem-by" }, name));
    const wave = h("span", { class: "cs-wave", "aria-hidden": "true" }, ...Array.from({ length: 28 }, (_, i) => h("i", { style: `--h:${[30, 55, 80, 45, 95, 60, 35, 70, 100, 50, 25, 65, 85, 40][i % 14]}%` })));
    const grid = h("div", { class: "cs-window-grid" },
      print("park-sitting", "Haziq"),
      card("is-wish", h("p", { class: "cs-wish" }, t("Semoga bahagia hingga ke Jannah. Terima kasih kerana menjemput kami.")), h("p", { class: "cs-mem-by" }, "Mak Long")),
      print("standing", "Aina"),
      card("is-video", h("figure", { class: "cs-print" }, thumb("pelamin-wide", ""), h("span", { class: "cs-play", "aria-hidden": "true" }, playGlyph())), h("p", { class: "cs-mem-by" }, "Danish")),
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
    // When the app starts over the build's saved copy of this page (scripts/prerender.mjs), the hero is already on screen: the new
    // one goes in already settled ("in" before it is drawn, so nothing fades in from clear). Replaying the entrance there made the
    // page's largest picture wait for the app to download and run (Largest Contentful Paint on phones went from ~4 s to ~7 s).
    if (takeSavedHero()) el.classList.add("in");
    else requestAnimationFrame(() => el.classList.add("in"));
    return el;
  }


  // the figures, as on Warkah Kad: four big gold numbers on a maroon band straight after the hero (owner's choice, 22 Dec 2026),
  // read from the frame list and the plans; 30 seconds is the four-tap send in "Cara guna"
  const plan=PAID_PLANS[0];
  const figures=h("section",{class:"mk-figures",id:"angka","data-sec":"figures","aria-label":t("Warkah Kenang dalam angka")},
    h("div",{class:"mk-figures-in"},...[[String(CAMERA_FRAMES),t("bingkai kamera untuk tetamu")],[String(SHARE_WAYS.length),t("cara tetamu berkongsi kenangan")],["30",t("saat untuk tetamu menghantar")],[`RM${plan.priceRM}`,t("Premium, sekali bayar")]]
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
  const final=h("section",{class:"wk-ui mk-section mk-final dwrap",id:"try","data-sec":"try"},marketingHeading("Cuba sendiri","Kenangan bermula dengan satu imbasan.","","satu imbasan"),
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
  // the final heading carries Warkah Kad's gold pen line under "satu imbasan" (marketingHeading's mark), not a rough underline
  // Warkah Kad's gold pen line under the end of the how-it-works heading
  const howH=steps.querySelector(".dh2"); if(howH){const text=howH.textContent,at=text.lastIndexOf(", "); if(at>=0)howH.replaceChildren(text.slice(0,at+2),pen(text.slice(at+2).replace(/\.$/,"")),text.endsWith(".")?".":"");}   // the words after the comma, in any language
  // pen marks: the free start is underlined in the hero; the launch price is circled and the reference price struck through
  cleanups.push(roughMark(heroEl.querySelector(".hv-priceline b"),{kind:"underline",padX:2,padY:2,width:1.8,delay:900}));
  pricing.querySelectorAll(".plan-card.featured .plan-price").forEach(p=>{cleanups.push(roughMark(p.querySelector("s"),{kind:"strike",color:"#8C2A20",padX:2,padY:0,width:1.8}));cleanups.push(roughMark(p.querySelector("strong"),{kind:"circle",padX:14,padY:10,width:1.4,delay:350}));});
  const header=siteHeader({...ctx,rerender},"home");
  const order=[["hero",heroEl],["figures",figures],["occasions",occasions.el],["how",steps],["experiences",experience.el],["formats",formats.el],["setup",benefits.el],["app",appSection(go)],["pricing",pricing],["pdpa",privacySection()],["panduan",guidesTeaser({go:ctx.go,items:HOME_GUIDES.map(slug=>GUIDES.find(g=>g.slug===slug)),mascot:MASCOT,sectionClass:"wk-ui mk-section dwrap"})],["faq",questions],["try",final]];
  const main=h("main",{class:"mk-home-main"},...order.map(([,el])=>el));
  const footer=siteFooter({...ctx,rerender});cleanups.push(()=>footer.cleanup?.());
  const page=h("div",{class:"site-page hv dhome wk-market mk-refresh wk-clean"},header,main,footer);
  homeSeo(page,t);   // title, description, share card and the data for search engines (src/lib/seo-site.js)
  // the scroll motion (src/lib/scroll-motion.js, shared with Warkah Kad): headings and panels rise in, rows of cards come in one
  // after another, the event-type preview drifts a little
  const stopMotion=scrollMotion(page,{
    blocks:".mk-section-heading, .dhead, .mk-sample-label, .mk-device-tabs, .mk-demo-link, .mk-format-tabs, .mk-format-panel, .mk-qr-intro, .mk-qr-explorer, .mk-qr-action-row, .mk-qr-host-footer, .mk-app-panel, .home-pricing > h2, .home-pricing > p, .home-pricing > .btn, .privacy-notice, .gd-teaser-head, .gd-all, .faq2, .mk-final > p, .mk-final-actions, .mk-occ-controls",
    groups:".mk-figures-in, .mk-devices, .plan-wrap, .privacy-grid, .mk-qr-host-benefits, .gd-grid",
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
