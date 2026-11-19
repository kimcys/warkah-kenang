import { displayNames, nameInitials } from "./names.js";
import { stripDesign } from "./strip-catalog.js";
import { LIMITS } from '../../shared/limits.ts';
import { drawDesignedStrip, stripDesignReady } from "./strip-designs.js";
// Frames drawn on a canvas (no image files): a polaroid (one photo + caption) and a photo strip (1 or 2 photos
// with the couple's names). Returns a JPEG blob, longest side <= 1600px, ready to upload.
import { stripStyle, pageTheme } from "./strip-styles.js";
import { t } from "./i18n.js";
import { layoutFor, stripGeometry } from "./strip-layouts.js";
const W = 1000;

// The canvas can only use a web font that is already loaded: ask for the faces the artwork draws with.
let fontsLoaded;
export const fontsReady = () => (fontsLoaded ||= Promise.all([
  "italic 500 40px 'Cormorant Garamond'", "500 24px Jost", "400 24px Jost"
].map((f) => document.fonts?.load(f).catch(() => {}))).then(() => {}));

const cssVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

// draw `img` covering the box (like object-fit: cover)
function cover(ctx, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height);
  const sw = w / s;
  const sh = h / s;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
  const lines = [];
  let line = "";
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

const toBlob = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.88));

/**
 * Polaroid, as the real instant print: white card, a square photo with narrow even borders and the deep bottom margin, where the
 * names are written by hand in dark ink with the date and caption underneath. Proportions follow the classic 88 x 107 mm print.
 */
export async function polaroid({ photo, event, caption, from }) {
  await fontsReady();
  try { await document.fonts?.load("600 72px 'Warkah Strip Caveat'"); } catch { /* the cursive fallback is used */ }
  const img = await loadImage(photo);
  const side = Math.round(W * 0.058), photoW = W - side * 2, photoH = photoW;
  const H = Math.round(W * 107 / 88);
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  // Paper: white with the faintest warm grain, like the card stock.
  ctx.fillStyle = "#FDFDFB"; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { ctx.fillStyle = `rgba(120,110,95,${0.025 + ((i * 37) % 7) / 220})`; ctx.fillRect((i * 7919) % W, (i * 104729) % H, 1.6, 1.6); }
  cover(ctx, img, side, side, photoW, photoH);
  // The photo sits slightly into the card: a hairline inner shadow on its edge.
  ctx.strokeStyle = "rgba(0,0,0,.10)"; ctx.lineWidth = 2; ctx.strokeRect(side + 1, side + 1, photoW - 2, photoH - 2);
  const y0 = side + photoH, room = H - y0;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillStyle = "#26201C";
  const names = displayNames(event.couple.first, event.couple.second);
  let size = 78; ctx.font = `600 ${size}px 'Warkah Strip Caveat', 'Caveat', cursive`;
  while (ctx.measureText(names).width > W - side * 3 && size > 40) { size -= 4; ctx.font = `600 ${size}px 'Warkah Strip Caveat', 'Caveat', cursive`; }
  ctx.save(); ctx.translate(W / 2, y0 + room * (caption ? 0.30 : 0.38)); ctx.rotate(-0.012); ctx.fillText(names, 0, 0, W - side * 2); ctx.restore();
  ctx.fillStyle = "#8A8178";
  ctx.font = "500 22px Jost, sans-serif";
  if ("letterSpacing" in ctx) ctx.letterSpacing = "3px";
  const sub = [event.dateLabel, event.hashtag?.toUpperCase(), from && t("dari {name}", { name: from })].filter(Boolean).join("   ·   ");
  ctx.fillText(sub, W / 2, y0 + room * (caption ? 0.56 : 0.70), W - side * 2);
  if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
  if (caption) {
    ctx.fillStyle = "#3A322C";
    ctx.font = "500 40px 'Warkah Strip Caveat', 'Caveat', cursive";
    wrapText(ctx, caption, W - side * 3).slice(0, 2).forEach((line, i) => ctx.fillText(line, W / 2, y0 + room * 0.78 + i * 42));
  }
  return toBlob(canvas);
}

