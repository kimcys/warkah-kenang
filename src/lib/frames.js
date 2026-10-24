// Frames drawn on a canvas (no image files): a polaroid (one photo + caption) and a photo strip (1 or 2 photos
// with the couple's names). Returns a JPEG blob, longest side <= 1600px, ready to upload.
const W = 1000;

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

/** Polaroid: white card, photo, couple names + date (or the guest's caption) underneath. */
export async function polaroid({ photo, event, caption, from }) {
  const img = await loadImage(photo);
  const pad = 56;
  const photoH = Math.round((W - pad * 2) * 1.18);
  const H = pad + photoH + 220;
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  cover(ctx, img, pad, pad, W - pad * 2, photoH);
  ctx.textAlign = "center";
  ctx.fillStyle = "#222";
  ctx.font = "600 44px Poppins, sans-serif";
  ctx.fillText(`${event.couple.firstFull} & ${event.couple.secondFull}`, W / 2, pad + photoH + 84, W - pad * 2);
  ctx.fillStyle = "#9a9a9a";
  ctx.font = "400 28px Poppins, sans-serif";
  ctx.fillText(from ? `${event.dateLabel}  ·  dari ${from}` : event.dateLabel, W / 2, pad + photoH + 130, W - pad * 2);
  if (caption) {
    ctx.fillStyle = "#555";
    ctx.font = "italic 26px Lora, serif";
    const lines = wrapText(ctx, `“${caption}”`, W - pad * 3).slice(0, 2);
    lines.forEach((line, i) => ctx.fillText(line, W / 2, pad + photoH + 176 + i * 34));
  }
  return toBlob(canvas);
}

/** Strip: 1 or 2 photos stacked, the couple's names in script, a leafy border; cream or sage paper. */
export async function strip({ photos, event, tone = "cream", from }) {
  const imgs = await Promise.all(photos.map(loadImage));
  const pad = 56;
  const cellW = W - pad * 2;
  const cellH = Math.round(cellW * 0.74);
  const gap = 36;
  const nameBlock = 260;
  const H = pad + imgs.length * cellH + (imgs.length - 1) * gap + gap + nameBlock;
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = tone === "sage" ? "#dfe9dc" : "#faf6ee";
  ctx.fillRect(0, 0, W, H);
  imgs.forEach((img, i) => cover(ctx, img, pad, pad + i * (cellH + gap), cellW, cellH));
  const ink = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim() || "#2f4a2a";
  // leaf sprigs in the corners
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.5;
  const sprig = (x, y, dir) => {
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 40 * dir, y - 60, x + 18 * dir, y - 120); ctx.lineWidth = 3; ctx.stroke();
    for (let i = 1; i <= 4; i++) {
      ctx.save(); ctx.translate(x + (14 - i * 2) * dir, y - i * 26); ctx.rotate(dir * (0.7 + i * 0.05));
      ctx.beginPath(); ctx.ellipse(0, -9, 6, 14, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  };
  sprig(pad + 8, H - 40, 1); sprig(W - pad - 8, H - 40, -1);
  ctx.globalAlpha = 1;
  ctx.textAlign = "center";
  ctx.fillStyle = ink;
  const top = H - nameBlock + 24;
  ctx.font = "92px 'Great Vibes', cursive";
  ctx.fillText(event.couple.first, W / 2, top + 70);
  ctx.font = "54px 'Great Vibes', cursive";
  ctx.fillText("&", W / 2, top + 126);
  ctx.font = "92px 'Great Vibes', cursive";
  ctx.fillText(event.couple.second, W / 2, top + 200);
  if (from) {
    ctx.fillStyle = "#6d6d6d";
    ctx.font = "26px Poppins, sans-serif";
    ctx.fillText(`dari ${from}`, W / 2, top + 236, W - pad * 2);
  }
  return toBlob(canvas);
}

/** Themed frame: a border in the couple's theme colours, ornament corners, names + date + hashtag. */
export async function themed({ photo, event, from }) {
  const img = await loadImage(photo);
  const style = getComputedStyle(document.documentElement);
  const ink = style.getPropertyValue("--ink").trim() || "#2f4a2a";
  const soft = style.getPropertyValue("--soft").trim() || "#9dc0a4";
  const paper = style.getPropertyValue("--paper").trim() || "#f4f1ec";
  const pad = 70;
  const photoH = Math.round((W - pad * 2) * 1.2);
  const H = pad + photoH + 270;
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = ink; ctx.lineWidth = 4;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.strokeStyle = soft; ctx.lineWidth = 2;
  ctx.strokeRect(34, 34, W - 68, H - 68);
  cover(ctx, img, pad, pad, W - pad * 2, photoH);
  ctx.strokeStyle = ink; ctx.lineWidth = 3;
  ctx.strokeRect(pad, pad, W - pad * 2, photoH);
  // small diamonds on the border corners
  ctx.fillStyle = ink;
  for (const [x, y] of [[22, 22], [W - 22, 22], [22, H - 22], [W - 22, H - 22]]) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 4); ctx.fillRect(-9, -9, 18, 18); ctx.restore();
  }
  ctx.textAlign = "center";
  const top = pad + photoH;
  ctx.font = "84px 'Great Vibes', cursive";
  ctx.fillText(`${event.couple.first} & ${event.couple.second}`, W / 2, top + 110, W - pad * 2);
  ctx.font = "500 26px Poppins, sans-serif";
  ctx.fillText(event.dateLabel, W / 2, top + 160);
  ctx.fillStyle = "#6d6d6d";
  ctx.font = "400 24px Poppins, sans-serif";
  const foot = [event.hashtag, from && `dari ${from}`].filter(Boolean).join("  ·  ");
  if (foot) ctx.fillText(foot, W / 2, top + 205, W - pad * 2);
  return toBlob(canvas);
}

/* ---------- photo looks + stickers (applied to the photo before it goes into a frame) ---------- */
export const LOOKS = [["none", "Asal"], ["warm", "Hangat"], ["bw", "Hitam putih"], ["film", "Filem"]];

// Pixel maths instead of ctx.filter: older iPhones ignore ctx.filter.
function applyLook(ctx, w, h, look) {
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
  const initials = `${event.couple.first[0]} & ${event.couple.second[0]}`;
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
      ctx.font = `600 ${size}px Poppins, sans-serif`;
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
