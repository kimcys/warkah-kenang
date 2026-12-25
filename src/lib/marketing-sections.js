import sampleMedia from "../../shared/marketing-samples.json";
import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { sitePhoto } from "./site-photos.js";
import { marketingCard, marketingSampleEvent } from "./marketing-experience.js";
import { MARKETING_FORMATS, marketingPreviewState } from "./marketing-demo.js";
import { openMemoryViewer } from "./memory-viewer.js";
import { qrPlacementShowcase } from "./qr-placement-showcase.js";
import { marketingMotion } from "./marketing-motion.js";

/** The hand-drawn gold line under a few words, as on Warkah Kad: drawn in once when it scrolls into view, already drawn for reduced motion.
 *  No non-scaling stroke: with it Chrome measures the pathLength dash on screen and draws only part of the line. */
export function pen(text) {
  const el = h("span", { class: "pen" }, text);
  el.insertAdjacentHTML("beforeend", '<svg aria-hidden="true" viewBox="0 0 200 12" preserveAspectRatio="none"><path pathLength="1" d="M2 7 C40 3 78 10 118 6 S176 4 198 7"/></svg>');
  if (typeof window !== "undefined" && window.IntersectionObserver && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    el.classList.add("ink-wait");
    const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); el.classList.remove("ink-wait"); }, { threshold: 0.6 });
    requestAnimationFrame(() => io.observe(el));
  }
  return el;
}
/** A section heading; `mark` is the words of the (translated) title to underline with the gold pen. */
export function marketingHeading(eyebrow, title, body, mark = "") {
  const text = t(title), m = mark ? t(mark) : "", at = m ? text.lastIndexOf(m) : -1;
  const h2 = at < 0 ? h("h2", {}, text) : h("h2", {}, text.slice(0, at), pen(m), text.slice(at + m.length));
  return h("header", { class: "mk-section-heading" }, h("p", { class: "mk-eyebrow" }, t(eyebrow)), h2, body ? h("p", {}, t(body)) : null);
}
export function guestSteps() {
  const steps = [["qr", "Imbas", "Tetamu imbas QR atau buka pautan majlis."], ["camera", "Hantar", "Pilih gambar, video, ucapan atau suara. Tambah kapsyen sendiri."], ["images", "Kenang bersama", "Lihat kiriman awam yang diluluskan di galeri atau skrin majlis."]];
  return h("section", { class: "wk-ui mk-section mk-steps dwrap", id: "how", "data-sec": "how" },
    marketingHeading("Untuk tetamu", "Tiga langkah. Banyak kenangan.", "", "Banyak kenangan"),
    h("ol", {}, steps.map(([ico, title, text], i) => h("li", {}, h("span", { class: "mk-step-number" }, `0${i+1}`), icon(ico), h("h3", {}, t(title)), h("p", {}, t(text))))));
}

