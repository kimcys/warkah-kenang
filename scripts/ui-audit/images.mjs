// Placeholder pictures for the UI audit: soft scenes drawn in code (sky, sun, hills, two figures), so screenshots have photos
// without using anyone's real pictures. Pure Node, no dependencies; returns PNG bytes.
import { deflateSync } from "node:zlib";

const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0); out.write(type, 4, "ascii"); data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
};
export function encodePng(w, h, rgba, alpha = false) {
  const bpp = alpha ? 4 : 3;
  const raw = Buffer.alloc((w * bpp + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * bpp + 1)] = 0;
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4, o = y * (w * bpp + 1) + 1 + x * bpp;
      raw[o] = rgba[i]; raw[o + 1] = rgba[i + 1]; raw[o + 2] = rgba[i + 2];
      if (alpha) raw[o + 3] = rgba[i + 3];
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = alpha ? 6 : 2;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw, { level: 6 })), chunk("IEND", Buffer.alloc(0))]);
}

const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const hsl = (h, s, l) => { h /= 360; const f = (n) => { const k = (n + h * 12) % 12; const a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, Math.min(9 - k, 1))); }; return [f(0), f(8), f(4)].map((v) => Math.round(v * 255)); };

/** A scene picture. `seed` changes the colours and where the figures stand. */
export function scene(w, h, seed = 0) {
  const px = new Uint8Array(w * h * 4);
  const hue = (seed * 47 + 20) % 360;
  const top = hsl(hue, 0.55, 0.62), mid = hsl((hue + 30) % 360, 0.6, 0.78), ground = hsl((hue + 200) % 360, 0.3, 0.28), hill = hsl((hue + 160) % 360, 0.28, 0.38);
  const sunX = w * (0.2 + ((seed * 0.37) % 0.6)), sunY = h * 0.28, sunR = w * 0.11;
  const figs = [[w * (0.36 + (seed % 3) * 0.05), h * 0.58, w * 0.075], [w * (0.6 + (seed % 2) * 0.04), h * 0.6, w * 0.07]];
  const figCols = [hsl((hue + 300) % 360, 0.35, 0.22), hsl((hue + 100) % 360, 0.3, 0.26)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = y / h;
    let c = t < 0.62 ? mixc(top, mid, t / 0.62) : mixc(hill, ground, (t - 0.62) / 0.38);
    const ridge = h * (0.62 + 0.04 * Math.sin(x / w * 7 + seed));
    if (y > ridge) c = mixc(hill, ground, Math.min(1, (y - ridge) / (h * 0.3)));
    const ds = Math.hypot(x - sunX, y - sunY);
    if (ds < sunR) c = mixc(c, [255, 244, 214], 0.9); else if (ds < sunR * 2.2) c = mixc(c, [255, 235, 200], 0.18 * (1 - (ds - sunR) / (sunR * 1.2)));
    figs.forEach(([fx, fy, fr], k) => {
      const head = Math.hypot(x - fx, y - (fy - fr * 2.1));
      const body = Math.abs(x - fx) < fr * 1.15 && y > fy - fr * 1.2 && y < fy + fr * 3.4 && (y - (fy - fr * 1.2)) / (fr * 4.6) > Math.pow(Math.abs(x - fx) / (fr * 1.15), 2) * 0.5 - 0.1;
      if (head < fr || body) c = figCols[k];
    });
    const v = (((x * 73856093) ^ (y * 19349663) ^ (seed * 83492791)) & 255) / 255; // film grain
    const i = (y * w + x) * 4;
    px[i] = Math.max(0, Math.min(255, c[0] + (v - 0.5) * 8)); px[i + 1] = Math.max(0, Math.min(255, c[1] + (v - 0.5) * 8)); px[i + 2] = Math.max(0, Math.min(255, c[2] + (v - 0.5) * 8)); px[i + 3] = 255;
  }
  return encodePng(w, h, px);
}

/** A transparent 4:5 frame: a woven border and corner diamonds, the middle see-through. */
export function frameOverlay(w = 1000, h = 1250) {
  const px = new Uint8Array(w * h * 4);
  const band = 70;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const edge = Math.min(x, y, w - 1 - x, h - 1 - y);
    const i = (y * w + x) * 4;
    if (edge < band) {
      const tile = (Math.floor(x / 35) + Math.floor(y / 35)) % 2;
      const c = edge < 8 || edge > band - 8 ? [185, 138, 62] : tile ? [107, 33, 25] : [224, 201, 160];
      px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
    } else if (edge < band + 6) { px[i] = 185; px[i + 1] = 138; px[i + 2] = 62; px[i + 3] = 255; }
  }
  return encodePng(w, h, px, true);
}
