import { h, icon } from "./dom.js";
import { t } from "./i18n.js";

// Manual browsing only. Native dialog supplies modal focus containment and makes the page inert.
// Callers can keep their own media, reaction and comment controls inside the shared frame.
export function openMemoryViewer({ list, start = 0, renderMedia, renderActions, describe, onChange, onClose, sample = false }) {
  if (!list.length) return null;
  const memories = [...list]; // arriving memories must not move the current position
  let index = Math.max(0, Math.min(start, memories.length - 1));
  let closed = false;
  const opener = document.activeElement;
  const overflow = document.body.style.overflow;
  const titleId = `memory-viewer-${crypto.randomUUID()}`;
  const counter = h("span", { class: "mv-counter", role: "status", "aria-live": "polite", "aria-atomic": "true" });
  const content = h("div", { class: "mv-content", tabindex: "0", "aria-label": t("Kenangan") });
  const closeButton = h("button", { type: "button", class: "mv-close", onclick: () => close() }, icon("close"), t("Tutup"));
  const previous = h("button", { type: "button", class: "mv-arrow", "aria-label": t("Sebelum"), onclick: () => step(-1) }, icon("back"));
  const next = h("button", { type: "button", class: "mv-arrow", "aria-label": t("Seterusnya"), onclick: () => step(1) }, icon("forward"));
  previous.disabled = next.disabled = memories.length < 2;
  const dialog = h("dialog", { class: "memory-viewer", "aria-labelledby": titleId },
    h("header", { class: "mv-header" }, h("h2", { id: titleId }, t(sample ? "Contoh kenangan" : "Kenangan")), closeButton),
    content,
    h("footer", { class: "mv-footer" }, h("div", { class: "mv-navigation" }, previous, counter, next),
      h("p", {}, t("Leret atau guna anak panah. Tiada pertukaran automatik."))));
  const stopMedia = () => {
    dialog.querySelector(".fan")?.dismiss?.();
    content.querySelectorAll("audio, video").forEach((media) => media.pause());
  };
  const show = () => {
    stopMedia();
    const memory = memories[index];
    const media = renderMedia ? renderMedia(memory) : memory.type === "message"
      ? h("blockquote", { class: "mv-wish" }, memory.message)
      : h("img", { class: "mv-photo", src: memory.mediaUrl, alt: memory.message || t("Kenangan"), draggable: "false" });
    content.replaceChildren(...[h("figure", { class: "mv-print" }, media,
      memory.type !== "message" && memory.message ? h("p", { class: "memory-caption" }, memory.message) : null,
      h("figcaption", { class: "mv-sender" }, h("strong", {}, memory.name || t("Tetamu")),
        describe ? h("span", {}, describe(memory)) : null)),
      renderActions ? renderActions(memory, close) : null].filter(Boolean));
    content.scrollTop = 0;
    counter.textContent = `${index + 1} / ${memories.length}`;
    onChange?.(memory, index);
  };
  function step(direction) {
    index = (index + direction + memories.length) % memories.length;
    show();
    // A control inside the old content may have held focus when the slide changed.
    if (!dialog.contains(document.activeElement)) closeButton.focus();
  }
  function close() {
    if (closed) return;
    closed = true;
    stopMedia();
    dialog.close();
    dialog.remove();
    document.body.style.overflow = overflow;
    onClose?.();
    if (opener?.isConnected) opener.focus();
  }
  dialog.addEventListener("cancel", (event) => { event.preventDefault(); close(); });
  dialog.addEventListener("click", (event) => { if (event.target === dialog) close(); });
  dialog.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      const stops = [...dialog.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), textarea:not(:disabled), select:not(:disabled), audio[controls], video[controls], [tabindex="0"]')].filter((el) => el.getClientRects().length);
      const at = stops.indexOf(document.activeElement);
      event.preventDefault();
      stops[(at + (event.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
      return;
    }
    if (event.target.closest("input, textarea, select, audio, video, [contenteditable=true]")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault(); event.stopPropagation(); step(event.key === "ArrowLeft" ? -1 : 1);
    }
  });
  let gesture = null;
  content.addEventListener("pointerdown", (event) => {
    if (event.target.closest("button, a, audio, video, input, textarea")) return;
    gesture = { x: event.clientX, y: event.clientY, id: event.pointerId };
  });
  content.addEventListener("pointerup", (event) => {
    if (!gesture || gesture.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    gesture = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
  });
  content.addEventListener("pointercancel", () => { gesture = null; });
  show();
  document.body.append(dialog);
  document.body.style.overflow = "hidden";
  dialog.showModal();
  closeButton.focus();
  return { close, dialog };
}