/** Photo only: the picture with the chosen look and stickers, no frame ("Tiada"). */
export async function plain({ photo }) {
  const img = await loadImage(photo);
  const canvas = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height });
  canvas.getContext("2d").drawImage(img, 0, 0);
  return toBlob(canvas);
}

/**
 * Strip: 1 to 6 photos in a layout (vertical, side by side, one large with small ones, grids; see strip-layouts.js) between gold
 * lines, the couple's names underneath; cream or maroon paper. `layout` is a layout id; one that does not fit the photo count is ignored.
 */
export async function strip({ photos, event, tone = "strip-cream", from, layout }) {
  if (!Array.isArray(photos) || photos.length < 1 || photos.length > 6) throw new Error('invalid_strip_count');
  await fontsReady();
  await stripDesignReady(tone);
  const imgs = await Promise.all(photos.map(loadImage));
  const canvas = drawStrip({ images: imgs, event, tone, from, layout });
  try {
    const blob = await toBlob(canvas);
    if (!blob?.size) throw new Error('empty_render');
    if (blob.size > LIMITS.imageBytes) throw new Error('image_too_large');
    return blob;
  } finally { canvas.width = canvas.height = 0; }
}

/** Shared geometry/paint for cached editing previews and the original full-size export. */
export function drawStrip({ images: imgs, event, tone = "strip-cream", from, layout, width = W }) {
  if (stripDesign(tone)) return drawDesignedStrip({ images: imgs, event, tone, from, layout, width });
  const sty = stripStyle(tone === "cream" ? "strip-cream" : tone === "maroon" ? "strip-maroon" : tone, { ...pageTheme(), ink: cssVar("--ink", "#6B2119"), accent: cssVar("--accent", "#B98A3E") });
  const pad = sty.holes ? 96 : 56;
  const geo = stripGeometry(layoutFor(imgs.length, layout), { width: W, pad, gap: 24 });
  const nameBlock = 250;
  const H = Math.round(pad + geo.areaH + 24 + nameBlock);
  const canvas = Object.assign(document.createElement("canvas"), { width, height: Math.round(H * width / W) });
  const ctx = canvas.getContext("2d");
  ctx.scale(width / W, width / W);
  ctx.fillStyle = sty.paper;
  ctx.fillRect(0, 0, W, H);
  if (sty.holes) { // the film's sprocket holes, down both edges
    ctx.fillStyle = "#F5EDE0"; ctx.globalAlpha = 0.9;
    for (let y = 30; y < H - 30; y += 52) for (const x of [28, W - 28 - 26]) { ctx.beginPath(); ctx.roundRect(x, y, 26, 34, 6); ctx.fill(); }
    ctx.globalAlpha = 1;
  } else { ctx.strokeStyle = sty.line; ctx.lineWidth = 2; ctx.strokeRect(22, 22, W - 44, H - 44); }
  imgs.forEach((img, i) => {
    const c = geo.cells[i];
    if (img) cover(ctx, img, c.x, c.y, c.w, c.h);
    else { ctx.fillStyle = sty.sub; ctx.globalAlpha = .15; ctx.fillRect(c.x,c.y,c.w,c.h); ctx.globalAlpha = 1; ctx.fillStyle = sty.text; ctx.font = "500 40px Jost, sans-serif"; ctx.fillText(String(i + 1),c.x+20,c.y+55); }
    ctx.strokeStyle = sty.line; ctx.lineWidth = 3; ctx.strokeRect(c.x, c.y, c.w, c.h);
  });
  ctx.textAlign = "center";
  const top = H - nameBlock + 12;
  ctx.fillStyle = sty.text;
  ctx.font = "italic 500 67px 'Cormorant Garamond', Georgia, serif";
  ctx.fillText(`${displayNames(event.couple.first, event.couple.second)}`, W / 2, top + 90, W - pad * 2);
  ctx.fillStyle = sty.sub;
  ctx.font = "500 24px Jost, sans-serif";
  ctx.fillText([event.dateLabel, from && t("dari {name}", { name: from })].filter(Boolean).join("   ·   "), W / 2, top + 148, W - pad * 2);
  if (event.hashtag) { ctx.fillStyle = sty.line === "#3A302C" ? sty.sub : sty.line; ctx.fillText(event.hashtag, W / 2, top + 192, W - pad * 2); }
  return canvas;
}