/** Real owner-supplied samples; presentation only, never submission or publication. */
export function formatExplorer({ state = marketingPreviewState } = {}) {
  const motion=marketingMotion();
  let disposed = false, generation = 0, card, stripUrl = "", stripPromise, viewer;
  const event = marketingSampleEvent(), preview = h("div", { class: "mk-format-preview" });
  const title = h("h3"), description = h("p"), note = h("small", { class: "mk-format-note" });
  const capture = h("a", { class: "mk-button", href: "/demo/create?event=suit-dress", target: "_blank", rel: "noopener" }, t("Cuba rakam dalam demo"), " ↗");
  const sample = type => ({ id:`format-${type}`, type, sample:true, frame:type==="message"?"cream":state.frame, slot:"print", mediaUrl:sitePhoto("print").src, name:"Kak Ita", message:t(type==="message"?"Tahniah! Semoga bahagia selalu.":"Senyuman paling bahagia hari ini.") });
  const frameSelect=h("select",{class:"mk-select",onchange:e=>{state.frame=e.target.value;select("photo");}},[["polaroid","Polaroid"],["themed","Tema"],["marun","Marun"]].map(([id,label])=>h("option",{value:id,selected:state.frame===id},t(label))));
  const frameField=h("label",{class:"mk-format-frame"},t("Pilih bingkai"),frameSelect);
  async function getStrip() {
    if (!stripPromise) stripPromise = (async () => {
      const { strip } = await import("./frames.js");
      // Same compositor/stripGeometry as capture and export. One strip = one memory.
      const blob = await strip({photos:["strip1","strip3","letter"].map(slot=>sitePhoto(slot).full),event,tone:"strip-cream",layout:"3v",from:"Kak Ita"});
      if(disposed)return "";
      stripUrl=URL.createObjectURL(blob);return stripUrl;
    })().catch(error=>{stripPromise=null;throw error;});
    return stripPromise;
  }
  const copy = {
    photo:["Foto", "Gambar, bingkai pilihan dan kapsyen anda, dalam satu kenangan."],
    strip:["Jalur gambar", "Gabungkan 1 hingga 6 foto. Satu jalur dikira sebagai satu kenangan."],
    boomerang:["Boomerang", "Rakam gerakan pendek yang berulang ke depan dan ke belakang."],
    video:["Video", "Rakam ucapan atau suasana majlis, sehingga 30 saat."],
    message:["Ucapan", "Sampaikan doa atau kata-kata anda pada kad ucapan."],
    voice:["Nota suara", "Simpan suara dan ucapan anda, sehingga 60 saat."]
  };
  const tabs=MARKETING_FORMATS.map(([id,label,ico],i)=>h("button",{type:"button",class:"mk-tab",role:"tab",id:`format-${id}-tab`,"aria-controls":"format-panel",onclick:()=>select(id),onkeydown:e=>{const j=e.key==="ArrowRight"?(i+1)%6:e.key==="ArrowLeft"?(i+5)%6:e.key==="Home"?0:e.key==="End"?5:null;if(j!==null){e.preventDefault();select(MARKETING_FORMATS[j][0]);tabs[j].focus();}}},icon(ico),t(label)));
  async function select(type, user = true) {
    motion.cancel(preview);
    state.format=type;const token=++generation;card?.dispose();card=null;
    tabs.forEach((b,i)=>{const selected=MARKETING_FORMATS[i][0]===type;b.setAttribute("aria-selected",String(selected));b.tabIndex=selected?0:-1;});
    panel.setAttribute("aria-labelledby",`format-${type}-tab`);panel.dataset.format=type;
    title.textContent=t(copy[type][0]);description.textContent=t(copy[type][1]);note.textContent="";capture.hidden=true;frameField.hidden=type!=="photo";
    if(["photo","message","strip"].includes(type)){
      let memory=sample(type);
      if(type==="strip"){
        preview.replaceChildren(h("p",{role:"status"},t("Menyediakan jalur gambar…")));
        try { const url=await getStrip();if(disposed||token!==generation)return;
          memory={...memory,slot:null,mediaUrl:url,frame:"strip-cream",presentation:{v:1,baked:true,style:{ink:"#6B2119",accent:"#B98A3E",soft:"#E0C9A0",paper:"#FBF7F0"},identity:{names:"Aiman & Alyana",event:t("Majlis contoh"),date:""}},alt:t("Jalur tiga gambar sebenar pasangan")};
        }catch{if(disposed||token!==generation)return;preview.replaceChildren(h("p",{role:"status"},t("Jalur belum dapat disediakan. Cuba dalam demo.")));capture.hidden=false;return;}
      }
      if(disposed||token!==generation)return;
      card=marketingCard(memory,{event,compact:true});
      const open=h("button",{type:"button",class:"mk-text-action",onclick:()=>{card?.pause();viewer=openMemoryViewer({list:[memory],sample:true,event,renderCard:m=>marketingCard(m,{event,viewer:true})});}},t("Buka kenangan"));
      preview.replaceChildren(card.el,open);
      if(user)motion.change(preview);
      note.textContent=t(type==="message"?"Contoh · ucapan ilustrasi.":"Contoh · gambar sebenar dan kapsyen ilustrasi.");
    }else{
      const asset=sampleMedia[type],url=file=>`/marketing-samples/${file}`;
      const memory={id:`format-${type}`,type,sample:true,frame:"none",mediaUrl:url(asset.primary.file),name:"Warkah",message:""};
      const mediaOptions={preload:"none",poster:asset.poster?url(asset.poster.file):undefined,aspectRatio:asset.width/asset.height,
        sources:type==="voice"?[asset.primary,asset.fallback].map(a=>({src:url(a.file),type:a.mime})):[]};
      const sampleEvent={name:t("Contoh Warkah"),settings:{}};
      card=marketingCard(memory,{event:sampleEvent,compact:true,mediaOptions});
      const open=h("button",{type:"button",class:"mk-text-action",onclick:()=>{card?.pause();viewer=openMemoryViewer({list:[memory],sample:true,event:sampleEvent,renderCard:m=>marketingCard(m,{event:sampleEvent,viewer:true,mediaOptions})});}},t("Buka kenangan"));
      preview.replaceChildren(card.el,open);
      note.textContent=t("Contoh · rakaman sebenar dibekalkan pemilik. Tekan Main untuk memainkan.");capture.hidden=false;
      if(user)motion.change(preview);

    }
  }
  const panel=h("div",{class:"mk-format-panel",id:"format-panel",role:"tabpanel"},preview,h("div",{class:"mk-format-copy"},title,description,frameField,note,capture));
  const el=h("section",{class:"wk-ui mk-section mk-formats dwrap",id:"formats","data-sec":"formats"},marketingHeading("Cara anda berkongsi", "Enam cara meninggalkan kenangan."),h("div",{class:"mk-format-tabs",role:"tablist","aria-label":t("Jenis kenangan")},...tabs),panel);
  const onHidden=()=>{if(document.hidden){card?.pause();viewer?.close();}};
  document.addEventListener("visibilitychange",onHidden);
  const observer=typeof IntersectionObserver==="function"?new IntersectionObserver(entries=>{if(!disposed&&!entries[0]?.isIntersecting)card?.pause();}):null;
  observer?.observe(preview);
  select(state.format,false);
  return {el,cleanup(){disposed=true;++generation;document.removeEventListener("visibilitychange",onHidden);observer?.disconnect();motion.dispose();card?.dispose();viewer?.close();if(stripUrl)URL.revokeObjectURL(stripUrl);}};
}

export function coupleBenefits({ go }) {
  return qrPlacementShowcase({go,heading:marketingHeading("Untuk tuan rumah", "Majlis anda. Anda yang mengawalnya.")});
}
