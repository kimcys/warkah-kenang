import { h } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { COVER, COVER_ASPECT, MAX_ZOOM, cropRect, dragCentre } from "../lib/crop.js";

/**
 * A small crop tool: shows the chosen photo in the cover's shape; drag to move, slide to zoom. Resolves with a JPEG Blob of
 * exactly the cover size, or null if the couple cancels or the file is not a picture the browser can read.
 */
export function cropCover(file) {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    const done = (value) => { URL.revokeObjectURL(url); overlay.remove(); resolve(value); };

    const preview = h("canvas", { class: "crop-canvas", width: 600, height: Math.round(600 / COVER_ASPECT), "aria-label": t("Pratonton potongan") });
    const zoom = h("input", { type: "range", min: "1", max: String(MAX_ZOOM), step: "0.01", value: "1", "aria-label": t("Zum") });
    const use = h("button", { class: "btn primary", disabled: true }, t("Guna gambar ini"));
    const msg = h("p", { class: "muted center" }, t("Memuatkan…"));
    const overlay = h("div", { class: "crop-overlay", role: "dialog", "aria-modal": "true", "aria-label": t("Potong gambar muka depan") },
      h("div", { class: "crop-box" },
        h("h2", { class: "serif" }, t("Potong gambar")),
        h("p", { class: "muted" }, t("Seret untuk menggerakkan, gelongsor untuk zum.")),
        preview, zoom, msg,
        h("div", { class: "btnrow" }, use, h("button", { class: "btn light", onclick: () => done(null) }, t("Batal")))));
    document.body.append(overlay);

    let state = { zoom: 1, cx: 0.5, cy: 0.5 };
    const draw = (canvas, w, h2) => {
      const r = cropRect({ imgW: img.naturalWidth, imgH: img.naturalHeight, ...state });
      const g = canvas.getContext("2d");
      g.drawImage(img, r.sx, r.sy, r.sw, r.sh, 0, 0, w, h2);
    };
    const redraw = () => draw(preview, preview.width, preview.height);

    img.onload = () => { msg.textContent = ""; use.disabled = false; redraw(); };
    img.onerror = () => { msg.textContent = t("Gambar ini tidak dapat dibuka. Cuba gambar lain (JPG atau PNG)."); };
    img.src = url;

    zoom.addEventListener("input", () => { state = { ...state, zoom: Number(zoom.value) }; redraw(); });
    let last = null;
    preview.addEventListener("pointerdown", (e) => { last = { x: e.clientX, y: e.clientY }; preview.setPointerCapture(e.pointerId); });
    preview.addEventListener("pointermove", (e) => {
      if (!last || !img.naturalWidth) return;
      const next = dragCentre({ imgW: img.naturalWidth, imgH: img.naturalHeight, ...state }, e.clientX - last.x, e.clientY - last.y, preview.getBoundingClientRect().width);
      state = { ...state, ...next };
      last = { x: e.clientX, y: e.clientY };
      redraw();
    });
    const release = () => { last = null; };
    preview.addEventListener("pointerup", release);
    preview.addEventListener("pointercancel", release);

    use.addEventListener("click", () => {
      const out = h("canvas", { width: COVER.width, height: COVER.height });
      draw(out, COVER.width, COVER.height);
      out.toBlob((blob) => done(blob), "image/jpeg", 0.85);
    });
  });
}