/* ---------- themed frame: one ornament set per card theme (event.theme.name) ---------- */
const sprig = (ctx, x, y, dir, ink) => {
  ctx.save(); ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.globalAlpha = 0.55;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 50 * dir, y - 50, x + 90 * dir, y - 130); ctx.lineWidth = 3; ctx.stroke();
  for (let i = 1; i <= 5; i++) {
    ctx.save(); ctx.translate(x + i * 16 * dir, y - i * 26); ctx.rotate(dir * (0.9 + i * 0.05));
    ctx.beginPath(); ctx.ellipse(0, -10, 7, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.restore();
};

const heart = (ctx, x, y, size, color) => {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 20, size / 20); ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.bezierCurveTo(-14, -4, -8, -14, 0, -6); ctx.bezierCurveTo(8, -14, 14, -4, 0, 6); ctx.fill(); ctx.restore();
};

// corner flourish: two nested quarter arcs and a dot, drawn for the top-left corner then mirrored
const cornerFlourish = (ctx, W, H, inset, color) => {
  ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3;
  for (const [sx, sy, ox, oy] of [[1, 1, inset, inset], [-1, 1, W - inset, inset], [1, -1, inset, H - inset], [-1, -1, W - inset, H - inset]]) {
    ctx.save(); ctx.translate(ox, oy); ctx.scale(sx, sy);
    ctx.beginPath(); ctx.arc(0, 0, 58, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(14, 14, 6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
};

const archPath = (ctx, x, y, w, h) => {
  const r = w / 2;
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.closePath();
};

/** Themed frame: names, date, hashtag and a border in the couple's card theme (royal-gold, lover, glasshouse, enchanted-garden). */
export async function themed({ photo, event, from }) {
  await fontsReady();
  const img = await loadImage(photo);
  const theme = event.theme?.name || "enchanted-garden";
  const style = getComputedStyle(document.documentElement);
  const ink = style.getPropertyValue("--ink").trim() || "#2f4a2a";
  const soft = style.getPropertyValue("--soft").trim() || "#9dc0a4";
  const paper = style.getPropertyValue("--paper").trim() || "#f4f1ec";
  const accent = style.getPropertyValue("--accent").trim() || "#e11d48";
  const GOLD = "#b98a3e";
  const pad = 74;
  const photoW = W - pad * 2;
  const photoH = Math.round(photoW * (theme === "glasshouse" ? 1.32 : 1.2));
  const top0 = theme === "lover" ? pad + 44 : pad;
  const H = top0 + photoH + 270;
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");

  // background
  if (theme === "glasshouse") {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#eaf2ec"); g.addColorStop(1, "#f7faf6");
    ctx.fillStyle = g;
  } else if (theme === "royal-gold") ctx.fillStyle = "#fbf3df";
  else ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);

  // border (before the photo)
  if (theme === "royal-gold") {
    ctx.strokeStyle = ink; ctx.lineWidth = 6; ctx.strokeRect(20, 20, W - 40, H - 40);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.strokeRect(36, 36, W - 72, H - 72);
    cornerFlourish(ctx, W, H, 36, GOLD);
  } else if (theme === "glasshouse") {
    ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 14; ctx.strokeRect(24, 24, W - 48, H - 48);
    ctx.strokeStyle = soft; ctx.lineWidth = 2; ctx.strokeRect(34, 34, W - 68, H - 68);
  } else if (theme === "lover") {
    ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.setLineDash([2, 14]); ctx.lineCap = "round";
    ctx.strokeRect(26, 26, W - 52, H - 52); ctx.setLineDash([]);
  } else {
    ctx.strokeStyle = ink; ctx.lineWidth = 4; ctx.strokeRect(22, 22, W - 44, H - 44);
    ctx.strokeStyle = soft; ctx.lineWidth = 2; ctx.strokeRect(34, 34, W - 68, H - 68);
    ctx.fillStyle = ink;
    for (const [x, y] of [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]]) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-9, -9, 18, 18); ctx.restore();
    }
  }

  // photo
  ctx.save();
  if (theme === "glasshouse") { archPath(ctx, pad, top0, photoW, photoH); ctx.clip(); }
  cover(ctx, img, pad, top0, photoW, photoH);
  ctx.restore();
  ctx.strokeStyle = theme === "royal-gold" ? GOLD : ink;
  ctx.lineWidth = theme === "royal-gold" ? 5 : 3;
  if (theme === "glasshouse") { archPath(ctx, pad, top0, photoW, photoH); ctx.stroke(); } else ctx.strokeRect(pad, top0, photoW, photoH);

  // ornaments on / around the photo
  if (theme === "lover") {
    for (let i = 0; i < 9; i++) heart(ctx, pad + 30 + i * ((photoW - 60) / 8), 56 + (i % 2) * 8, 22, i % 2 ? accent : soft);
  } else if (theme !== "royal-gold" && theme !== "glasshouse") {
    sprig(ctx, pad + 6, H - 40, 1, ink); sprig(ctx, W - pad - 6, H - 40, -1, ink);
  }

  // names, date, hashtag, guest
  const textTop = top0 + photoH;
  ctx.textAlign = "center";
  ctx.fillStyle = theme === "royal-gold" ? ink : theme === "glasshouse" ? "#3c5a45" : ink;
  ctx.font = "italic 500 74px 'Cormorant Garamond', Georgia, serif";
  ctx.fillText(`${displayNames(event.couple.first, event.couple.second)}`, W / 2, textTop + 112, W - pad * 2);
  ctx.fillStyle = theme === "royal-gold" ? GOLD : ctx.fillStyle;
  ctx.font = "500 26px Jost, sans-serif";
  ctx.fillText(event.dateLabel, W / 2, textTop + 162);
  ctx.fillStyle = "#6d6d6d";
  ctx.font = "400 24px Jost, sans-serif";
  const foot = [event.hashtag, from && t("dari {name}", { name: from })].filter(Boolean).join("  ·  ");
  if (foot) ctx.fillText(foot, W / 2, textTop + 208, W - pad * 2);
  return toBlob(canvas);
}

