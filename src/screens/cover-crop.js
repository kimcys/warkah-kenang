import { h } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { COVER, COVER_ASPECT, MAX_ZOOM, cropRect, dragCentre, keyCrop, pinchZoom, wheelZoom } from "../lib/crop.js";
import { uiDialog } from "../lib/ui.js";

/**
 * A small crop tool: shows the chosen photo in the cover's shape; drag to move, slide to zoom. Resolves with a JPEG Blob of
 * exactly the cover size, or null if the couple cancels or the file is not a picture the browser can read.
 */
export function cropCover(file, { signal } = {}) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    let settled = false;
    const cancelCrop = () => done(null);
    const done = (value) => { if (settled) return; settled = true; signal?.removeEventListener("abort", cancelCrop); URL.revokeObjectURL(url); dialog.destroy(); resolve(value); };

    const preview = h("canvas", { class: "crop-canvas", width: 600, height: Math.round(600 / COVER_ASPECT), tabindex: "0", "aria-label": t("Pratonton potongan. Gunakan anak panah untuk menggerakkan, tambah dan tolak untuk zum.") });
    // how the same crop looks as the wide strip on an event card
    const strip = h("canvas", { class: "crop-strip", width: 480, height: 163, "aria-hidden": "true" });
    const zoom = h("input", { type: "range", min: "1", max: String(MAX_ZOOM), step: "0.01", value: "1", "aria-label": t("Zum") });
    const use = h("button", { class: "btn primary", disabled: true }, t("Guna gambar ini"));
    const msg = h("p", { class: "muted center" }, t("Memuatkan…"));
    const cancel = h("button", { class: "wk-btn", type: "button", onclick: () => done(null) }, t("Batal"));
    use.className = "wk-btn-primary";
    const dialog = uiDialog({ title: t("Potong gambar muka depan"),
      content: h("div", { class: "wk-crop-content" },
        h("p", { class: "muted" }, t("Seret untuk menggerakkan, gelongsor untuk zum.")),
        preview, zoom, h("p", { class: "muted crop-cap" }, t("Pada kad majlis (halaman pilih majlis):")), strip, msg),
      actions: [cancel, use], onClose: () => done(null) });
    dialog.open({ initialFocus: cancel });
    if (signal?.aborted) { done(null); return; }
    signal?.addEventListener("abort", cancelCrop, { once: true });

    let state = { zoom: 1, cx: 0.5, cy: 0.5 };
    const draw = (canvas, w, h2) => {
      const r = cropRect({ imgW: img.naturalWidth, imgH: img.naturalHeight, ...state });
      const g = canvas.getContext("2d");
      g.drawImage(img, r.sx, r.sy, r.sw, r.sh, 0, 0, w, h2);
    };
    const redraw = () => {
      draw(preview, preview.width, preview.height);
      const g = strip.getContext("2d"); // the middle band of the same picture, the shape of the card's cover
      const bandH = preview.width * (strip.height / strip.width);
      g.drawImage(preview, 0, (preview.height - bandH) / 2, preview.width, bandH, 0, 0, strip.width, strip.height);
    };

    img.onload = () => { if (settled) return; msg.textContent = ""; use.disabled = false; redraw(); };
    img.onerror = () => { msg.textContent = t("Gambar ini tidak dapat dibuka. Cuba gambar lain (JPG atau PNG)."); };
    img.src = url;

    const setZoom = (z) => { state = { ...state, zoom: z }; zoom.value = String(z); redraw(); };
    zoom.addEventListener("input", () => { state = { ...state, zoom: Number(zoom.value) }; redraw(); });
    // one finger or the mouse drags; two fingers pinch; the wheel zooms; the arrow keys and + - do the same for the keyboard
    const pointers = new Map();
    let pinch = null;
    preview.addEventListener("pointerdown", (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      preview.setPointerCapture(e.pointerId);
      if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinch = { zoom: state.zoom, dist: Math.hypot(a.x - b.x, a.y - b.y) }; }
    });
    preview.addEventListener("pointermove", (e) => {
      const prev = pointers.get(e.pointerId);
      if (!prev || !img.naturalWidth) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2 && pinch) { const [a, b] = [...pointers.values()]; setZoom(pinchZoom(pinch.zoom, pinch.dist, Math.hypot(a.x - b.x, a.y - b.y))); return; }
      const next = dragCentre({ imgW: img.naturalWidth, imgH: img.naturalHeight, ...state }, e.clientX - prev.x, e.clientY - prev.y, preview.getBoundingClientRect().width);
      state = { ...state, ...next };
      redraw();
    });
    const release = (e) => { pointers.delete(e.pointerId); if (pointers.size < 2) pinch = null; };
    preview.addEventListener("pointerup", release);
    preview.addEventListener("pointercancel", release);
    preview.addEventListener("wheel", (e) => { e.preventDefault(); setZoom(wheelZoom(state.zoom, e.deltaY)); }, { passive: false });
    preview.addEventListener("keydown", (e) => { const next = keyCrop(state, e.key); if (!next) return; e.preventDefault(); state = { ...state, ...next }; zoom.value = String(state.zoom); redraw(); });

    use.addEventListener("click", () => {
      const out = h("canvas", { width: COVER.width, height: COVER.height });
      draw(out, COVER.width, COVER.height);
      out.toBlob((blob) => done(blob), "image/jpeg", 0.85);
    });
  });
}
