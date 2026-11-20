// A bottom sheet over the page (reactions + comments, and anything else that should not leave the wall).
import {t} from "./i18n.js";
import { h } from "./dom.js";

/** Opens a sheet containing `content` (a node or a function receiving close()). Returns { close }. */
export function openSheet(content,{onClose=()=>{}}={}) {
  let closed=false,raf=0;
  const prevFocus = document.activeElement;
  const panel = h("div", { class: "bsheet", role: "dialog", "aria-modal": "true" }, h("div", { class: "grab" }));
  const overlay = h("div", { class: "scrim", onclick: (e) => { if (e.target === overlay) close(); } }, panel);
  const onKey = (e) => { if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}else if(e.key==='Tab'){const controls=[...panel.querySelectorAll('button:not(:disabled),input:not(:disabled),textarea,select,a[href],video[controls],audio[controls]')].filter(n=>n.getClientRects().length);const i=controls.indexOf(document.activeElement);if(!controls.length){e.preventDefault();panel.focus();}else if(e.shiftKey&&(i<=0)){e.preventDefault();controls.at(-1).focus();}else if(!e.shiftKey&&(i<0||i===controls.length-1)){e.preventDefault();controls[0].focus();}} };
  function close() {
    if(closed)return;closed=true;cancelAnimationFrame(raf);panel.querySelectorAll("audio,video").forEach(m=>m.pause());panel.querySelectorAll(".wk-cassette-player").forEach(n=>n.cleanup?.());onClose();
    document.removeEventListener("keydown", onKey);
    overlay.remove();
    document.body.classList.remove("noscroll");
    prevFocus?.focus?.();
  }
  panel.tabIndex=-1;const dismiss=h("button",{type:"button",class:"btn light slim",onclick:close},t("Tutup"));panel.append(dismiss);
  panel.append(typeof content === "function" ? content(close) : content);
  document.body.append(overlay);
  document.body.classList.add("noscroll");
  document.addEventListener("keydown", onKey);
  raf=requestAnimationFrame(()=>{if(!closed){overlay.classList.add("in");dismiss.focus({preventScroll:true});}});
  return { close, panel };
}
