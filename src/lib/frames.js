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
export async function polaroid({ photo, event, caption }) {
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
  ctx.fillText(event.dateLabel, W / 2, pad + photoH + 130);
  if (caption) {
    ctx.fillStyle = "#555";
    ctx.font = "italic 26px Lora, serif";
    const lines = wrapText(ctx, `“${caption}”`, W - pad * 3).slice(0, 2);
    lines.forEach((line, i) => ctx.fillText(line, W / 2, pad + photoH + 176 + i * 34));
  }
  return toBlob(canvas);
}

/** Strip: 1 or 2 photos stacked, the couple's names in script, a leafy border; cream or sage paper. */
export async function strip({ photos, event, tone = "cream" }) {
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
  return toBlob(canvas);
}

/** Resize any image to at most `max` px on the long side (uploads from the phone gallery can be 12 MP). */
export async function shrink(srcUrl, max = 1600) {
  const img = await loadImage(srcUrl);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.round(img.width * s), height: Math.round(img.height * s) });
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return { url: canvas.toDataURL("image/jpeg", 0.9), width: canvas.width, height: canvas.height };
}