/* ---------- the other single-photo frames: songket, botani, kertas, marun, minimal ---------- */
const STYLED = new Set(["songket", "botani", "kertas", "marun", "minimal"]);

// a band of gold diamonds across the canvas at height y, `bandH` tall, on the couple's colour
const songketBand = (ctx, y, bandH, ink) => {
  ctx.fillStyle = ink; ctx.fillRect(0, y, W, bandH);
  const step = bandH * 2, mid = y + bandH / 2;
  for (let x = step / 2; x < W + step; x += step) {
    ctx.fillStyle = "#E0C9A0"; ctx.beginPath(); ctx.moveTo(x, mid - bandH * 0.38); ctx.lineTo(x + bandH * 0.55, mid); ctx.lineTo(x, mid + bandH * 0.38); ctx.lineTo(x - bandH * 0.55, mid); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#B98A3E"; ctx.beginPath(); ctx.moveTo(x, mid - bandH * 0.16); ctx.lineTo(x + bandH * 0.26, mid); ctx.lineTo(x, mid + bandH * 0.16); ctx.lineTo(x - bandH * 0.26, mid); ctx.closePath(); ctx.fill();
  }
};

// fine paper grain, the same dots every time so a frame never flickers between redraws
const grain = (ctx, H) => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  ctx.save();
  for (let i = 0; i < 7000; i++) { ctx.fillStyle = `rgba(90, 60, 30, ${0.025 + rnd() * 0.04})`; ctx.fillRect(rnd() * W, rnd() * H, 2, 2); }
  ctx.restore();
};

