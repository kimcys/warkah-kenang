// The cover photo is cropped on the phone to a fixed shape before it is uploaded, so the server stores exactly what the couple chose.
export const COVER = { width: 1200, height: 1000 };
export const COVER_ASPECT = COVER.width / COVER.height;
export const MAX_ZOOM = 3;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/**
 * The part of the picture that ends up in the cover, in picture pixels. `zoom` 1 shows as much as fits the shape; more zooms in.
 * `cx`, `cy` (0 to 1) are the middle of the crop across the picture. The crop never leaves the picture.
 */
export function cropRect({ imgW, imgH, aspect = COVER_ASPECT, zoom = 1, cx = 0.5, cy = 0.5 }) {
  const baseW = Math.min(imgW, imgH * aspect);
  const baseH = baseW / aspect;
  const z = clamp(zoom, 1, MAX_ZOOM);
  const sw = baseW / z, sh = baseH / z;
  return {
    sx: clamp(cx * imgW - sw / 2, 0, imgW - sw),
    sy: clamp(cy * imgH - sh / 2, 0, imgH - sh),
    sw, sh
  };
}

/** Dragging the preview by (dx, dy) screen pixels moves the middle of the crop the opposite way. `previewW` is the preview's width in pixels. */
export function dragCentre({ imgW, imgH, aspect = COVER_ASPECT, zoom = 1, cx, cy }, dx, dy, previewW) {
  const { sw, sh } = cropRect({ imgW, imgH, aspect, zoom, cx, cy });
  const scale = sw / previewW; // picture pixels per preview pixel
  const rect = (x, y) => cropRect({ imgW, imgH, aspect, zoom, cx: x, cy: y });
  const next = rect(cx - (dx * scale) / imgW, cy - (dy * scale) / imgH);
  // report the centre of the (clamped) crop so a drag past the edge does not build up hidden slack
  return { cx: (next.sx + next.sw / 2) / imgW, cy: (next.sy + next.sh / 2) / imgH };
}

const clampZoom = (z) => Math.min(MAX_ZOOM, Math.max(1, z));

/** Two fingers: the zoom grows and shrinks with the distance between them. */
export const pinchZoom = (startZoom, startDistance, distance) => (startDistance > 0 ? clampZoom(startZoom * (distance / startDistance)) : startZoom);

/** The mouse wheel or a trackpad: a small step per notch, scrolling up zooms in. */
export const wheelZoom = (zoom, deltaY) => clampZoom(zoom * Math.exp(-deltaY * 0.0015));

/** Arrow keys move the picture a little under the frame; + and - zoom. Returns the new { zoom, cx, cy }, or null for any other key. */
export function keyCrop({ zoom, cx, cy }, key) {
  const step = 0.03 / zoom;
  const clamp01 = (v) => Math.min(1, Math.max(0, v));
  if (key === "ArrowLeft") return { zoom, cx: clamp01(cx - step), cy };
  if (key === "ArrowRight") return { zoom, cx: clamp01(cx + step), cy };
  if (key === "ArrowUp") return { zoom, cx, cy: clamp01(cy - step) };
  if (key === "ArrowDown") return { zoom, cx, cy: clamp01(cy + step) };
  if (key === "+" || key === "=") return { zoom: clampZoom(zoom + 0.1), cx, cy };
  if (key === "-" || key === "_") return { zoom: clampZoom(zoom - 0.1), cx, cy };
  return null;
}
