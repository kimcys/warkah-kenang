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