/** One photo in the frame called `style`: names, date and hashtag underneath, ornaments in the couple's colours. */
export async function styled({ photo, event, from, style }) {
  await fontsReady();
  const img = await loadImage(photo);
  const ink = cssVar("--ink", "#6B2119");
  const soft = cssVar("--soft", "#E0C9A0");
  const paper = cssVar("--paper", "#F5EDE0");
  const accent = cssVar("--accent", "#B98A3E");
  const pad = 74;
  const photoW = W - pad * 2;
  const photoH = Math.round(photoW * 1.2);
  const band = 44;
  const top0 = style === "songket" ? pad + band : pad;
  const H = top0 + photoH + 260 + (style === "songket" ? band : 0);
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = style === "marun" ? ink : style === "minimal" ? "#FFFFFF" : style === "kertas" ? paper : "#FBF3E4";
  ctx.fillRect(0, 0, W, H);

  if (style === "songket") { songketBand(ctx, 0, band, ink); songketBand(ctx, H - band, band, ink); }
  if (style === "kertas") {
    grain(ctx, H);
    ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.lineWidth = 1.5; ctx.strokeRect(40, 40, W - 80, H - 80);
  }
  if (style === "botani") { ctx.strokeStyle = accent; ctx.lineWidth = 2; ctx.strokeRect(26, 26, W - 52, H - 52); }
  if (style === "minimal") { ctx.strokeStyle = "#D9D2C8"; ctx.lineWidth = 2; ctx.strokeRect(24, 24, W - 48, H - 48); }
  if (style === "marun") { ctx.strokeStyle = soft; ctx.lineWidth = 2; ctx.strokeRect(24, 24, W - 48, H - 48); }

  cover(ctx, img, pad, top0, photoW, photoH);
  ctx.strokeStyle = style === "marun" ? soft : style === "minimal" ? "#E7E1D8" : accent;
  ctx.lineWidth = style === "minimal" ? 2 : 4;
  ctx.strokeRect(pad, top0, photoW, photoH);

  if (style === "botani") {
    sprig(ctx, pad + 6, H - 40, 1, ink); sprig(ctx, W - pad - 6, H - 40, -1, ink);
    ctx.save(); ctx.translate(W, 0); ctx.rotate(Math.PI); sprig(ctx, pad + 6, H - 40, 1, ink); sprig(ctx, W - pad - 6, H - 40, -1, ink); ctx.restore();
  }

  const textTop = top0 + photoH;
  const light = style === "marun";
  ctx.textAlign = "center";
  ctx.fillStyle = light ? "#F5EDE0" : ink;
  ctx.font = `${style === "minimal" ? "500" : "italic 500"} ${style === "minimal" ? 58 : 74}px ${style === "minimal" ? "Jost, sans-serif" : "'Cormorant Garamond', Georgia, serif"}`;
  ctx.fillText(`${displayNames(event.couple.first, event.couple.second)}`, W / 2, textTop + 108, W - pad * 2);
  ctx.fillStyle = light ? soft : style === "minimal" ? "#8A7F72" : accent;
  ctx.font = "500 26px Jost, sans-serif";
  ctx.fillText(event.dateLabel, W / 2, textTop + 158);
  ctx.fillStyle = light ? "#E8D8C2" : "#6d6d6d";
  ctx.font = "400 24px Jost, sans-serif";
  const foot = [event.hashtag, from && t("dari {name}", { name: from })].filter(Boolean).join("  ·  ");
  if (foot) ctx.fillText(foot, W / 2, textTop + 204, W - pad * 2);
  return toBlob(canvas);
}

/** The couple's own frame: the guest's photo fills the 4:5 canvas and the couple's transparent PNG is laid over it. */
export async function customFrame({ photo, event }) {
  const img = await loadImage(photo);
  let overlay = null;
  if (event.frameOverlayUrl) {
    try { overlay = await new Promise((resolve, reject) => { const o = new Image(); o.crossOrigin = "anonymous"; o.onload = () => resolve(o); o.onerror = reject; o.src = event.frameOverlayUrl; }); } catch { /* the overlay did not load: the photo is still sent, just without it */ }
  }
  const canvas = Object.assign(document.createElement("canvas"), { width: 1000, height: 1250 });
  const ctx = canvas.getContext("2d");
  cover(ctx, img, 0, 0, 1000, 1250);
  if (overlay) ctx.drawImage(overlay, 0, 0, 1000, 1250);
  return toBlob(canvas);
}

