import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { sitePhoto } from "./site-photos.js";
import { marketingCard, marketingSampleEvent } from "./marketing-experience.js";
import { MARKETING_FORMATS, marketingPreviewState } from "./marketing-demo.js";
import { openMemoryViewer } from "./memory-viewer.js";
import { qrDataUrl } from "./qr.js";
import { marketingMotion } from "./marketing-motion.js";
export { weddingPhotography } from "./cultural-showcase.js";

export function marketingHeading(eyebrow, title, body) {
  return h("header", { class: "mk-section-heading" }, h("p", { class: "mk-eyebrow" }, t(eyebrow)), h("h2", {}, t(title)), body ? h("p", {}, t(body)) : null);
}
export function guestSteps() {
  const steps = [["qr", "Imbas", "Tetamu imbas QR atau buka pautan majlis."], ["camera", "Hantar", "Pilih gambar, video, ucapan atau suara. Tambah kapsyen sendiri."], ["images", "Kenang bersama", "Lihat kiriman awam yang diluluskan di galeri atau skrin majlis."]];
  return h("section", { class: "wk-ui mk-section mk-steps dwrap", id: "how", "data-sec": "how" },
    marketingHeading("Untuk tetamu", "Tiga langkah. Banyak kenangan."),
    h("ol", {}, steps.map(([ico, title, text], i) => h("li", {}, h("span", { class: "mk-step-number" }, `0${i+1}`), icon(ico), h("h3", {}, t(title)), h("p", {}, t(text))))));
}

/** Only real stills and a real strip composition are available. No simulated playback. */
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
      const blob = await strip({photos:["strip1","strip3","letter"].map(slot=>sitePhoto(slot).src),event,tone:"strip-cream",layout:"3v",from:"Kak Ita"});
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
      const open=h("button",{type:"button",class:"mk-text-action",onclick:()=>{viewer=openMemoryViewer({list:[memory],sample:true,event,renderCard:m=>marketingCard(m,{event,viewer:true})});}},t("Buka kenangan"));
      preview.replaceChildren(card.el,open);
      if(user)motion.change(preview);
      note.textContent=t("Contoh · gambar sebenar dan kapsyen ilustrasi.");
    }else{
      preview.replaceChildren(h("div",{class:"mk-format-empty"},icon(MARKETING_FORMATS.find(([id])=>id===type)[2]),h("p",{},t("Rakaman contoh belum disediakan."))));
      note.textContent=t("Tiada fail untuk dimainkan. Cuba rakam sendiri dalam demo; kamera dan mikrofon hanya diminta di sana.");capture.hidden=false;
      if(user)motion.change(preview);
    }
  }
  const panel=h("div",{class:"mk-format-panel",id:"format-panel",role:"tabpanel"},preview,h("div",{class:"mk-format-copy"},title,description,frameField,note,capture));
  const el=h("section",{class:"wk-ui mk-section mk-formats dwrap",id:"formats","data-sec":"formats"},marketingHeading("Cara anda berkongsi", "Enam cara meninggalkan kenangan."),h("div",{class:"mk-format-tabs",role:"tablist","aria-label":t("Jenis kenangan")},...tabs),panel);
  select(state.format,false);
  return {el,cleanup(){disposed=true;++generation;motion.dispose();card?.dispose();viewer?.close();if(stripUrl)URL.revokeObjectURL(stripUrl);}};
}

export function coupleBenefits({ go }) {
  let disposed=false;
  const url=`${location.origin}/demo?event=suit-dress&welcome`;
  const qr=h("img",{alt:t("Kod QR untuk demo Suit + Dress"),width:168,height:168});
  const qrStatus=h("p",{role:"status"},t("Menyediakan kod QR…"));
  qrDataUrl(url,{size:336}).then(src=>{if(!disposed){qr.src=src;qrStatus.hidden=true;}}).catch(()=>{if(!disposed)qrStatus.textContent=t("Buka pautan demo jika kod QR belum tersedia.");});
  const benefits=[["check","Semak sebelum dipaparkan","Pilih kelulusan automatik atau semak dahulu. Kiriman peribadi kekal untuk pengantin sahaja."],["qr","Kongsi QR","Satu pautan untuk tetamu. Reka kad QR dalam papan pemuka anda."],["download","Muat turun kenangan","Simpan gambar asal dan kenangan sebelum tempoh akses berakhir."]];
  const el=h("section",{class:"wk-ui mk-section mk-benefits dwrap",id:"setup","data-sec":"setup"},marketingHeading("Untuk pasangan", "Majlis anda. Anda yang mengawalnya."),h("div",{class:"mk-benefits-grid"},h("div",{class:"mk-benefit-list"},benefits.map(([ico,heading,text])=>h("article",{},icon(ico),h("div",{},h("h3",{},t(heading)),h("p",{},t(text))))),h("a",{class:"mk-text-action",href:"/app",onclick:e=>{if(e.metaKey||e.ctrlKey)return;e.preventDefault();go("/app");}},t("Cipta majlis percuma")," →")),h("div",{class:"mk-qr-card",id:"qr"},h("p",{class:"mk-eyebrow"},t("Imbas untuk cuba")),qr,qrStatus,h("p",{},"Aiman & Alyana"),h("a",{class:"mk-text-action",href:url,target:"_blank",rel:"noopener"},t("Buka demo yang sama")," ↗"),h("small",{},t("Demo sahaja · disimpan pada peranti anda.")))));
  return{el,cleanup(){disposed=true;}};
}

