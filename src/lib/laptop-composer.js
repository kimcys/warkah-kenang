import { guestVisit } from './guest-navigation.js';
import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { getStore } from "./store.js";
import { capacityView } from "./guest-errors.js";
import { supportsRecording } from "./media.js";
import { setHandoff } from "./handoff.js";
import { demoContextKey } from "./demo-context.js";

// The first step of a memory on the laptop page (v2): pick what to leave (a picture, a wish or a voice note), do the first part of it here, and
// carry on in the memory flow for the frame, the name and "Hantar". A picture can be dragged in from the computer; a voice note is recorded with
// the computer's microphone (the browser asks permission at that point). Phones never see this: they have the camera page. Design:
// docs/ui-audit/v2/Warkah v2 Guest Laptop Prototype.dc.html.

export function laptopComposer({ slug, event, go,mount }) {
  const saved=guestVisit(slug).composer||{tab:0,files:[],wish:""};guestVisit(slug).composer=saved;const urls=[];let alive=true;const remember=()=>Object.assign(saved,{tab,files,wish});mount?.(()=>{alive=false;remember();urls.forEach(URL.revokeObjectURL);});
  let tab = saved.tab; let files = saved.files; let wish = saved.wish; let blocked = false; let label = "";
  const root = h("div", { class: "gl-comp" });
  const TABS = [["photo", t("Gambar")], ["wish", t("Ucapan")], ["voice", t("Nota suara")]];

  getStore().capacity?.(slug)?.then((cap) => { if(!alive)return;const v = capacityView(cap); blocked = Boolean(v.photosBlocked); label = v.label && !blocked ? t(v.label, v.labelVars) : ""; draw(); }).catch(() => {});

  const next = (what) => {guestVisit(slug,event.demoVariant).composer=null;setHandoff(demoContextKey(slug,event.demoVariant), what); go(`/${slug}/create`); };

  function photoPanel() {
    const input = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
    input.addEventListener("change", () => { files = [...input.files].filter((f) => f.type.startsWith("image/")); draw(); });
    const zone = h("div", { class: `gc-dz${files.length ? " has" : ""}`, role: "button", tabindex: "0", "aria-label": t("Pilih gambar dari komputer") },
      files.length
        ? [h("div", { class: "gc-thumbs" }, files.slice(0, 6).map((f) => h("img", { src: (()=>{const url=URL.createObjectURL(f);urls.push(url);return url;})(), alt: "" }))), h("span", { class: "a" }, files.length === 1 ? files[0].name : t("{n} gambar dipilih", { n: files.length })), h("span", { class: "b" }, t("klik untuk tukar"))]
        : [icon("photo"), h("span", { class: "a" }, t("Seret gambar ke sini")), h("span", { class: "b" }, [t("atau klik untuk pilih dari komputer"), label ? ` · ${label}` : ""].join(""))]);
    const open = () => input.click();
    zone.addEventListener("click", open);
    zone.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("over"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("over"));
    zone.addEventListener("drop", (e) => { e.preventDefault(); files = [...e.dataTransfer.files].filter((f) => f.type.startsWith("image/")); draw(); });
    return [blocked ? h("p", { class: "gc-note" }, icon("alert"), t("Had gambar untuk majlis ini telah dicapai. Ucapan dan nota suara masih boleh dihantar.")) : zone, input];
  }
  function wishPanel() {
    const ta = h("textarea", { class: "gc-ta", rows: 6, maxlength: 300, placeholder: t("Tulis ucapan anda…"), "aria-label": t("Ucapan") });
    ta.value = wish;
    ta.addEventListener("input", () => { wish = ta.value; sync(); });
    return [ta];
  }
  function voicePanel() {
    return supportsRecording()
      ? [h("div", { class: "gc-voice" }, h("span", {}, t("Rakam terus dari pelayar ini, hingga {n} saat.", { n: event.voiceMaxSeconds || 60 })), h("button", { type: "button", class: "hv-btn light", onclick: () => next({ mode: "voice" }) }, icon("voice"), t("Benarkan mikrofon dan rakam")))]
      : [h("div", { class: "gc-voice" }, h("span", {}, t("Nota suara paling mudah dari telefon.")), h("small", {}, t("Imbas kod QR di meja, atau gunakan pelayar lain yang menyokong mikrofon.")))];
  }

  const go$ = h("button", { type: "button", class: "hv-btn gc-next" }, icon("arrow"), t("Seterusnya"));
  const ready = () => (tab === 0 ? files.length > 0 && !blocked : tab === 1 ? wish.trim().length > 1 : false);
  const sync = () => { go$.classList.toggle("dim", !ready()); go$.hidden = tab === 2; };
  go$.addEventListener("click", () => { if (!ready()) return; next(tab === 0 ? { files } : { message: wish.trim() }); });

  function draw() {
    urls.splice(0).forEach(URL.revokeObjectURL);
    const panel = tab === 0 ? photoPanel() : tab === 1 ? wishPanel() : voicePanel();
    root.replaceChildren(
      h("div", { class: "gc-tabs", role: "tablist" }, TABS.map(([id, name], i) => h("button", { type: "button", role: "tab", "aria-selected": String(i === tab), class: i === tab ? "on" : "", onclick: () => { tab = i; draw(); } }, icon(["photo", "wish", "voice"][i]), name))),
      ...panel, go$);
    sync();
  }
  draw();
  return root;
}