/** A guide the couple can open in Canva or Photoshop: the exact size, with the edge zone marked. Not meant to be used as the frame itself. */
export function frameGuide() {
  const c = Object.assign(document.createElement("canvas"), { width: 1000, height: 1250 });
  const g = c.getContext("2d");
  g.fillStyle = "rgba(210, 40, 120, 0.18)"; g.fillRect(0, 0, 1000, 1250);
  g.clearRect(80, 80, 840, 1000);
  g.strokeStyle = "rgba(210, 40, 120, 0.9)"; g.lineWidth = 3; g.setLineDash([14, 10]); g.strokeRect(80, 80, 840, 1000);
  g.fillStyle = "rgba(120, 20, 70, 0.95)"; g.font = "500 34px Jost, sans-serif"; g.textAlign = "center";
  g.fillText("PANDUAN SAHAJA: padam lapisan ini", 500, 50);
  g.fillText("Bahagian tengah mesti lutsinar", 500, 1130);
  g.font = "500 28px Jost, sans-serif";
  g.fillText("1000 × 1250 piksel · PNG · latar lutsinar", 500, 1180);
  return new Promise((resolve) => c.toBlob(resolve, "image/png"));
}

/**
 * One call for every frame: `id` is a frame id (see src/lib/frame-list.js). `photos` is a list of picture URLs (strips use all of them,
 * the rest use the first). A strip id with one photo still makes a strip; a single-photo frame given several photos makes a strip too,
 * because that is what a guest who picked several pictures gets.
 */
export function renderFrame(id, { photos, event, from, caption = "", layout }) {
  if (id.startsWith("strip") || photos.length > 1) return strip({ photos, event, tone: id, from, layout });
  if (id === "none") return plain({ photo: photos[0] });
  if (id === "custom") return customFrame({ photo: photos[0], event });
  if (id === "themed") return themed({ photo: photos[0], event, from });
  if (STYLED.has(id)) return styled({ photo: photos[0], event, from, style: id });
  return polaroid({ photo: photos[0], event, caption, from });
}

/** A stand-in photograph (soft light, two figures) so the couple sees each frame on something before any guest has sent a photo. */
export function samplePhoto() {
  const c = Object.assign(document.createElement("canvas"), { width: 800, height: 960 });
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 800, 960);
  grad.addColorStop(0, "#F2D9B8"); grad.addColorStop(0.55, "#D9A98A"); grad.addColorStop(1, "#8A6A62");
  g.fillStyle = grad; g.fillRect(0, 0, 800, 960);
  g.fillStyle = "rgba(255, 255, 255, 0.28)"; g.beginPath(); g.arc(620, 200, 140, 0, Math.PI * 2); g.fill();
  for (const [x, hue] of [[300, "#5B3A3A"], [500, "#3E4A5B"]]) {
    g.fillStyle = hue; g.beginPath(); g.arc(x, 470, 70, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.roundRect(x - 110, 560, 220, 420, 90); g.fill();
  }
  return c.toDataURL("image/jpeg", 0.85);
}

/** A frame drawn on the stand-in photo, as an image Blob, for the couple's picker. */
export async function frameSample(id, event) {
  const photo = samplePhoto();
  return renderFrame(id, { photos: id.startsWith("strip") ? Array(stripDesign(id)?.photos || 2).fill(photo) : [photo], layout: stripDesign(id)?.photos === 4 ? "4v" : "3v", event, from: "" });
}

/* ---------- photo looks + stickers (applied to the photo before it goes into a frame) ---------- */
export const looks = () => [["none", t("Asal")], ["warm", t("Hangat")], ["bw", t("Hitam putih")], ["film", t("Filem")]];

// Pixel maths instead of ctx.filter: older iPhones ignore ctx.filter.
export function applyLook(ctx, w, h, look) {
  if (look === "none") return;
  const data = ctx.getImageData(0, 0, w, h);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    if (look === "bw") {
      const y = 0.299 * r + 0.587 * g + 0.114 * b;
      r = g = b = (y - 128) * 1.1 + 128;
    } else if (look === "warm") {
      r = r * 1.07 + 6; g = g * 1.02 + 2; b = b * 0.9;
    } else if (look === "film") {
      r = (r - 128) * 0.9 + 128 + 10; g = (g - 128) * 0.9 + 128 + 4; b = (b - 128) * 0.88 + 128 - 4;
      const n = (Math.random() - 0.5) * 26;
      r += n; g += n; b += n;
    }
    d[i] = r < 0 ? 0 : r > 255 ? 255 : r; d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g; d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }
  ctx.putImageData(data, 0, 0);
  if (look === "film") { // soft vignette
    const grad = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    grad.addColorStop(0, "rgba(0,0,0,0)"); grad.addColorStop(1, "rgba(0,0,0,0.38)");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, w, h);
  }
}

