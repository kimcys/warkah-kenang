import { h } from "./dom.js";
import { t } from "./i18n.js";
import { memoryCard } from "./memory-card.js";
import { openMemoryViewer } from "./memory-viewer.js";
import { sitePhoto } from "./site-photos.js";
import { marketingPreviewState, VENUE_LAYOUTS, VENUE_SECONDS, captionExcerpt, nextSample, canPlayVenue } from "./marketing-demo.js";
import { marketingMotion } from "./marketing-motion.js";

export const marketingSampleEvent = () => ({ couple: { first: "Aiman", second: "Alyana" }, name: t("Majlis contoh"), settings: {} });
export const marketingSamples = () => [
  { id: "market-smile", slot: "pelamin-wide", name: "Mak Long", message: t("Senyuman paling bahagia hari ini.") },
  { id: "market-family", slot: "sofa-kiss", name: "Danish", message: t("Manisnya hari ini. Semoga bahagia selalu, Aiman & Alyana! Terima kasih kerana mengumpulkan keluarga dan sahabat. Semoga setiap gambar mengingatkan kita kepada gelak tawa dan kasih sayang yang dikongsi bersama.") },
  { id: "market-steps", slot: "bw-steps", name: "Aina", message: t("Langkah pertama menuju kenangan seumur hidup.") }
].map(m => ({ ...m, type: "photo", frame: "polaroid", sample: true, mediaUrl: sitePhoto(m.slot).src }));

/** Shared real frame presentation, with concise photo descriptions and responsive crops.
 * Compact marketing surfaces omit repeated event/type chrome; the full viewer keeps it.
 */
export function marketingCard(memory, { event = marketingSampleEvent(), compact = false, imageOnly = false, viewer = false, mediaOptions = {} } = {}) {
  const card = memoryCard(memory, { ...mediaOptions, event, imageAlt: memory.alt || sitePhoto(memory.slot)?.alt || t("Kenangan contoh") });
  if (compact) card.el.querySelector(".wk-memory-kind")?.remove();
  if (compact) card.el.querySelector(".wk-memory-identity")?.remove();
  if (imageOnly) for (const cls of [".wk-memory-sender", ".wk-memory-caption", ".wk-memory-info", ".wk-memory-status"]) card.el.querySelector(cls)?.remove();
  const img = card.el.querySelector(".wk-memory-viewport > img");
  if (img) {
    const photo = sitePhoto(memory.slot);
    if (photo) {
      img.srcset = photo.srcset;
      img.sizes = viewer ? "(max-width: 760px) calc(100vw - 48px), min(960px, calc(100vw - 96px))" : "(max-width: 760px) 80vw, 320px";
      img.width = photo.width; img.height = photo.height;
    }
    img.loading = "lazy";
  }
  return card;
}

/** Marketing illustration only. Never writes events, memories, reactions or receipts. */
export function marketingExperience({ state = marketingPreviewState } = {}) {
  const event = marketingSampleEvent(), samples = marketingSamples();
  const mobile = matchMedia("(max-width: 760px)");
  const motion=marketingMotion();
  let playing = false, visible = false, disposed = false, timer = 0, viewer = null, galleryCard, tvCards = [];
  const counter = h("span", { class: "mk-counter", role: "status", "aria-live": "polite" });
  const gallery = h("div", { class: "mk-gallery-card", tabindex: "0", "aria-label": t("Contoh galeri manual"), onkeydown: e => { if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();move(e.key==="ArrowLeft"?-1:1);} } });
  const excerpt = h("small", { class: "mk-excerpt" }, t("Petikan kapsyen · buka kenangan untuk teks penuh."));
  const tvImages = h("div", { class: "mk-tv-images" }), tvCaption = h("p"), tvSender = h("span");
  const screen = h("div", { class: "mk-tv-stage", "data-layout": state.layout }, tvImages, h("div", { class: "mk-tv-caption" }, tvCaption, tvSender));
  const play = h("button", { class: "mk-button mk-primary", type: "button", "aria-pressed": "false", onclick: () => { playing = !playing; syncPlay(); schedule(); } });
  function syncPlay() { play.textContent = t(playing ? "Henti" : "Main"); play.setAttribute("aria-pressed", String(playing)); screen.dataset.playing = String(playing); }
  function stop() { playing = false; clearTimeout(timer); syncPlay(); }
  function schedule() {
    clearTimeout(timer);
    if (!disposed && canPlayVenue({ playing, visible, hidden: document.hidden, mobile: mobile.matches, panel: state.panel, viewerOpen: !!viewer }))
      timer = setTimeout(() => { state.tvIndex = nextSample(state.tvIndex, 1, samples.length); paintTV(); schedule(); }, state.seconds * 1000);
  }
  function paintGallery() {
    galleryCard?.dispose();
    const shown = captionExcerpt(samples[state.index].message);
    galleryCard = marketingCard({ ...samples[state.index], message: shown.text }, { event, compact: true });
    gallery.replaceChildren(galleryCard.el); excerpt.hidden = !shown.excerpt;
    counter.textContent = `${state.index + 1} / ${samples.length}`;
  }
  function paintTV() {
    tvCards.forEach(c => c.dispose());
    const list = state.layout === "satu" ? [samples[state.tvIndex]] : samples.map((_, i) => samples[(state.tvIndex + i) % samples.length]);
    tvCards = list.map(m => marketingCard(m, { event, compact: true, imageOnly: true }));
    tvImages.replaceChildren(...tvCards.map(c => c.el)); screen.dataset.layout = state.layout;
    tvCaption.textContent = captionExcerpt(samples[state.tvIndex].message).text;
    tvCaption.dataset.excerpt = String(captionExcerpt(samples[state.tvIndex].message).excerpt);
    tvSender.textContent = `${samples[state.tvIndex].name}${captionExcerpt(samples[state.tvIndex].message).excerpt ? " · " + t("Petikan kapsyen") : ""}`;
  }
  function reserveStage() {
    const stage=phonePanel.parentElement;
    if(mobile.matches && stage)stage.style.minHeight=`${Math.ceil(stage.getBoundingClientRect().height)}px`;
  }
  function move(dir) { reserveStage(); state.index = nextSample(state.index, dir, samples.length); paintGallery(); motion.change(gallery); }
  const open = h("button", { class: "mk-button mk-open", type: "button", onclick: () => openFull(state.index) }, t("Buka kenangan"));
  function openFull(index) {
    stop();
    viewer = openMemoryViewer({ list: samples, start: index, sample: true, event, renderCard: m => marketingCard(m, { event, viewer: true }),
      describe: () => t("Contoh sahaja · tiada kiriman sebenar"), onChange: (_, at) => { state.index = at; paintGallery(); }, onClose: () => { viewer = null; } });
  }
  const arrows = h("div", { class: "mk-manual", role: "group", "aria-label": t("Contoh galeri manual") },
    h("button", { class: "mk-button mk-arrow", type: "button", "aria-label": t("Sebelum"), onclick: () => move(-1) }, "←"), counter,
    h("button", { class: "mk-button mk-arrow", type: "button", "aria-label": t("Seterusnya"), onclick: () => move(1) }, "→"));
  let gesture;
  gallery.addEventListener("pointerdown", e => { gesture = { x: e.clientX, y: e.clientY }; });
  gallery.addEventListener("pointerup", e => { if (!gesture) return; const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y; gesture=null; if(Math.abs(dx)>60 && Math.abs(dx)>Math.abs(dy)*1.5)move(dx<0?1:-1); });
  gallery.addEventListener("pointercancel", () => { gesture=null; });
  const phonePanel = h("article", { class: "mk-device-panel mk-phone-panel", id: "market-wall-panel", role: "tabpanel", "aria-labelledby": "market-wall-tab" },
    h("div", { class: "mk-device-heading" }, h("h3", {}, t("Telefon tetamu")), h("p", {}, t("Leret gambar, baca kapsyen dan kongsi reaksi."))),
    h("div", { class: "mk-phone" }, h("div", { class: "mk-phone-speaker", "aria-hidden": "true" }), h("p", { class: "mk-device-identity" }, "Aiman & Alyana"), gallery, excerpt, arrows, open),
    h("button", { class: "mk-text-action", type: "button", onclick: () => { state.tvIndex=state.index; paintTV(); select("tv",true); if(mobile.matches)tabs[1].focus(); else motion.change(screen); } }, t("Lihat pada skrin"), " →"));
  const layout = h("select", { class: "mk-select", onchange: e => { state.layout=e.target.value; paintTV(); motion.change(screen); } }, VENUE_LAYOUTS.map(([id,label]) => h("option", { value: id, selected: id===state.layout }, t(label))));
  const timing = h("select", { class: "mk-select", onchange: e => { state.seconds=Number(e.target.value); schedule(); } }, VENUE_SECONDS.map(n=>h("option", {value:n,selected:n===state.seconds},t("{n} saat",{n}))));
  const options = h("details", { class: "mk-options", open: state.options, ontoggle: e => { state.options=e.target.open; } }, h("summary", {}, t("Pilihan paparan")),
    h("div", { class: "mk-option-fields" }, h("label", {}, t("Susun atur demo skrin"), layout), h("label", {}, t("Tempoh demo skrin"), timing)),
    h("p", {}, t("Pilihan ini hanya mengubah ilustrasi. Paparan sebenar boleh berbeza.")));
  const tvPanel = h("article", { class: "mk-device-panel mk-screen-panel", id: "market-tv-panel", role: "tabpanel", "aria-labelledby": "market-tv-tab" },
    h("div", { class: "mk-device-heading" }, h("h3", {}, t("Skrin majlis")), h("p", {}, t("Mainkan kenangan pada TV atau projektor majlis anda."))),
    h("div", { class: "mk-monitor" }, screen), h("div", { class: "mk-screen-actions" }, play,
      h("button", { class: "mk-text-action", type: "button", onclick: () => openFull(state.tvIndex) }, t("Buka kenangan"))),
    h("p", { class: "mk-play-note", role: "status" }, t("Main selepas anda tekan Main. Berhenti apabila paparan disembunyikan.")), options);
  const panels = [phonePanel,tvPanel];
  const tabs = [["wall","Telefon tetamu"],["tv","Skrin majlis"]].map(([id,label],i)=>h("button", {
    class:"mk-tab",type:"button",id:`market-${id}-tab`,role:"tab","aria-controls":`market-${id}-panel`,
    onclick:()=>select(id,true),onkeydown:e=>{const at=e.key==="ArrowRight"||e.key==="ArrowLeft"?1-i:e.key==="Home"?0:e.key==="End"?1:null;if(at!==null){e.preventDefault();select(at?"tv":"wall",true);tabs[at].focus();}}
  },t(label)));
  function select(panel, user = false) {
    const changed=state.panel!==panel;
    if(user && changed)reserveStage();
    state.panel=panel;
    if(user && ["#wall","#tv"].includes(location.hash) && location.hash!==`#${panel}`)history.replaceState(history.state,"",`${location.pathname}${location.search}#${panel}`);
    if(mobile.matches && panel!=="tv")stop();
    panels.forEach((p,i)=>{const active=state.panel===(i?"tv":"wall");p.hidden=mobile.matches&&!active;
      if(mobile.matches){p.setAttribute("role","tabpanel");p.setAttribute("aria-labelledby",tabs[i].id);}else{p.removeAttribute("role");p.removeAttribute("aria-labelledby");}});
    tabs.forEach((b,i)=>{const active=state.panel===(i?"tv":"wall");b.setAttribute("aria-selected",String(active));b.tabIndex=active?0:-1;});
    if(user && changed && mobile.matches)motion.change(panel==="tv"?tvPanel:phonePanel);
    schedule();
  }
  const el = h("section", { class:"wk-ui mk-section mk-showcase dwrap",id:"experiences","data-sec":"experiences" },
    h("header", {class:"mk-section-heading"}, h("p",{class:"mk-eyebrow"},t("Dari telefon tetamu ke skrin majlis")),h("h2",{},t("Hantar dari telefon. Kenang bersama."))),
    h("p",{class:"mk-sample-label"},t("Ilustrasi · gambar sebenar, nama dan kapsyen contoh.")),
    h("div",{class:"mk-device-tabs",role:"tablist","aria-label":t("Dua cara melihat kenangan")},...tabs),
    h("div",{class:"mk-devices"},...panels),
    h("div",{class:"mk-demo-link"},h("a",{class:"mk-text-action",href:"/demo?event=suit-dress&welcome",target:"_blank",rel:"noopener"},t("Cuba demo penuh")," ↗"),h("p",{},t("Kiriman, reaksi dan komen demo kekal dalam pelayar pada peranti ini sahaja."))));
  const observe = new IntersectionObserver(entries=>{visible=entries.some(e=>e.isIntersecting);if(!visible)stop();else schedule();},{threshold:.2});
  observe.observe(screen);
  const visibility=()=>{if(document.hidden)stop();};
  const resetStage=()=>{if(phonePanel.parentElement)phonePanel.parentElement.style.minHeight="";};
  const resize=()=>{resetStage();select(state.panel);};
  let width=innerWidth;
  const viewport=()=>{if(width!==innerWidth){width=innerWidth;resetStage();}};
  const textObserver=new MutationObserver(resetStage);textObserver.observe(document.documentElement,{attributes:true,attributeFilter:["data-large","style"]});
  window.addEventListener("resize",viewport);
  document.addEventListener("visibilitychange",visibility);mobile.addEventListener("change",resize);
  syncPlay();paintGallery();paintTV();select(state.panel);
  return {el, select, get panel(){return state.panel;}, cleanup(){disposed=true;clearTimeout(timer);motion.dispose();observe.disconnect();textObserver.disconnect();window.removeEventListener("resize",viewport);document.removeEventListener("visibilitychange",visibility);mobile.removeEventListener("change",resize);viewer?.close();galleryCard?.dispose();tvCards.forEach(c=>c.dispose());}};
}