export function stickerOptions(event) {
  const initials = `${nameInitials(event.couple.first, event.couple.second)}`;
  return [
    ["initials", initials], ["date", event.dateLabel],
    ...(event.hashtag ? [["hashtag", event.hashtag]] : []),
    ["heart", "♥"]
  ];
}

/** Returns a JPEG data URL: `photoUrl` with the chosen look and sticker pills burned in. */
export async function decorate(photoUrl, { look = "none", stickers = [], event }) {
  if (look === "none" && !stickers.length) return photoUrl;
  const img = await loadImage(photoUrl);
  const canvas = Object.assign(document.createElement("canvas"), { width: img.width, height: img.height });
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0);
  applyLook(ctx, canvas.width, canvas.height, look);
  const labels = stickerOptions(event).filter(([k]) => stickers.includes(k));
  if (labels.length) {
    let size = Math.round(canvas.width * 0.05);
    const measure = () => {
      ctx.font = `500 ${size}px Jost, sans-serif`;
      const gap = size * 0.5;
      const padX = size * 0.7;
      const pills = labels.map(([k, text]) => ({ k, text, w: ctx.measureText(text).width + padX * 2 }));
      return { gap, pills, total: pills.reduce((sum, p) => sum + p.w, 0) + gap * (pills.length - 1) };
    };
    let m = measure();
    if (m.total > canvas.width * 0.92) { size = Math.floor(size * (canvas.width * 0.92) / m.total); m = measure(); } // shrink to fit
    ctx.textBaseline = "middle";
    const { gap, pills, total } = m;
    let x = Math.max(gap, (canvas.width - total) / 2);
    const y = canvas.height - size * 1.9;
    const ph = size * 1.7;
    const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#2f4a2a";
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#e11d48";
    for (const p of pills) {
      ctx.fillStyle = "rgba(255,255,255,0.88)";
      ctx.beginPath(); ctx.roundRect(x, y, p.w, ph, ph / 2); ctx.fill();
      ctx.fillStyle = p.k === "heart" ? accent : ink;
      ctx.textAlign = "center";
      ctx.fillText(p.text, x + p.w / 2, y + ph / 2 + 1);
      x += p.w + gap;
    }
  }
  return canvas.toDataURL("image/jpeg", 0.9);
}

/** Resize any image to at most `max` px on the long side (uploads from the phone gallery can be 12 MP). */
export async function shrink(srcUrl, max = 1600) {
  const img = await loadImage(srcUrl);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * s), height: Math.round(img.height * s) });
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return { url: canvas.toDataURL("image/jpeg", 0.9), width: canvas.width, height: canvas.height };
}

/* ---------- guestbook cards: a written wish with no photo, drawn as a card ---------- */
// Tones are shared with the CSS classes `tone-<key>` that style the same card on the wall and in the album.
export const CARD_TONES = {
  cream: { bg: "#FBF3E4", ink: "#4A3524", line: "#CDB88A" },
  maroon: { bg: "#6B2119", ink: "#F5EDE0", line: "#B98A3E" },
  taupe: { bg: "#E9DCCD", ink: "#3E2C26", line: "#A88D72" },
  night: { bg: "#2B1B18", ink: "#F5EDE0", line: "#B98A3E" },
  sage: { bg: "#E6EFE4", ink: "#2F4A2A", line: "#7EA787" },   // older cards
  rose: { bg: "#FBE9EE", ink: "#7A2E48", line: "#E08AA5" }    // older cards
};
export const cardToneOptions = () => [["cream", t("Krim")], ["maroon", t("Marun")], ["taupe", t("Taupe")], ["night", t("Malam")]];
export const toneOf = (m) => (CARD_TONES[m.frame] ? m.frame : "cream");

/** The wish as a shareable card image (1000 x 1250 JPEG). */
export async function messageCard({ event, name, message, tone = "cream" }) {
  await fontsReady();
  const c = CARD_TONES[tone] || CARD_TONES.cream;
  const H = 1250;
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = c.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = c.line;
  ctx.lineWidth = 4;
  ctx.strokeRect(50, 50, W - 100, H - 100);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(68, 68, W - 136, H - 136);
  ctx.textAlign = "center";
  ctx.fillStyle = c.line;
  ctx.font = "500 26px Jost, sans-serif";
  ctx.fillText(t("UCAPAN UNTUK PENGANTIN"), W / 2, 160);
  ctx.fillStyle = c.ink;
  ctx.font = "italic 500 67px 'Cormorant Garamond', Georgia, serif";
  ctx.fillText(`${displayNames(event.couple.first, event.couple.second)}`, W / 2, 260, W - 200);
  ctx.fillStyle = c.line;
  ctx.font = "500 64px Jost, sans-serif";
  ctx.fillText("❝", W / 2, 380);
  // shrink the type until the wish fits the card
  let size = 50;
  let lines;
  do {
    ctx.font = `italic ${size}px Lora, serif`;
    lines = wrapText(ctx, message, W - 240);
    size -= 3;
  } while (lines.length * (size + 24) > 520 && size > 24);
  ctx.fillStyle = c.ink;
  const lh = size + 3 + 18;
  const top = 470 + (520 - lines.length * lh) / 2;
  lines.forEach((line, i) => ctx.fillText(line, W / 2, top + i * lh + size));
  ctx.fillStyle = c.line;
  ctx.font = "500 30px Jost, sans-serif";
  ctx.fillText(`— ${name || t("Tetamu")}`, W / 2, 1060, W - 200);
  ctx.font = "400 24px Jost, sans-serif";
  ctx.fillText([event.dateLabel, event.hashtag].filter(Boolean).join("  ·  "), W / 2, 1130, W - 200);
  return toBlob(canvas);
}

/* ---------- Story format (1080 x 1920) for Instagram / WhatsApp status ---------- */
/** `image`: a finished picture blob (framed photo or wish card). Returns a JPEG blob with names, date and hashtag around it. */
export async function storyCard({ event, image, from }) {
  await fontsReady();
  const SW = 1080;
  const SH = 1920;
  const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  const ink = css("--ink", "#2f4a2a");
  const paper = css("--paper", "#f4f1ec");
  const accent = css("--accent", "#e11d48");
  const canvas = Object.assign(document.createElement("canvas"), { width: SW, height: SH });
  const ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, 0, SH);
  bg.addColorStop(0, ink); bg.addColorStop(1, "#14110f");
  ctx.fillStyle = bg; ctx.fillRect(0, 0, SW, SH);
  ctx.textAlign = "center";
  ctx.fillStyle = paper;
  ctx.font = "500 30px Jost, sans-serif";
  ctx.fillText(t("MAJLIS PERKAHWINAN"), SW / 2, 150);
  ctx.font = "italic 500 97px 'Cormorant Garamond', Georgia, serif";
  ctx.fillText(`${displayNames(event.couple.first, event.couple.second)}`, SW / 2, 290, SW - 120);
  ctx.fillStyle = cssVar("--soft", "#E0C9A0");
  ctx.font = "500 34px Jost, sans-serif";
  ctx.fillText(event.dateLabel, SW / 2, 350);
  const img = await loadImage(URL.createObjectURL(image));
  const maxW = SW - 160;
  const maxH = 1180;
  const s = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * s;
  const h = img.height * s;
  const x = (SW - w) / 2;
  const y = 420 + (maxH - h) / 2;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20;
  ctx.fillStyle = "#fff"; ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.drawImage(img, x, y, w, h);
  ctx.fillStyle = paper;
  ctx.font = "500 44px Jost, sans-serif";
  if (event.hashtag) ctx.fillText(event.hashtag, SW / 2, 1740, SW - 120);
  if (from) { ctx.fillStyle = "#b9b2a5"; ctx.font = "400 30px Jost, sans-serif"; ctx.fillText(t("dari {name}", { name: from }), SW / 2, 1800, SW - 120); }
  return toBlob(canvas);
}
