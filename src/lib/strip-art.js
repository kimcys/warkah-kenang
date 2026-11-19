// The artwork of every designed photo strip. Each design imitates a real printed object (an airmail envelope, a cinema ticket, a till
// receipt, a library card...) and borrows that object's real details: perforations, tear lines, rubber stamps, ruled fields. Words come
// from the event (names, event name, date) and from fixed lines that go through t(), so a strip reads in Bahasa Malaysia or English.
// Barcodes, serial numbers and stamps are decoration only; nothing here is a working code, ticket or credential.
import { t } from './i18n.js';
import { C, text, rect, rule, cover, seeded, grain, vignette, inked, star, sparkle, heartPath, plane, pixelText, pixelWidth, pixelHeart } from './strip-kit.js';

const TAU = Math.PI * 2;

/**
 * Geometry per design. pad: photo-area inset; gap: between photos; top/bottom: room for the artwork; left/right: extra side bands;
 * grow: which end gets taller for long names; angles: tilt per photo; tail: [paper, ink] for the "from · #hashtag" line under the art.
 */
export const ART_SPECS = {
  post:       { pad: 96,  gap: 34,  top: 430, bottom: 420, tail: ['#F4ECDD', '#1F3A68'] },
  news:       { pad: 64,  gap: 60,  top: 500, bottom: 400, grow: 'top', tail: ['#F1ECE0', '#2B1B18'] },
  pass:       { pad: 60,  gap: 28,  top: 500, bottom: 400, tail: ['#FBF8F2', '#6B2119'] },
  ticket:     { pad: 100, gap: 24,  top: 420, bottom: 450, tail: ['#6B2119', '#F5EDE0'] },
  film:       { pad: 128, gap: 50,  top: 120, bottom: 300, tail: ['#17110E', '#E7B65C'] },
  premiere:   { pad: 116, gap: 30,  top: 380, bottom: 580, tail: ['#2E0B0A', '#F3D9A4'] },
  music:      { pad: 96,  gap: 28,  top: 200, bottom: 470, tail: ['#2A1513', '#E9D8C4'] },
  prints:     { pad: 150, gap: 160, top: 250, bottom: 300, angles: [-0.03, 0.025, -0.02, 0.028, -0.025, 0.02], tail: ['#EFE6D6', '#6B2119'] },
  receipt:    { pad: 140, gap: 34,  top: 600, bottom: 520, grow: 'top', tail: ['#E2DCD0', '#2B2B2B'] },
  stamps:     { pad: 160, gap: 120, top: 330, bottom: 250, grow: 'top', tail: ['#4A1512', '#F0DCC8'] },
  photograph: { pad: 140, gap: 34,  top: 340, bottom: 460, tail: ['#5A1A16', '#F0DCC8'] },
  torn:       { pad: 136, gap: 80,  top: 250, bottom: 400, tail: ['#FBFAF7', '#2B2B2B'] },
  library:    { pad: 50,  gap: 44,  top: 480, bottom: 200, left: 200, right: 30, grow: 'top', tail: ['#F2ECDC', '#2D4E9B'] },
  lace:       { pad: 166, gap: 36,  top: 230, bottom: 340, tail: ['#2E1812', '#EFE3D0'] },
  favourite:  { pad: 136, gap: 84,  top: 140, bottom: 450, tail: ['#A61F2A', '#FBE3E0'] },
  gingham:    { pad: 126, gap: 64,  top: 340, bottom: 300, grow: 'top', tail: ['#FFFFFF', '#B03A62'] },
  savepoint:  { pad: 84,  gap: 110, top: 400, bottom: 420, tail: ['#16133A', '#F472B6'] },
  stripes:    { pad: 126, gap: 60,  top: 420, bottom: 340, tail: ['#FBF4EA', '#B5553A'] },
  confetti:   { pad: 96,  gap: 46,  top: 390, bottom: 270, grow: 'top', tail: ['#FFFDF9', '#6B2119'] },
  passport:   { pad: 120, gap: 56,  top: 360, bottom: 340, grow: 'top', tail: ['#EDE6D6', '#7A1F1F'] },
  hearts:     { pad: 126, gap: 58,  top: 270, bottom: 400, tail: ['#FDF1E6', '#8E2A24'] },
  washi:      { pad: 136, gap: 96,  top: 210, bottom: 360, angles: [-0.035, 0.03, -0.022, 0.034, -0.028, 0.02], tail: ['#D2AD84', '#2B1B18'] },
  admit:      { pad: 96,  gap: 30,  top: 300, bottom: 500, tail: ['#141012', '#D9B36A'] },
  magazine:   { pad: 72,  gap: 36,  top: 470, bottom: 400, grow: 'top', tail: ['#FFFDF9', '#141012'] },
  moment:     { pad: 116, gap: 26,  top: 150, bottom: 150, left: 220, grow: 'none', tail: ['#F1EBDD', '#141012'] },
  letters:    { pad: 56,  gap: 28,  top: 76,  bottom: 270, right: 250, tail: ['#E7DCCB', '#2B1B18'] },
  ourstory:   { pad: 56,  gap: 44,  top: 90,  bottom: 360, right: 180, tail: ['#FFFFFF', '#141012'] },
  capture:    { pad: 72,  gap: 30,  top: 450, bottom: 270, tail: ['#0E0E0E', '#F8F8F6'] },
  happy:      { pad: 104, gap: 46,  top: 260, bottom: 440, tail: ['#FFFFFF', '#141012'] },
  series:     { pad: 50,  gap: 66,  top: 150, bottom: 250, right: 170, tail: ['#FFFFFF', '#D6336C'] }
};

// --- shared pieces ---------------------------------------------------------------------------------------------------------------

/** The photo, or an empty numbered slot in previews (never a sample photograph). */
function photo(ctx, img, c, i, radius = 0) {
  ctx.save();
  if (radius) { ctx.beginPath(); ctx.roundRect(c.x, c.y, c.w, c.h, radius); ctx.clip(); }
  if (img) cover(ctx, img, c);
  else { rect(ctx, c.x, c.y, c.w, c.h, '#D8C6AE'); text(ctx, String(i + 1), c.x, c.y + c.h / 2 - 24, c.w, 55, { size: 32, color: '#5E4636', family: 'mono' }); }
  ctx.restore();
}
function round(ctx, x, y, w, h, r, fill, stroke, lw = 2) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
function shadowed(ctx, blur, dy, color, fn) { ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur; ctx.shadowOffsetY = dy; fn(); ctx.restore(); }
const bounds = (cells) => ({ x: Math.min(...cells.map((c) => c.x)), y: Math.min(...cells.map((c) => c.y)), r: Math.max(...cells.map((c) => c.x + c.w)), b: Math.max(...cells.map((c) => c.y + c.h)) });
const join = (...parts) => parts.filter(Boolean).join('  ·  ');
const two = (i) => String(i + 1).padStart(2, '0');
/** Serial-looking digits from the date ("20 Jun 2027" → "2027 0620"); decoration, not an identifier. */
function serial(date) { let h = 7; for (const ch of String(date || 'kenangan')) h = (h * 31 + ch.charCodeAt(0)) % 999983; return String(h).padStart(6, '0'); }
/** A three-letter "airport code" from a name (AIM, ALY); KNG when the name has no Latin letters. */
function code(name) { const s = String(name || '').normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase(); return s.slice(0, 3) || 'KNG'; }
const label = (ctx, value, x, y, w, size, color, align = 'center', family = 'mono', weight = '500') => text(ctx, value, x, y, w, size * 1.6, { size, min: Math.min(size, 16), family, weight, color, align, track: 0.16 });

/** A postage-stamp edge: a box whose border is punched with round holes in the colour behind it. */
function perforated(ctx, x, y, w, h, fill, hole, r = 9) {
  rect(ctx, x, y, w, h, fill); ctx.fillStyle = hole;
  const nx = Math.max(2, Math.round(w / (r * 3))), ny = Math.max(2, Math.round(h / (r * 3)));
  for (let i = 0; i <= nx; i++) for (const b of [y, y + h]) { ctx.beginPath(); ctx.arc(x + (w * i) / nx, b, r, 0, TAU); ctx.fill(); }
  for (let j = 0; j <= ny; j++) for (const a of [x, x + w]) { ctx.beginPath(); ctx.arc(a, y + (h * j) / ny, r, 0, TAU); ctx.fill(); }
}
/** A tear line across the strip: notches cut from both edges and a row of perforation dashes. */
function tearLine(ctx, y, x0, x1, notch, color, dashColor) {
  ctx.fillStyle = notch; for (const x of [x0, x1]) { ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.fill(); }
  rule(ctx, y, x0 + 36, x1 - x0 - 72, dashColor || color, [10, 9], 3);
}
/** A barcode drawn from bars (decoration only): seeded widths so it is stable. */
function bars(ctx, x, y, w, h, color, seed = 7) {
  const rnd = seeded(seed); ctx.fillStyle = color; let cx = x;
  while (cx < x + w - 4) { const bw = [2, 2, 3, 4, 6][Math.floor(rnd() * 5)]; if (rnd() > 0.35) ctx.fillRect(cx, y, Math.min(bw, x + w - cx), h); cx += bw + [2, 3, 4][Math.floor(rnd() * 3)]; }
}
/** Scalloped edge: a row of half circles along y, pointing down (dir 1) or up (-1). */
function scallops(ctx, x0, x1, y, r, color, dir = 1) { ctx.fillStyle = color; for (let x = x0 + r; x < x1 + r; x += r * 2) { ctx.beginPath(); ctx.arc(x, y, r, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : TAU); ctx.fill(); } }
/** A strip of washi tape with torn zigzag ends and a faint print. */
function tape(ctx, cx, cy, w, h, angle, color, stripe) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(angle); ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, -h / 2); for (let y = -h / 2; y < h / 2; y += h / 5) { ctx.lineTo(w / 2 - 5, y + h / 10); ctx.lineTo(w / 2, y + h / 5); }
  ctx.lineTo(-w / 2, h / 2); for (let y = h / 2; y > -h / 2; y -= h / 5) { ctx.lineTo(-w / 2 + 5, y - h / 10); ctx.lineTo(-w / 2, y - h / 5); }
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  if (stripe) { ctx.clip(); ctx.fillStyle = stripe; for (let x = -w; x < w; x += 16) { ctx.save(); ctx.translate(x, 0); ctx.rotate(0.6); ctx.fillRect(-3, -h, 6, h * 2); ctx.restore(); } }
  ctx.restore();
}
/** A circular postmark: two rings, a date across the middle and wavy cancellation lines to one side. */
function postmark(ctx, x, y, r, date, color, seed, waveLen = 3.2) {
  const waves = waveLen > 0, w = r * 2 + (waves ? r * waveLen : 0) + 20, h = r * 2 + 20;
  inked(ctx, x + (waves ? (r * waveLen) / 2 : 0), y, w, h, { color, angle: -0.12, alpha: 0.78, seed }, (s) => {
    const cx = r + 10, cy = r + 10; s.lineWidth = 4; s.beginPath(); s.arc(cx, cy, r, 0, TAU); s.stroke(); s.lineWidth = 2; s.beginPath(); s.arc(cx, cy, r - 12, 0, TAU); s.stroke();
    s.fillRect(cx - r + 14, cy - 22, r * 2 - 28, 3); s.fillRect(cx - r + 14, cy + 20, r * 2 - 28, 3);
    text(s, date || t('KENANGAN'), cx - r + 16, cy - 15, r * 2 - 32, 30, { size: 24, min: 12, family: 'mono', weight: '500', color });
    text(s, t('KENANGAN'), cx - r + 20, cy - r + 18, r * 2 - 40, 22, { size: 17, min: 10, family: 'mono', color, track: 0.2 });
    if (waves) { s.lineWidth = 4; for (let k = 0; k < 5; k++) { s.beginPath(); for (let px = 0; px <= r * waveLen; px += 4) { const py = cy - 36 + k * 18 + Math.sin(px / 16) * 6; px ? s.lineTo(r * 2 + 18 + px, py) : s.moveTo(r * 2 + 18, py); } s.stroke(); } }
  });
}

// --- the designs -------------------------------------------------------------------------------------------------------------------

const ART = {
  // Airmail envelope: chevron border on all four sides, the blue "par avion" label, a perforated stamp under a postmark, and an
  // address block written by hand on ruled lines.
  post(ctx, g, images, { seal }) {
    const { H, footer, top } = g, { names, date, event: label_ } = g.identity;
    rect(ctx, 0, 0, 1000, H, '#F4ECDD'); grain(ctx, 0, 0, 1000, H, { seed: 1 });
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 1000, H); ctx.rect(30, 30, 940, H - 60); ctx.clip('evenodd');
    const colours = ['#B5262C', '#F4ECDD', '#1F3A68', '#F4ECDD'];
    for (let a = -H, k = 0; a < 1000 + H; a += 34, k++) { ctx.fillStyle = colours[k % 4]; ctx.beginPath(); ctx.moveTo(a, 0); ctx.lineTo(a + 34, 0); ctx.lineTo(a + 34 - H, H); ctx.lineTo(a - H, H); ctx.fill(); }
    ctx.restore();
    round(ctx, 70, 72, 330, 74, 6, '#1F3A68');
    text(ctx, 'PAR AVION', 70, 82, 330, 32, { size: 30, family: 'body', weight: '600', color: '#F4ECDD', track: 0.22 });
    text(ctx, t('POS UDARA'), 70, 114, 330, 24, { size: 19, family: 'mono', color: '#C9D4E8', track: 0.3 });
    // Stamp, then the postmark over its corner.
    const sx = 742, sy = 64, sw = 178, sh = 214;
    shadowed(ctx, 8, 3, '#2B1B1830', () => perforated(ctx, sx, sy, sw, sh, '#FFFDF8', '#F4ECDD', 8));
    rect(ctx, sx + 16, sy + 16, sw - 32, sh - 62, '#EBDCC8'); ctx.strokeStyle = '#6B2119'; ctx.lineWidth = 2; ctx.strokeRect(sx + 22, sy + 22, sw - 44, sh - 74);
    if (seal) ctx.drawImage(seal, sx + sw / 2 - 56, sy + 30, 112, 112);
    text(ctx, t('KENANGAN'), sx + 10, sy + sh - 40, sw - 20, 24, { size: 17, family: 'body', weight: '600', color: '#6B2119', track: 0.18 });
    postmark(ctx, 676, 196, 72, date, '#2C2C3A', 41, 1.6);
    text(ctx, names, 70, 300, 860, top - 330, { size: 86, min: 40, family: 'serif', italic: true, weight: '500', color: '#1F2A44', valign: 'middle' });
    g.cells.forEach((c, i) => { shadowed(ctx, 10, 4, '#2B1B1833', () => rect(ctx, c.x - 14, c.y - 14, c.w + 28, c.h + 28, '#FFFDF8')); photo(ctx, images[i], c, i); });
    // Address block.
    const y0 = footer + 54;
    label(ctx, t('KEPADA'), 76, y0, 300, 22, '#1F3A68', 'left');
    const lines = [[names, 52], [label_, 40], [date, 40]];
    lines.forEach(([v, size], k) => { const ly = y0 + 52 + k * 86; text(ctx, v, 80, ly, 560, 74, { size, min: 24, family: 'hand', weight: '600', color: '#1F2A44', align: 'left', valign: 'bottom' }); rule(ctx, ly + 78, 76, 600, '#1F3A6866', [], 2); });
    if (seal) { ctx.save(); ctx.translate(820, H - 190); ctx.rotate(-0.18); ctx.drawImage(seal, -82, -82, 164, 164); ctx.restore(); }
  },

  // A newspaper front page: masthead, dateline, headline and deck, captioned photos and two ruled columns of copy.
  news(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, ink = '#1D1A17';
    rect(ctx, 0, 0, 1000, H, '#F1ECE0'); grain(ctx, 0, 0, 1000, H, { seed: 2, amount: 1.2 });
    label(ctx, t('EDISI KHAS'), 60, 36, 300, 20, ink, 'left'); label(ctx, t('BIL. 01'), 640, 36, 300, 20, ink, 'right');
    rule(ctx, 70, 60, 880, ink, [], 1.5);
    text(ctx, t('Warta Kenangan'), 40, 84, 920, 120, { size: 112, min: 60, family: 'news', weight: '700', color: ink });
    rule(ctx, 214, 60, 880, ink, [], 5); rule(ctx, 224, 60, 880, ink, [], 1.5);
    label(ctx, date, 60, 236, 280, 21, ink, 'left'); label(ctx, t('EDISI KENANGAN'), 340, 236, 320, 21, ink); label(ctx, t('PERCUMA'), 660, 236, 280, 21, ink, 'right');
    rule(ctx, 274, 60, 880, ink, [], 1.5);
    const deckH = 56, headH = top - 300 - deckH - 40;
    text(ctx, names, 50, 296, 900, headH, { size: 92, min: 40, family: 'serif', weight: '700', color: ink, lineHeight: 1.02, valign: 'middle' });
    text(ctx, label_ ? t('{event} berlangsung dengan meriah', { event: label_ }) : t('Detik bersejarah dirakam tetamu'), 70, top - deckH - 34, 860, deckH, { size: 36, min: 22, family: 'serif', italic: true, color: '#3B342D' });
    cells.forEach((c, i) => {
      photo(ctx, images[i], c, i); ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.strokeRect(c.x, c.y, c.w, c.h);
      const cap = i === 0 ? t('Foto {n}. Detik dirakam oleh tetamu.', { n: 1 }) : t('Foto {n}.', { n: i + 1 });
      text(ctx, cap, c.x, c.y + c.h + 8, c.w, 30, { size: 21, min: 14, family: 'serif', italic: true, color: '#4A433B', align: 'left' });
    });
    const y0 = footer + 50; rule(ctx, y0, 60, 880, ink, [], 1.5);
    const colW = 420;
    text(ctx, t('Para tetamu berkumpul untuk meraikan {names}. Setiap gambar dalam jalur ini dirakam sendiri oleh tetamu, detik demi detik.', { names: names || t('tuan rumah') }), 60, y0 + 26, colW, 250, { size: 31, min: 18, family: 'serif', color: ink, align: 'left', lineHeight: 1.3 });
    ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(500, y0 + 24); ctx.lineTo(500, H - 90); ctx.stroke();
    text(ctx, t('Simpan keratan ini. Suatu hari nanti, ia menjadi berita paling berharga dalam album keluarga.'), 520, y0 + 26, colW, 250, { size: 31, min: 18, family: 'serif', color: ink, align: 'left', lineHeight: 1.3 });
    rule(ctx, H - 70, 60, 880, ink, [], 5);
    text(ctx, t('Bersambung di halaman hati'), 520, H - 58, 420, 30, { size: 20, family: 'serif', italic: true, color: ink, align: 'right' });
  },

  // A boarding pass: airline band, route codes from the names, fields, a tear line and a stub with a barcode.
  pass(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, maroon = '#6B2119', ink = '#2B1B18', soft = '#8A7766';
    const [first, second] = names.split(' & ');
    rect(ctx, 0, 0, 1000, H, '#FBF8F2'); grain(ctx, 0, 0, 1000, H, { seed: 3, amount: 0.7 });
    rect(ctx, 0, 0, 1000, 128, maroon);
    text(ctx, t('PAS MASUK'), 56, 30, 500, 44, { size: 40, family: 'body', weight: '600', color: '#F5EDE0', align: 'left', track: 0.18 });
    text(ctx, t('KELAS KENANGAN'), 56, 80, 500, 26, { size: 19, family: 'mono', color: '#E7C9BE', align: 'left', track: 0.28 });
    plane(ctx, 900, 64, 76, '#F5EDE0', 0);
    const from = code(first), to = second ? code(second) : code(label_);
    text(ctx, from, 56, 158, 330, 110, { size: 112, family: 'body', weight: '600', color: ink, align: 'left' });
    text(ctx, to, 614, 158, 330, 110, { size: 112, family: 'body', weight: '600', color: ink, align: 'right' });
    text(ctx, first || '', 56, 276, 330, 30, { size: 22, min: 14, family: 'mono', color: soft, align: 'left' });
    text(ctx, second || label_, 614, 276, 330, 30, { size: 22, min: 14, family: 'mono', color: soft, align: 'right' });
    ctx.save(); ctx.strokeStyle = maroon; ctx.lineWidth = 3; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.moveTo(340, 222); ctx.quadraticCurveTo(500, 150, 660, 222); ctx.stroke(); ctx.restore();
    plane(ctx, 500, 186, 54, maroon, 0);
    const fy = top - 150; rule(ctx, fy - 16, 56, 888, '#D9CFC2');
    [[t('TARIKH'), date], [t('MAJLIS'), label_], [t('KERUSI'), '01A']].forEach(([k, v], n) => {
      const x = 56 + n * 300, w = n === 1 ? 300 : 280;
      label(ctx, k, x, fy, w, 18, soft, 'left'); text(ctx, v || '-', x, fy + 34, w - 20, 76, { size: 30, min: 18, family: 'body', weight: '600', color: ink, align: 'left' });
    });
    cells.forEach((c, i) => photo(ctx, images[i], c, i, 10));
    tearLine(ctx, footer + 50, 0, 1000, '#E6DED1', maroon, '#C9B8A6');
    label(ctx, t('PENUMPANG'), 56, footer + 88, 400, 18, soft, 'left');
    text(ctx, names, 56, footer + 120, 888, 110, { size: 52, min: 26, family: 'serif', italic: true, color: maroon, align: 'left' });
    bars(ctx, 56, H - 156, 888, 88, ink, 11);
    text(ctx, t('Pas hiasan, bukan tiket perjalanan.'), 56, H - 58, 888, 26, { size: 17, family: 'mono', color: soft, align: 'left' });
  },

  // A numbered cinema ticket: cream card on maroon with notches, a double border, the feature title, and a perforated stub.
  ticket(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, maroon = '#6B2119', cream = '#F7EFE2', red = '#B3262E';
    rect(ctx, 0, 0, 1000, H, maroon); grain(ctx, 0, 0, 1000, H, { seed: 4, dark: true });
    round(ctx, 34, 34, 932, H - 68, 26, cream); grain(ctx, 34, 34, 932, H - 68, { seed: 5, amount: 0.6 });
    ctx.strokeStyle = maroon; ctx.lineWidth = 3; ctx.strokeRect(58, 58, 884, H - 116); ctx.lineWidth = 1.5; ctx.strokeRect(68, 68, 864, H - 136);
    label(ctx, t('TIKET WAYANG'), 90, 98, 820, 22, maroon);
    star(ctx, 300, 113, 10, C.gold); star(ctx, 700, 113, 10, C.gold);
    text(ctx, label_ || t('Tayangan Khas'), 90, 146, 820, top - 260, { size: 84, min: 40, family: 'serif', italic: true, weight: '600', color: maroon, valign: 'middle', lineHeight: 1.05 });
    label(ctx, join(t('TAYANGAN KHAS'), date), 90, top - 98, 820, 21, '#5E4636');
    for (const x of [86, 914]) { ctx.save(); ctx.translate(x, top + 40); ctx.rotate(x < 500 ? -Math.PI / 2 : Math.PI / 2); text(ctx, `No ${serial(date)}`, -160, -14, 320, 30, { size: 22, family: 'mono', color: red, track: 0.12 }); ctx.restore(); }
    cells.forEach((c, i) => { photo(ctx, images[i], c, i); ctx.strokeStyle = maroon; ctx.lineWidth = 2; ctx.strokeRect(c.x, c.y, c.w, c.h); });
    const ty = footer + 48; ctx.fillStyle = maroon; for (const x of [34, 966]) { ctx.beginPath(); ctx.arc(x, ty, 26, 0, TAU); ctx.fill(); }
    rule(ctx, ty, 70, 860, maroon, [10, 9], 3);
    label(ctx, t('MASUK SEORANG'), 90, ty + 40, 820, 26, maroon, 'center', 'body', '600');
    text(ctx, names, 100, ty + 90, 800, footer > 0 ? g.bottom - 290 : 120, { size: 58, min: 28, family: 'serif', italic: true, color: '#2B1B18', valign: 'middle' });
    [[t('BARIS'), 'A'], [t('KERUSI'), '07'], [t('TARIKH'), date]].forEach(([k, v], n) => {
      const x = 100 + n * 270; label(ctx, k, x, H - 170, 260, 17, '#8A6F5E'); text(ctx, v, x, H - 136, 260, 40, { size: 30, min: 16, family: 'mono', weight: '500', color: maroon });
    });
  },

  // A strip of film: real rounded sprocket holes, edge printing, frame numbers with arrows, and the names in the leader.
  film(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_ } = g.identity, amber = '#E7B65C', base = '#17110E';
    rect(ctx, 0, 0, 1000, H, base); grain(ctx, 0, 0, 1000, H, { seed: 6, dark: true, amount: 1.3 }); vignette(ctx, 0, 0, 1000, H, 0.45);
    ctx.fillStyle = '#EDE3D2';
    for (let y = 22; y < H - 40; y += 62) for (const x of [26, 932]) { ctx.beginPath(); ctx.roundRect(x, y, 42, 32, 6); ctx.fill(); }
    const edge = `WARKAH 400   ${t('KENANGAN')}   ${serial(date)}   `;
    for (const [x, rot] of [[94, -Math.PI / 2], [906, Math.PI / 2]]) { ctx.save(); ctx.translate(x, H / 2); ctx.rotate(rot); text(ctx, edge.repeat(Math.ceil(H / 520)), -H / 2, -12, H, 26, { size: 17, min: 12, family: 'mono', color: amber, track: 0.1 }); ctx.restore(); }
    cells.forEach((c, i) => {
      photo(ctx, images[i], c, i); ctx.strokeStyle = '#000'; ctx.lineWidth = 4; ctx.strokeRect(c.x, c.y, c.w, c.h);
      text(ctx, `▸ ${i + 1}`, c.x, c.y + c.h + 8, 120, 28, { size: 20, family: 'mono', color: amber, align: 'left' });
      text(ctx, `${i + 1}A`, c.x + c.w - 120, c.y + c.h + 8, 120, 28, { size: 20, family: 'mono', color: amber, align: 'right' });
    });
    text(ctx, names, 120, footer + 64, 760, g.bottom - 180, { size: 64, min: 30, family: 'serif', italic: true, color: '#F3E7D3', valign: 'middle' });
    text(ctx, join(label_, date), 120, H - 100, 760, 34, { size: 24, min: 16, family: 'mono', color: amber, track: 0.06 });
  },

  // Premiere night: velvet curtain, a marquee box ringed with bulbs, gold-framed photos and a chalk clapperboard.
  premiere(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, gold = '#D9B36A';
    const curtain = ctx.createLinearGradient(0, 0, 1000, 0);
    for (let k = 0; k <= 14; k++) { curtain.addColorStop(k / 14, k % 2 ? '#5C1412' : '#7E1E1A'); }
    ctx.fillStyle = curtain; ctx.fillRect(0, 0, 1000, H); grain(ctx, 0, 0, 1000, H, { seed: 7, dark: true }); vignette(ctx, 0, 0, 1000, H, 0.55);
    // Marquee.
    const mx = 56, my = 40, mw = 888, mh = top - 90;
    round(ctx, mx, my, mw, mh, 22, '#1E0907'); round(ctx, mx + 10, my + 10, mw - 20, mh - 20, 16, null, gold, 3);
    const bulbs = (x, y) => { const glow = ctx.createRadialGradient(x, y, 0, x, y, 16); glow.addColorStop(0, '#FFF4CF'); glow.addColorStop(0.45, '#FFD878'); glow.addColorStop(1, 'rgba(255,200,90,0)'); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, y, 16, 0, TAU); ctx.fill(); };
    for (let x = mx + 26; x <= mx + mw - 20; x += 44) { bulbs(x, my + 26); bulbs(x, my + mh - 26); }
    for (let y = my + 70; y <= my + mh - 60; y += 44) { bulbs(mx + 26, y); bulbs(mx + mw - 26, y); }
    label(ctx, t('TAYANGAN PERDANA'), mx + 60, my + 62, mw - 120, 26, gold, 'center', 'body', '600');
    text(ctx, names, mx + 70, my + 106, mw - 140, mh - 200, { size: 80, min: 36, family: 'serif', italic: true, color: '#FBEBD0', valign: 'middle', lineHeight: 1.05 });
    text(ctx, join(label_, date), mx + 70, my + mh - 86, mw - 140, 34, { size: 22, min: 15, family: 'mono', color: gold, track: 0.08 });
    cells.forEach((c, i) => { rect(ctx, c.x - 12, c.y - 12, c.w + 24, c.h + 24, '#140605'); ctx.strokeStyle = gold; ctx.lineWidth = 3; ctx.strokeRect(c.x - 12, c.y - 12, c.w + 24, c.h + 24); photo(ctx, images[i], c, i); });
    // Clapperboard.
    const bx = 100, by = footer + 170, bw = 800, bh = g.bottom - 220;
    ctx.save(); ctx.translate(bx, by - 8); ctx.rotate(-0.08);
    rect(ctx, 0, -64, bw, 64, '#1B1B1B'); ctx.save(); ctx.beginPath(); ctx.rect(0, -64, bw, 64); ctx.clip(); ctx.fillStyle = '#F2EDE4'; for (let x = -40; x < bw + 60; x += 100) { ctx.beginPath(); ctx.moveTo(x, -64); ctx.lineTo(x + 50, -64); ctx.lineTo(x + 20, 0); ctx.lineTo(x - 30, 0); ctx.fill(); } ctx.restore();
    ctx.restore();
    rect(ctx, bx, by, bw, bh, '#1F1F1F'); ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, 64); ctx.clip(); ctx.fillStyle = '#F2EDE4'; for (let x = bx - 40; x < bx + bw + 60; x += 100) { ctx.beginPath(); ctx.moveTo(x, by); ctx.lineTo(x + 50, by); ctx.lineTo(x + 20, by + 64); ctx.lineTo(x - 30, by + 64); ctx.fill(); } ctx.restore();
    const chalk = 'rgba(244,238,226,.9)', rowH = (bh - 64) / 3; ctx.strokeStyle = 'rgba(244,238,226,.55)'; ctx.lineWidth = 2;
    for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(bx, by + 64 + rowH * k); ctx.lineTo(bx + bw, by + 64 + rowH * k); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(bx + bw / 2, by + 64 + rowH * 2); ctx.lineTo(bx + bw / 2, by + bh); ctx.stroke();
    const cell = (k, v, x, y, w) => { text(ctx, k, x + 18, y + 10, w - 36, 22, { size: 16, family: 'mono', color: 'rgba(244,238,226,.6)', align: 'left', track: 0.2 }); text(ctx, v, x + 18, y + 32, w - 36, rowH - 40, { size: 40, min: 20, family: 'hand', weight: '600', color: chalk, align: 'left', valign: 'middle' }); };
    cell(t('PRODUKSI'), names, bx, by + 64, bw); cell(t('ADEGAN'), label_ || '-', bx, by + 64 + rowH, bw);
    cell(t('TARIKH'), date || '-', bx, by + 64 + rowH * 2, bw / 2); cell(t('TAKE'), '1', bx + bw / 2, by + 64 + rowH * 2, bw / 2);
  },

  // A music player: album-art photos, the names as the song title, a progress bar running to "forever" and drawn controls.
  music(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_ } = g.identity, cream = '#F6E9DA';
    const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#7A2A22'); bg.addColorStop(0.55, '#4A1915'); bg.addColorStop(1, '#2A1513');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, 1000, H); grain(ctx, 0, 0, 1000, H, { seed: 8, dark: true });
    ctx.strokeStyle = cream; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(78, 86); ctx.lineTo(100, 108); ctx.lineTo(122, 86); ctx.stroke();
    for (let k = 0; k < 3; k++) { ctx.fillStyle = cream; ctx.beginPath(); ctx.arc(890 + k * 18, 97, 5, 0, TAU); ctx.fill(); }
    label(ctx, t('SEDANG DIMAINKAN'), 200, 62, 600, 20, 'rgba(246,233,218,.7)');
    text(ctx, label_ || t('Kenangan'), 200, 96, 600, 40, { size: 28, min: 18, family: 'body', weight: '600', color: cream });
    cells.forEach((c, i) => { shadowed(ctx, 30, 14, 'rgba(0,0,0,.45)', () => round(ctx, c.x, c.y, c.w, c.h, 18, '#000')); photo(ctx, images[i], c, i, 18); });
    const y0 = footer + 60;
    text(ctx, names, 96, y0, 700, 130, { size: 60, min: 30, family: 'serif', weight: '600', color: cream, align: 'left', valign: 'bottom', lineHeight: 1.05 });
    text(ctx, join(label_, date), 96, y0 + 136, 700, 36, { size: 26, min: 16, family: 'body', color: 'rgba(246,233,218,.68)', align: 'left' });
    heartPath(ctx, 878, y0 + 100, 62); ctx.fillStyle = '#E8475A'; ctx.fill();
    const py = y0 + 214; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(246,233,218,.25)'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(96, py); ctx.lineTo(904, py); ctx.stroke();
    ctx.strokeStyle = cream; ctx.beginPath(); ctx.moveTo(96, py); ctx.lineTo(410, py); ctx.stroke(); ctx.fillStyle = cream; ctx.beginPath(); ctx.arc(410, py, 14, 0, TAU); ctx.fill();
    text(ctx, '1:24', 96, py + 22, 200, 30, { size: 21, family: 'mono', color: 'rgba(246,233,218,.7)', align: 'left' });
    text(ctx, t('selamanya'), 704, py + 22, 200, 30, { size: 21, family: 'mono', color: 'rgba(246,233,218,.7)', align: 'right' });
    const cy = py + 120; ctx.fillStyle = cream; ctx.strokeStyle = cream; ctx.lineWidth = 5;
    // shuffle
    ctx.beginPath(); ctx.moveTo(110, cy - 14); ctx.bezierCurveTo(150, cy - 14, 160, cy + 14, 196, cy + 14); ctx.moveTo(110, cy + 14); ctx.bezierCurveTo(150, cy + 14, 160, cy - 14, 196, cy - 14); ctx.stroke();
    // previous / next
    const tri = (x, dir) => { ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x - 34 * dir, cy - 24); ctx.lineTo(x - 34 * dir, cy + 24); ctx.closePath(); ctx.fill(); };
    tri(300, -1); ctx.fillRect(296, cy - 24, 7, 48); tri(700, 1); ctx.fillRect(697, cy - 24, 7, 48);
    ctx.beginPath(); ctx.arc(500, cy, 64, 0, TAU); ctx.fill(); ctx.fillStyle = '#4A1915'; ctx.beginPath(); ctx.moveTo(484, cy - 28); ctx.lineTo(484, cy + 28); ctx.lineTo(530, cy); ctx.closePath(); ctx.fill();
    // repeat
    ctx.beginPath(); ctx.roundRect(806, cy - 18, 84, 36, 14); ctx.stroke(); ctx.fillStyle = cream; ctx.beginPath(); ctx.moveTo(872, cy - 30); ctx.lineTo(890, cy - 18); ctx.lineTo(872, cy - 6); ctx.fill();
  },

  // Polaroid prints on linen: thick bottom margins with handwritten captions, washi tape, and a handwritten heading.
  prints(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_ } = g.identity, maroon = '#6B2119';
    rect(ctx, 0, 0, 1000, H, '#EFE6D6'); grain(ctx, 0, 0, 1000, H, { seed: 9 });
    ctx.strokeStyle = 'rgba(120,95,70,.06)'; ctx.lineWidth = 1; for (let y = 0; y < H; y += 6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke(); }
    text(ctx, t('Kenangan Manis'), 60, 56, 880, 130, { size: 112, min: 60, family: 'hand', weight: '600', color: maroon });
    ctx.strokeStyle = maroon; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(330, 196); ctx.bezierCurveTo(430, 180, 570, 212, 670, 190); ctx.stroke();
    const captions = [names, label_, date];
    const tapes = [['rgba(232,180,184,.8)', 'rgba(255,255,255,.35)'], ['rgba(191,211,193,.85)', null], ['rgba(242,212,155,.85)', 'rgba(255,255,255,.3)']];
    cells.forEach((c, i) => {
      const bottom = Math.min(110, c.h * 0.32);
      ctx.save(); ctx.translate(c.x + c.w / 2, c.y + c.h / 2); ctx.rotate(c.angle); ctx.translate(-c.x - c.w / 2, -c.y - c.h / 2);
      shadowed(ctx, 18, 9, 'rgba(43,27,24,.28)', () => rect(ctx, c.x - 26, c.y - 26, c.w + 52, c.h + 26 + bottom, '#FFFEFB'));
      photo(ctx, images[i], c, i);
      text(ctx, captions[i] || '♡', c.x, c.y + c.h + 12, c.w, bottom - 18, { size: 44, min: 22, family: 'hand', weight: '600', color: '#33241D', valign: 'middle' });
      const [tc, ts] = tapes[i % 3]; tape(ctx, c.x + c.w / 2, c.y - 24, Math.min(200, c.w * 0.45), 44, (i % 2 ? 0.05 : -0.06), tc, ts);
      ctx.restore();
    });
    text(ctx, t('dicetak dengan kasih'), 100, footer + 160, 800, 56, { size: 44, family: 'hand', weight: '500', color: maroon });
    label(ctx, t('KENANGAN MANIS'), 100, footer + 226, 800, 18, '#7A6555');
  },

  // A till receipt lying on a table: zigzag torn ends, a shadow, monospaced lines with dotted leaders, a total and a barcode.
  receipt(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, ink = '#262626', paper = '#FDFCF8';
    rect(ctx, 0, 0, 1000, H, '#E2DCD0'); grain(ctx, 0, 0, 1000, H, { seed: 10, amount: 1.2 });
    const x0 = 80, x1 = 920, zig = 14;
    const shape = () => { ctx.beginPath(); ctx.moveTo(x0, 40); for (let x = x0; x < x1; x += zig * 2) { ctx.lineTo(x + zig, 40 - zig); ctx.lineTo(x + zig * 2, 40); } ctx.lineTo(x1, H - 40); for (let x = x1; x > x0; x -= zig * 2) { ctx.lineTo(x - zig, H - 40 + zig); ctx.lineTo(x - zig * 2, H - 40); } ctx.closePath(); };
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10; shape(); ctx.fillStyle = paper; ctx.fill(); ctx.restore();
    ctx.save(); shape(); ctx.clip(); grain(ctx, x0, 20, x1 - x0, H, { seed: 11, amount: 0.5 }); ctx.restore();
    const m = { size: 26, min: 16, family: 'mono', color: ink };
    text(ctx, t('KEDAI KENANGAN'), x0, 92, x1 - x0, 64, { ...m, size: 50, weight: '500', track: 0.08 });
    text(ctx, label_, x0 + 40, 164, x1 - x0 - 80, 36, { ...m, size: 24 });
    text(ctx, date, x0 + 40, 200, x1 - x0 - 80, 36, { ...m, size: 24 });
    const dash = (y) => rule(ctx, y, x0 + 40, x1 - x0 - 80, '#555', [6, 7], 2);
    dash(254);
    text(ctx, t('JURUWANG: TETAMU'), x0 + 40, 270, 400, 30, { ...m, size: 21, align: 'left' });
    text(ctx, `NO: ${serial(date).replace(' ', '-')}`, x1 - 440, 270, 400, 30, { ...m, size: 21, align: 'right' });
    dash(316);
    const items = [[t('Gelak tawa'), '1'], [t('Pelukan'), '99'], [t('Gambar kenangan'), String(cells.length)]];
    const leader = (y, k, v) => { text(ctx, k, x0 + 40, y, 520, 34, { ...m, align: 'left' }); text(ctx, v, x1 - 200, y, 160, 34, { ...m, align: 'right' }); ctx.fillStyle = '#9A9A9A'; ctx.font = `400 26px ${'"Warkah Strip DM Mono", monospace'}`; const kw = Math.min(520, ctx.measureText(k).width); for (let x = x0 + 60 + kw; x < x1 - 120; x += 16) ctx.fillRect(x, y + 22, 3, 3); };
    items.forEach(([k, v], n) => leader(340 + n * 46, k, v));
    text(ctx, `${t('UNTUK')}: ${names}`, x0 + 40, 488, x1 - x0 - 80, top - 520, { ...m, align: 'left', valign: 'middle' });
    cells.forEach((c, i) => photo(ctx, images[i], c, i));
    const y0 = footer + 40; dash(y0);
    text(ctx, t('JUMLAH'), x0 + 40, y0 + 22, 400, 44, { ...m, size: 36, weight: '500', align: 'left' });
    text(ctx, t('TAK TERNILAI'), x1 - 480, y0 + 22, 440, 44, { ...m, size: 36, weight: '500', align: 'right' });
    dash(y0 + 84);
    text(ctx, t('TERIMA KASIH KERANA DATANG'), x0 + 40, y0 + 110, x1 - x0 - 80, 34, { ...m, size: 24, track: 0.08 });
    text(ctx, t('Sila datang lagi :)'), x0 + 40, y0 + 148, x1 - x0 - 80, 34, { ...m, size: 24 });
    bars(ctx, x0 + 120, y0 + 210, x1 - x0 - 240, 110, ink, 21);
    text(ctx, serial(date).split('').join(' '), x0 + 40, y0 + 330, x1 - x0 - 80, 30, { ...m, size: 20, track: 0.1 });
  },

  // Postage stamps on maroon card: fine perforations, a printed margin with value and wording, and a wavy postmark across one.
  stamps(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, wine = '#4A1512', cream = '#FBF3E8', maroon = '#7A1F1F';
    rect(ctx, 0, 0, 1000, H, wine); grain(ctx, 0, 0, 1000, H, { seed: 12, dark: true, amount: 1.2 });
    label(ctx, t('SETEM KENANGAN'), 60, 54, 880, 24, '#E7C9B2');
    text(ctx, names, 60, 100, 880, top - 200, { size: 84, min: 38, family: 'serif', italic: true, color: cream, valign: 'middle', lineHeight: 1.05 });
    text(ctx, join(label_, date), 60, top - 92, 880, 34, { size: 23, min: 16, family: 'mono', color: '#D9B9A2', track: 0.06 });
    cells.forEach((c, i) => {
      shadowed(ctx, 14, 6, 'rgba(0,0,0,.35)', () => perforated(ctx, c.x - 30, c.y - 30, c.w + 60, c.h + 96, cream, wine, 9));
      rect(ctx, c.x - 6, c.y - 6, c.w + 12, c.h + 12, maroon); photo(ctx, images[i], c, i);
      text(ctx, t('KENANGAN'), c.x, c.y + c.h + 18, c.w * 0.6, 30, { size: 20, min: 12, family: 'body', weight: '600', color: maroon, align: 'left', track: 0.2 });
      text(ctx, `${i + 1}`, c.x + c.w * 0.6, c.y + c.h + 8, c.w * 0.4, 44, { size: 40, min: 20, family: 'serif', weight: '700', color: maroon, align: 'right' });
    });
    const c0 = cells[0]; postmark(ctx, c0.x + c0.w - 20, c0.y - 18, 72, date, '#F3E3CF', 13, 1.5);
    text(ctx, t('dikirim dengan kasih'), 60, footer + 110, 880, 70, { size: 54, family: 'hand', weight: '600', color: '#F0DCC8' });
  },

  // A souvenir photograph card: cream card with a fine inner rule, gold stars, framed photos and a dated admission table.
  photograph(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_ } = g.identity, wine = '#5A1A16', cream = '#F8EEDF', maroon = '#6B2119';
    rect(ctx, 0, 0, 1000, H, wine); grain(ctx, 0, 0, 1000, H, { seed: 14, dark: true });
    shadowed(ctx, 30, 12, 'rgba(0,0,0,.35)', () => round(ctx, 48, 48, 904, H - 96, 64, cream)); grain(ctx, 48, 48, 904, H - 96, { seed: 15, amount: 0.5 });
    round(ctx, 70, 70, 860, H - 140, 48, null, maroon, 2);
    text(ctx, t('Gambar Kenangan'), 100, 110, 800, 110, { size: 96, min: 50, family: 'serif', italic: true, weight: '600', color: maroon });
    for (let k = -2; k <= 2; k++) star(ctx, 500 + k * 46, 250, 16, C.gold);
    cells.forEach((c, i) => { photo(ctx, images[i], c, i); ctx.strokeStyle = maroon; ctx.lineWidth = 6; ctx.strokeRect(c.x - 3, c.y - 3, c.w + 6, c.h + 6); });
    const y0 = footer + 44;
    text(ctx, names, 120, y0, 760, 96, { size: 54, min: 28, family: 'serif', italic: true, weight: '600', color: maroon, valign: 'middle' });
    const ty = y0 + 116, th = 120, tx = 140, tw = 720;
    ctx.strokeStyle = maroon; ctx.lineWidth = 2.5; ctx.strokeRect(tx, ty, tw, th);
    const cols = [[t('TARIKH'), date, 0.46], [t('BARIS'), 'A', 0.27], [t('KERUSI'), '07', 0.27]]; let cx = tx;
    cols.forEach(([k, v, f], n) => { const w = tw * f; if (n) { ctx.beginPath(); ctx.moveTo(cx, ty); ctx.lineTo(cx, ty + th); ctx.stroke(); } label(ctx, k, cx, ty + 16, w, 17, '#8A6F5E'); text(ctx, v, cx + 10, ty + 52, w - 20, 50, { size: 34, min: 16, family: 'serif', weight: '700', color: '#2B1B18' }); cx += w; });
    text(ctx, t('Nikmati detik ini'), 120, ty + th + 26, 760, 50, { size: 36, family: 'serif', italic: true, color: maroon });
  },

  // Prints on grey card: masking tape, a handwritten heading, and a torn white sheet with a quote and signature.
  torn(ctx, g, images) {
    const { H, footer, cells } = g, { names, date } = g.identity, ink = '#24211E';
    rect(ctx, 0, 0, 1000, H, '#DCD8D0'); grain(ctx, 0, 0, 1000, H, { seed: 16, amount: 1.6 });
    text(ctx, t('Kenangan'), 60, 50, 880, 140, { size: 124, min: 60, family: 'hand', weight: '600', color: ink });
    text(ctx, date, 560, 186, 380, 30, { size: 22, family: 'mono', color: '#5F5A52', align: 'right' });
    cells.forEach((c, i) => {
      shadowed(ctx, 16, 8, 'rgba(0,0,0,.25)', () => rect(ctx, c.x - 22, c.y - 22, c.w + 44, c.h + 44, '#FFFFFF'));
      photo(ctx, images[i], c, i);
      tape(ctx, c.x - 6, c.y - 10, 130, 40, -0.65, 'rgba(226,214,186,.88)'); tape(ctx, c.x + c.w + 6, c.y + c.h + 10, 130, 40, -0.65, 'rgba(226,214,186,.88)');
    });
    const rnd = seeded(17), y0 = footer + 90, edge = [];
    for (let x = 0; x <= 1000; x += 18) edge.push([x, y0 + (rnd() - 0.5) * 26]);
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = -3;
    ctx.fillStyle = '#F3F1EC'; ctx.beginPath(); ctx.moveTo(0, H); edge.forEach(([x, y]) => ctx.lineTo(x, y - 5)); ctx.lineTo(1000, H); ctx.fill(); ctx.restore();
    ctx.fillStyle = '#FBFAF7'; ctx.beginPath(); ctx.moveTo(0, H); edge.forEach(([x, y], k) => ctx.lineTo(x, y + 4 + (k % 2) * 3)); ctx.lineTo(1000, H); ctx.fill();
    text(ctx, t('“Detik kecil, kenangan besar.”'), 80, y0 + 56, 840, 60, { size: 44, family: 'serif', italic: true, color: ink });
    text(ctx, names, 80, y0 + 132, 840, g.bottom - 250, { size: 70, min: 32, family: 'hand', weight: '600', color: ink, valign: 'middle' });
  },

  // A library due-date card: typewritten heading, red-ruled columns, rubber-stamped due dates and photo corners.
  library(ctx, g, images) {
    const { H, top, cells } = g, { names, date, event: label_ } = g.identity, blue = '#2D4E9B', red = '#B3262E', ink = '#25221F';
    rect(ctx, 0, 0, 1000, H, '#F2ECDC'); grain(ctx, 0, 0, 1000, H, { seed: 18 });
    text(ctx, t('KAD PINJAMAN'), 60, 52, 880, 74, { size: 66, family: 'mono', weight: '500', color: blue, track: 0.04 });
    label(ctx, t('PERPUSTAKAAN KENANGAN'), 60, 132, 880, 22, blue);
    const field = (k, v, y, h) => { text(ctx, k, 70, y, 220, 30, { size: 21, family: 'mono', color: red, align: 'left' }); text(ctx, v, 290, y - 6, 640, h, { size: 36, min: 20, family: 'mono', color: ink, align: 'left' }); rule(ctx, y + h - 6, 290, 640, blue, [], 1.5); };
    const nameH = top - 360; field(t('Peminjam'), names, 196, nameH); field(t('Judul'), label_ || '-', 196 + nameH + 18, 52);
    const hy = top - 72; ctx.strokeStyle = blue; ctx.lineWidth = 2;
    for (let y = hy + 56; y < H - 10; y += 56) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke(); }
    ctx.strokeStyle = red; ctx.lineWidth = 2.5; for (const y of [hy, hy + 6]) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1000, y); ctx.stroke(); }
    for (const x of [196, 202]) { ctx.beginPath(); ctx.moveTo(x, hy); ctx.lineTo(x, H); ctx.stroke(); }
    text(ctx, t('TARIKH PULANG'), 0, hy + 18, 196, 30, { size: 17, min: 12, family: 'mono', color: red, track: 0.06 });
    text(ctx, t('JUDUL'), 202, hy + 18, 798, 30, { size: 17, family: 'mono', color: red, track: 0.2 });
    cells.forEach((c, i) => {
      photo(ctx, images[i], c, i);
      ctx.fillStyle = '#2A2320'; const k = 30; for (const [x, y, sx, sy] of [[c.x, c.y, 1, 1], [c.x + c.w, c.y, -1, 1], [c.x, c.y + c.h, 1, -1], [c.x + c.w, c.y + c.h, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x - 4 * sx, y - 4 * sy); ctx.lineTo(x + k * sx, y - 4 * sy); ctx.lineTo(x - 4 * sx, y + k * sy); ctx.fill(); }
      inked(ctx, 100, c.y + c.h / 2, 160, 84, { color: '#5B3F8F', angle: (i % 2 ? 0.08 : -0.1), seed: 30 + i }, (s, w, h) => { s.lineWidth = 3; s.strokeRect(4, 4, w - 8, h - 8); text(s, date || two(i), 8, 12, w - 16, h - 24, { size: 26, min: 13, family: 'mono', weight: '500', color: '#5B3F8F', valign: 'middle' }); });
    });
    text(ctx, t('Sila pulangkan dengan senyuman.'), 210, H - 50, 760, 32, { size: 22, family: 'mono', color: ink, align: 'left' });
  },

  // Chocolate card with crocheted lace down both sides, cream-matted photos and a lace medallion heading.
  lace(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_ } = g.identity, bg = '#2E1812', lace = '#F1E6D3', gold = '#C9A86A';
    rect(ctx, 0, 0, 1000, H, bg); grain(ctx, 0, 0, 1000, H, { seed: 19, dark: true }); vignette(ctx, 0, 0, 1000, H, 0.4);
    const band = (x0, dir) => {
      // A crocheted lace trim: a net of diamond holes, a row of eyelets, and a picot (scalloped) inner edge.
      const inner = dir > 0 ? x0 + 78 : x0 - 78, left = Math.min(x0, inner);
      ctx.fillStyle = lace; ctx.fillRect(left, 0, 78, H);
      for (let y = 0; y < H + 36; y += 36) { ctx.beginPath(); ctx.arc(inner, y + 18, 18, dir > 0 ? -Math.PI / 2 : Math.PI / 2, dir > 0 ? Math.PI / 2 : Math.PI * 1.5); ctx.fill(); }
      ctx.fillStyle = bg;
      for (let y = 0, row = 0; y < H; y += 14, row++) for (let x = left + (dir > 0 ? 8 : 30) + (row % 2) * 7; x < left + (dir > 0 ? 50 : 72); x += 14) { ctx.beginPath(); ctx.moveTo(x, y - 4.5); ctx.lineTo(x + 4.5, y); ctx.lineTo(x, y + 4.5); ctx.lineTo(x - 4.5, y); ctx.fill(); }
      for (let y = 18; y < H + 36; y += 36) { ctx.beginPath(); ctx.arc(inner - dir * 14, y, 5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(inner + dir * 7, y, 3, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = 'rgba(46,24,18,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(inner - dir * 26, 0); ctx.lineTo(inner - dir * 26, H); ctx.stroke();
    };
    band(0, 1); band(1000, -1);
    // Medallion heading.
    rule(ctx, 118, 170, 90, gold, [], 1.5); rule(ctx, 118, 740, 90, gold, [], 1.5); star(ctx, 268, 118, 6, gold, 4); star(ctx, 732, 118, 6, gold, 4);
    text(ctx, t('Kenangan Kami'), 280, 76, 440, 80, { size: 58, min: 30, family: 'serif', italic: true, color: lace });
    label(ctx, date, 170, 158, 660, 20, gold);
    cells.forEach((c, i) => { rect(ctx, c.x - 16, c.y - 16, c.w + 32, c.h + 32, lace); ctx.strokeStyle = gold; ctx.lineWidth = 1.5; ctx.strokeRect(c.x - 7, c.y - 7, c.w + 14, c.h + 14); photo(ctx, images[i], c, i); });
    text(ctx, names, 150, footer + 56, 700, g.bottom - 170, { size: 72, min: 32, family: 'serif', italic: true, color: lace, valign: 'middle', lineHeight: 1.05 });
    text(ctx, label_, 150, H - 96, 700, 36, { size: 24, min: 16, family: 'mono', color: gold, track: 0.08 });
  },

  // Red cloth with white stamp-edged frames, sparkles and a large quotation in serif italics.
  favourite(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_ } = g.identity, red = '#AE2430', white = '#FFFDF9';
    rect(ctx, 0, 0, 1000, H, red);
    ctx.strokeStyle = 'rgba(80,0,10,.10)'; ctx.lineWidth = 1; for (let k = -H; k < 1000; k += 7) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + H, H); ctx.stroke(); }
    grain(ctx, 0, 0, 1000, H, { seed: 20, dark: true }); vignette(ctx, 0, 0, 1000, H, 0.35, '60,0,8');
    cells.forEach((c, i) => { shadowed(ctx, 16, 8, 'rgba(60,0,8,.45)', () => perforated(ctx, c.x - 32, c.y - 32, c.w + 64, c.h + 64, white, red, 10)); photo(ctx, images[i], c, i); });
    const rnd = seeded(21); cells.forEach((c) => { sparkle(ctx, c.x + c.w + 40, c.y - 10 + rnd() * 20, 18 + rnd() * 8, white); sparkle(ctx, c.x - 44, c.y + c.h - 30 + rnd() * 20, 10 + rnd() * 6, 'rgba(255,253,249,.8)'); });
    const y0 = footer + 50;
    text(ctx, '“', 70, y0 - 40, 200, 200, { size: 220, family: 'serif', color: 'rgba(255,253,249,.22)', align: 'left' });
    text(ctx, t('Setiap detik di sini, kegemaran saya.'), 120, y0 + 20, 760, 150, { size: 56, min: 30, family: 'serif', italic: true, color: white, valign: 'middle', lineHeight: 1.12 });
    text(ctx, names, 100, y0 + 190, 800, g.bottom - 330, { size: 64, min: 30, family: 'hand', weight: '600', color: white, valign: 'middle' });
    text(ctx, join(label_, date), 100, H - 92, 800, 34, { size: 22, min: 15, family: 'mono', color: '#F7D6D2', track: 0.06 });
  },

  // True gingham (crossing bands darken where they overlap), stitched white frames and a stitched name tag.
  gingham(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, pink = '#E98FAE', deep = '#B03A62';
    rect(ctx, 0, 0, 1000, H, '#FFFFFF');
    ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(240,170,195,.5)';
    for (let x = 0; x < 1000; x += 72) ctx.fillRect(x, 0, 36, H); for (let y = 0; y < H; y += 72) ctx.fillRect(0, y, 1000, 36); ctx.restore();
    grain(ctx, 0, 0, 1000, H, { seed: 22, amount: 0.6 });
    const stitched = (x, y, w, h, r) => { shadowed(ctx, 12, 5, 'rgba(176,58,98,.22)', () => round(ctx, x, y, w, h, r, '#FFFFFF')); ctx.save(); ctx.setLineDash([12, 9]); round(ctx, x + 12, y + 12, w - 24, h - 24, Math.max(4, r - 10), null, pink, 3); ctx.restore(); };
    stitched(90, 50, 820, top - 110, 40);
    text(ctx, names, 140, 80, 720, top - 204, { size: 80, min: 34, family: 'hand', weight: '600', color: deep, valign: 'middle', lineHeight: 1.05 });
    label(ctx, t('KENANGAN MANIS'), 140, top - 118, 720, 20, pink);
    cells.forEach((c, i) => { stitched(c.x - 28, c.y - 28, c.w + 56, c.h + 56, 26); photo(ctx, images[i], c, i, 12); });
    stitched(150, footer + 54, 700, g.bottom - 100, 30);
    text(ctx, label_ || t('Kenangan'), 190, footer + 92, 620, 80, { size: 44, min: 24, family: 'serif', italic: true, weight: '600', color: deep, valign: 'middle' });
    label(ctx, date, 190, footer + 184, 620, 22, '#9C5A72');
  },

  // A retro game screen with a real pixel alphabet, pixel-bordered windows, hearts for lives and a save bar.
  savepoint(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_ } = g.identity, bg = '#16133A', pink = '#F472B6', cyan = '#7DF0FF', white = '#F8FAFC', yellow = '#FFE066';
    rect(ctx, 0, 0, 1000, H, bg);
    const rnd = seeded(23); for (let k = 0; k < H / 9; k++) { ctx.fillStyle = rnd() > 0.7 ? 'rgba(255,224,102,.8)' : 'rgba(255,255,255,.45)'; const s = rnd() > 0.85 ? 6 : 3; ctx.fillRect(Math.floor(rnd() * 166) * 6, Math.floor(rnd() * H / 6) * 6, s, s); }
    ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H; y += 6) ctx.fillRect(0, y, 1000, 2);
    pixelText(ctx, t('PEMAIN 1 SEDIA'), 500, 56, 5, pink, 'center');
    const big = 'SAVE POINT', px = Math.min(13, Math.floor(880 / (big.length * 6)));
    pixelText(ctx, big, 506, 120 + 6, px, '#7C3AED', 'center'); pixelText(ctx, big, 500, 120, px, white, 'center');
    pixelText(ctx, t('KENANGAN DIMUATKAN'), 500, 120 + px * 7 + 30, 4, cyan, 'center');
    const box = (x, y, w, h, color) => { ctx.fillStyle = color; const p = 6; ctx.fillRect(x + p, y, w - 2 * p, p); ctx.fillRect(x + p, y + h - p, w - 2 * p, p); ctx.fillRect(x, y + p, p, h - 2 * p); ctx.fillRect(x + w - p, y + p, p, h - 2 * p); };
    cells.forEach((c, i) => {
      rect(ctx, c.x - 12, c.y - 64, c.w + 24, 52, '#2A2466'); box(c.x - 18, c.y - 70, c.w + 36, c.h + 88, pink);
      const room = c.w - 130, full = `${t('KENANGAN')}_${two(i)}.JPG`, name = pixelWidth(full, 3) <= room ? full : `${two(i)}.JPG`;
      pixelText(ctx, name, c.x + 6, c.y - 50, pixelWidth(name, 3) <= room ? 3 : 2, cyan);
      for (let n = 0; n < 3; n++) { const bx = c.x + c.w - 30 - n * 34; rect(ctx, bx, c.y - 52, 22, 22, [yellow, cyan, pink][n]); }
      photo(ctx, images[i], c, i);
    });
    const y0 = footer + 50;
    for (let n = 0; n < 3; n++) pixelHeart(ctx, 84 + n * 64, y0, 7, '#FF4D6D');
    pixelText(ctx, t('X 3 NYAWA'), 300, y0 + 8, 5, white);
    text(ctx, names, 84, y0 + 70, 832, g.bottom - 290, { size: 60, min: 28, family: 'body', weight: '600', color: white, align: 'left', valign: 'middle' });
    pixelText(ctx, t('KEMAJUAN DISIMPAN'), 84, H - 170, 4, cyan);
    for (let n = 0; n < 12; n++) rect(ctx, 84 + n * 70, H - 132, 58, 30, n < 12 ? (n < 11 ? '#34D399' : yellow) : '#333');
    text(ctx, join(label_, date), 84, H - 84, 832, 32, { size: 21, min: 14, family: 'mono', color: '#C7D2FE', align: 'left' });
  },

  // A shop front: a striped awning with a scalloped valance, pinstriped wall, framed photos and a hanging shop sign.
  stripes(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, rust = '#B5553A', cream = '#FBF4EA';
    rect(ctx, 0, 0, 1000, H, cream); grain(ctx, 0, 0, 1000, H, { seed: 24 });
    ctx.fillStyle = 'rgba(181,85,58,.10)'; for (let x = 20; x < 1000; x += 40) ctx.fillRect(x, 0, 4, H);
    const ah = 150, sw = 1000 / 9;
    shadowed(ctx, 22, 12, 'rgba(90,40,25,.35)', () => { for (let k = 0; k < 9; k++) { ctx.fillStyle = k % 2 ? cream : rust; ctx.fillRect(k * sw, 0, sw + 1, ah); ctx.beginPath(); ctx.arc(k * sw + sw / 2, ah, sw / 2, 0, Math.PI); ctx.fill(); } });
    ctx.fillStyle = 'rgba(0,0,0,.08)'; ctx.fillRect(0, ah - 30, 1000, 6);
    label(ctx, t('KEDAI GAMBAR'), 0, ah + 70, 1000, 24, '#8A4A35', 'center', 'body', '600');
    text(ctx, label_ || t('Kenangan'), 100, ah + 110, 800, top - ah - 150, { size: 64, min: 30, family: 'serif', italic: true, weight: '600', color: '#3B1A10', valign: 'middle' });
    cells.forEach((c, i) => { shadowed(ctx, 16, 8, 'rgba(90,40,25,.25)', () => rect(ctx, c.x - 20, c.y - 20, c.w + 40, c.h + 40, '#FFFFFF')); photo(ctx, images[i], c, i); });
    const sy = footer + 80, sx = 150, sW = 700, sH = g.bottom - 130;
    ctx.strokeStyle = '#6B4A3A'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx + 120, sy); ctx.lineTo(sx + 160, footer + 20); ctx.moveTo(sx + sW - 120, sy); ctx.lineTo(sx + sW - 160, footer + 20); ctx.stroke();
    shadowed(ctx, 14, 6, 'rgba(90,40,25,.3)', () => round(ctx, sx, sy, sW, sH, 20, rust));
    round(ctx, sx + 12, sy + 12, sW - 24, sH - 24, 12, null, cream, 3);
    text(ctx, names, sx + 40, sy + 30, sW - 80, sH - 110, { size: 60, min: 28, family: 'hand', weight: '600', color: cream, valign: 'middle' });
    label(ctx, date, sx + 40, sy + sH - 70, sW - 80, 22, '#F6DCCB');
  },

  // A party card: confetti of dots, ribbons and squiggles, a few pieces falling over the photo edges.
  confetti(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, maroon = '#6B2119';
    rect(ctx, 0, 0, 1000, H, '#FFFDF9'); grain(ctx, 0, 0, 1000, H, { seed: 25, amount: 0.6 });
    const colours = ['#F08A4B', '#3FB6A8', '#F2A7BE', '#E9C46A', '#6B2119', '#7C6FD8'];
    const piece = (rnd, x, y, s) => {
      const col = colours[Math.floor(rnd() * colours.length)], kind = rnd(); ctx.save(); ctx.translate(x, y); ctx.rotate(rnd() * TAU); ctx.fillStyle = col; ctx.strokeStyle = col;
      if (kind < 0.4) { ctx.beginPath(); ctx.arc(0, 0, s * 0.45, 0, TAU); ctx.fill(); }
      else if (kind < 0.75) ctx.fillRect(-s, -s * 0.3, s * 2, s * 0.6);
      else { ctx.lineWidth = s * 0.35; ctx.lineCap = 'round'; ctx.beginPath(); for (let k = 0; k <= 12; k++) { const px = -s * 1.4 + k * s * 0.24, py = Math.sin(k * 0.9) * s * 0.4; k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.stroke(); }
      ctx.restore();
    };
    const rnd = seeded(26);
    for (let k = 0; k < 260; k++) { const y = rnd() < 0.5 ? rnd() * top : footer + rnd() * g.bottom; piece(rnd, rnd() * 1000, y, 8 + rnd() * 10); }
    for (let k = 0; k < H / 40; k++) piece(rnd, rnd() < 0.5 ? rnd() * 70 : 930 + rnd() * 70, rnd() * H, 6 + rnd() * 8);
    round(ctx, 120, 60, 760, top - 120, 30, 'rgba(255,253,249,.92)');
    text(ctx, t('Mari meraikan!'), 140, 84, 720, 110, { size: 92, min: 50, family: 'serif', italic: true, weight: '600', color: maroon });
    text(ctx, names, 150, 196, 700, top - 270, { size: 52, min: 24, family: 'serif', weight: '600', color: '#2B1B18', valign: 'middle' });
    cells.forEach((c, i) => { shadowed(ctx, 14, 6, 'rgba(43,27,24,.2)', () => rect(ctx, c.x - 10, c.y - 10, c.w + 20, c.h + 20, '#FFFFFF')); photo(ctx, images[i], c, i); });
    const r2 = seeded(27); cells.forEach((c) => { for (let k = 0; k < 3; k++) piece(r2, c.x + (r2() < 0.5 ? -6 : c.w + 6), c.y + r2() * c.h, 9); });
    round(ctx, 170, footer + 50, 660, g.bottom - 100, 26, 'rgba(255,253,249,.92)');
    text(ctx, label_ || t('Majlis'), 200, footer + 70, 600, 70, { size: 44, min: 24, family: 'serif', weight: '600', color: '#2B1B18', valign: 'middle' });
    label(ctx, date, 200, footer + 150, 600, 22, maroon);
  },

  // A passport visa page: guilloche security pattern, passport-photo prints and overlapping entry stamps in different inks.
  passport(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, ink = '#2B1B18', maroon = '#7A1F1F';
    rect(ctx, 0, 0, 1000, H, '#EEE7D7');
    ctx.lineWidth = 1.2; for (let k = 0; k < 34; k++) { ctx.strokeStyle = k % 2 ? 'rgba(64,140,130,.18)' : 'rgba(190,90,110,.15)'; ctx.beginPath(); for (let x = 0; x <= 1000; x += 8) { const y = (k * H) / 34 + Math.sin(x / 70 + k * 0.7) * 26 + Math.sin(x / 23 + k) * 6; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    grain(ctx, 0, 0, 1000, H, { seed: 28, amount: 0.7 });
    label(ctx, t('PASPORT KENANGAN'), 70, 56, 600, 26, maroon, 'left', 'body', '600');
    text(ctx, t('Halaman {n}', { n: '01' }), 680, 60, 250, 30, { size: 20, family: 'mono', color: '#7A6555', align: 'right' });
    rule(ctx, 104, 70, 860, maroon, [], 1.5);
    label(ctx, t('PEMEGANG'), 70, 128, 400, 18, '#7A6555', 'left');
    text(ctx, names, 70, 160, 860, top - 250, { size: 70, min: 32, family: 'serif', italic: true, color: ink, align: 'left', valign: 'middle', lineHeight: 1.05 });
    text(ctx, label_, 70, top - 84, 860, 36, { size: 24, min: 16, family: 'mono', color: '#5E4636', align: 'left' });
    cells.forEach((c, i) => { shadowed(ctx, 8, 3, 'rgba(0,0,0,.18)', () => rect(ctx, c.x - 12, c.y - 12, c.w + 24, c.h + 24, '#FFFFFF')); ctx.strokeStyle = '#CFC6B5'; ctx.strokeRect(c.x - 12, c.y - 12, c.w + 24, c.h + 24); photo(ctx, images[i], c, i); });
    const c0 = cells[0];
    inked(ctx, c0.x + c0.w - 70, c0.y + c0.h - 40, 210, 210, { color: '#4B3B8F', angle: -0.25, seed: 31 }, (s, w, h) => { s.lineWidth = 5; s.beginPath(); s.arc(w / 2, h / 2, 96, 0, TAU); s.stroke(); s.lineWidth = 2; s.beginPath(); s.arc(w / 2, h / 2, 82, 0, TAU); s.stroke(); text(s, t('TIBA'), 20, 50, w - 40, 50, { size: 44, family: 'body', weight: '600', color: '#4B3B8F', track: 0.1 }); text(s, date, 30, 108, w - 60, 30, { size: 20, min: 12, family: 'mono', color: '#4B3B8F' }); plane(s, w / 2, 160, 40, '#4B3B8F', 0); });
    if (cells[1]) { const c1 = cells[1]; inked(ctx, c1.x + 110, c1.y + 30, 260, 110, { color: '#2F6B4F', angle: 0.1, seed: 32 }, (s, w, h) => { s.lineWidth = 5; s.strokeRect(4, 4, w - 8, h - 8); s.lineWidth = 2; s.strokeRect(14, 14, w - 28, h - 28); text(s, t('KENANGAN'), 20, 26, w - 40, 40, { size: 34, family: 'body', weight: '600', color: '#2F6B4F', track: 0.12 }); text(s, date, 20, 68, w - 40, 26, { size: 18, min: 11, family: 'mono', color: '#2F6B4F' }); }); }
    inked(ctx, 500, footer + g.bottom / 2, 640, 230, { color: '#B3262E', angle: -0.06, seed: 33 }, (s, w, h) => { s.lineWidth = 6; s.beginPath(); s.ellipse(w / 2, h / 2, w / 2 - 8, h / 2 - 8, 0, 0, TAU); s.stroke(); s.lineWidth = 2; s.beginPath(); s.ellipse(w / 2, h / 2, w / 2 - 22, h / 2 - 22, 0, 0, TAU); s.stroke(); text(s, t('DILULUSKAN'), 60, 52, w - 120, 70, { size: 64, family: 'body', weight: '600', color: '#B3262E', track: 0.1 }); text(s, `${t('UNTUK SEUMUR HIDUP')}  ·  ${date}`, 70, 132, w - 140, 40, { size: 22, min: 12, family: 'mono', color: '#B3262E' }); });
  },

  // Peach candy stripes, cut-paper hearts with a white edge, a maroon frame with dotted dividers.
  hearts(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, maroon = '#8E2A24';
    for (let x = 0; x < 1000; x += 100) { rect(ctx, x, 0, 50, H, '#F9E2CC'); rect(ctx, x + 50, 0, 50, H, '#FDF1E6'); }
    grain(ctx, 0, 0, 1000, H, { seed: 29 });
    const colours = ['#3FA7D6', '#F4A3B4', '#E56B3A', '#C0392B', '#F2C14E', '#8E2A24'], rnd = seeded(30);
    const cut = (x, y, s, a, col) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.shadowColor = 'rgba(90,30,20,.25)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4; heartPath(ctx, 0, 0, s + 10); ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.shadowColor = 'transparent'; heartPath(ctx, 0, 0, s); ctx.fillStyle = col; ctx.fill(); ctx.restore(); };
    const scatter = (y0, y1, n) => { for (let k = 0; k < n; k++) cut(60 + (k * 880) / (n - 1) + (rnd() - 0.5) * 50, y0 + rnd() * (y1 - y0), 62 + rnd() * 36, (rnd() - 0.5) * 0.9, colours[k % colours.length]); };
    scatter(50, 150, 8);
    text(ctx, t('Dengan sepenuh hati'), 100, 170, 800, top - 200, { size: 60, min: 32, family: 'hand', weight: '600', color: maroon, valign: 'middle' });
    const b = { x: cells[0].x - 30, y: Math.min(...cells.map((c) => c.y)) - 30, r: Math.max(...cells.map((c) => c.x + c.w)) + 30, b: Math.max(...cells.map((c) => c.y + c.h)) + 30 };
    shadowed(ctx, 18, 8, 'rgba(90,30,20,.3)', () => round(ctx, b.x, b.y, b.r - b.x, b.b - b.y, 22, maroon));
    ctx.fillStyle = '#FDF1E6'; for (let y = b.y + 14; y < b.b - 8; y += 26) for (const x of [b.x + 14, b.r - 14]) { ctx.beginPath(); ctx.arc(x, y, 4.5, 0, TAU); ctx.fill(); }
    cells.forEach((c, i) => photo(ctx, images[i], c, i, 6));
    text(ctx, names, 100, footer + 50, 800, 120, { size: 64, min: 30, family: 'serif', italic: true, weight: '600', color: maroon, valign: 'middle' });
    label(ctx, join(label_, date), 100, footer + 176, 800, 20, '#7A3B2E');
    scatter(H - 100, H - 60, 8);
  },

  // Kraft paper with lace trims, prints held on by torn washi tape, and a paper tag with the names.
  washi(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_ } = g.identity, kraft = '#D2AD84', lace = '#F4ECDC';
    rect(ctx, 0, 0, 1000, H, kraft); grain(ctx, 0, 0, 1000, H, { seed: 34, amount: 2.2 });
    const trim = (y, dir) => { rect(ctx, 0, dir > 0 ? 0 : y, 1000, 64, lace); scallops(ctx, 0, 1000, dir > 0 ? 64 : y, 20, lace, dir); ctx.fillStyle = kraft; for (let x = 20; x < 1000; x += 40) { ctx.beginPath(); ctx.arc(x, dir > 0 ? 34 : y + 30, 6, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(x, dir > 0 ? 70 : y - 6, 4, 0, TAU); ctx.fill(); } };
    trim(0, 1); trim(H - 64, -1);
    label(ctx, t('KENANGAN KITA'), 100, 120, 800, 24, '#5A3D22', 'center', 'body', '600');
    const tapes = [['rgba(233,180,184,.85)', 'rgba(255,255,255,.4)'], ['rgba(170,200,214,.85)', null], ['rgba(244,214,150,.85)', 'rgba(255,255,255,.35)'], ['rgba(190,214,180,.85)', null]];
    cells.forEach((c, i) => {
      ctx.save(); ctx.translate(c.x + c.w / 2, c.y + c.h / 2); ctx.rotate(c.angle); ctx.translate(-c.x - c.w / 2, -c.y - c.h / 2);
      shadowed(ctx, 14, 7, 'rgba(60,35,10,.3)', () => rect(ctx, c.x - 18, c.y - 18, c.w + 36, c.h + 36, '#FFFFFF'));
      photo(ctx, images[i], c, i);
      const [tc, ts] = tapes[i % 4]; tape(ctx, c.x + 30, c.y - 4, 140, 44, -0.7, tc, ts); tape(ctx, c.x + c.w - 30, c.y + c.h + 4, 140, 44, -0.7, tc, ts);
      ctx.restore();
    });
    const tx = 170, ty = footer + 64, tw = 660, th = g.bottom - 170;
    ctx.save(); ctx.translate(500, ty + th / 2); ctx.rotate(-0.02); shadowed(ctx, 12, 6, 'rgba(60,35,10,.3)', () => rect(ctx, -tw / 2, -th / 2, tw, th, '#FBF7EE')); ctx.restore();
    tape(ctx, 500, ty - 4, 180, 44, 0.03, 'rgba(233,180,184,.85)', 'rgba(255,255,255,.4)');
    text(ctx, names, tx + 30, ty + 30, tw - 60, th - 100, { size: 64, min: 28, family: 'hand', weight: '600', color: '#2B1B18', valign: 'middle' });
    label(ctx, join(label_, date), tx + 30, ty + th - 64, tw - 60, 20, '#6B4A2E');
  },

  // A black admission ticket with gold lettering, serial numbers, a perforated stub and a maroon foot band.
  admit(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, black = '#141012', cream = '#F4E9D8';
    rect(ctx, 0, 0, 1000, H, black); grain(ctx, 0, 0, 1000, H, { seed: 35, dark: true });
    const goldFill = (y0, y1) => { const gr = ctx.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, '#F3DA9B'); gr.addColorStop(0.5, '#C9A050'); gr.addColorStop(1, '#F0D38A'); return gr; };
    ctx.strokeStyle = '#C9A050'; ctx.lineWidth = 2; ctx.strokeRect(34, 34, 932, H - 68); ctx.strokeRect(44, 44, 912, H - 88);
    text(ctx, t('TIKET MASUK'), 60, 74, 880, 40, { size: 32, family: 'body', weight: '600', color: goldFill(74, 110), track: 0.4 });
    text(ctx, label_ || t('Malam Kenangan'), 80, 126, 840, top - 200, { size: 76, min: 36, family: 'serif', italic: true, color: cream, valign: 'middle', lineHeight: 1.05 });
    text(ctx, t('SEORANG  ·  SATU MALAM'), 60, top - 70, 880, 30, { size: 20, family: 'mono', color: '#C9A050', track: 0.2 });
    for (const x of [66, 934]) { ctx.save(); ctx.translate(x, top + (H - top) / 2 - 100); ctx.rotate(x < 500 ? -Math.PI / 2 : Math.PI / 2); text(ctx, `Nº ${serial(date)}`, -200, -12, 400, 26, { size: 19, family: 'mono', color: '#C9A050', track: 0.2 }); ctx.restore(); }
    cells.forEach((c, i) => photo(ctx, images[i], c, i, 16));
    const ty = footer + 46; tearLine(ctx, ty, 34, 966, '#2A2426', '#C9A050', 'rgba(201,160,80,.7)');
    const rows = [[t('MAJLIS'), label_, t('TARIKH'), date], [t('BARIS'), 'A', t('KERUSI'), '07']];
    rows.forEach((r, n) => { const y = ty + 34 + n * 82; text(ctx, r[0], 96, y, 380, 24, { size: 17, family: 'mono', color: '#9C8A6B', align: 'left', track: 0.18 }); text(ctx, r[1] || '-', 96, y + 26, 420, 50, { size: 30, min: 16, family: 'mono', color: cream, align: 'left' }); text(ctx, r[2], 524, y, 380, 24, { size: 17, family: 'mono', color: '#9C8A6B', align: 'right', track: 0.18 }); text(ctx, r[3] || '-', 484, y + 26, 420, 50, { size: 30, min: 16, family: 'mono', color: cream, align: 'right' }); });
    text(ctx, names, 96, ty + 200, 808, g.bottom - 380, { size: 52, min: 26, family: 'serif', italic: true, color: cream, valign: 'middle' });
    rect(ctx, 44, H - 130, 912, 86, '#6B2119');
    text(ctx, t('TIKET KENANGAN'), 60, H - 112, 880, 56, { size: 46, family: 'serif', weight: '600', color: goldFill(H - 112, H - 60), track: 0.14 });
  },

  // A magazine cover: oversized masthead, issue line, cover lines, then a pull quote and a barcode box.
  magazine(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, ink = '#141012', red = '#C8102E';
    rect(ctx, 0, 0, 1000, H, '#FFFDF9'); grain(ctx, 0, 0, 1000, H, { seed: 36, amount: 0.5 });
    text(ctx, t('EDISI {date}', { date: date || '' }).trim(), 72, 40, 500, 26, { size: 19, family: 'mono', color: ink, align: 'left', track: 0.12 });
    text(ctx, t('NO. 01'), 600, 40, 328, 26, { size: 19, family: 'mono', color: ink, align: 'right', track: 0.12 });
    text(ctx, t('KENANGAN'), 40, 72, 920, 170, { size: 176, min: 90, family: 'serif', weight: '700', color: ink, lineHeight: 0.95 });
    rule(ctx, 250, 72, 856, ink, [], 3);
    text(ctx, t('EKSKLUSIF'), 72, 270, 400, 30, { size: 24, family: 'body', weight: '600', color: red, align: 'left', track: 0.24 });
    text(ctx, names, 72, 306, 856, top - 410, { size: 62, min: 30, family: 'serif', italic: true, weight: '600', color: ink, align: 'left', valign: 'middle', lineHeight: 1.02 });
    text(ctx, label_ ? t('Di sebalik tabir {event}', { event: label_ }) : t('Di sebalik tabir majlis'), 72, top - 96, 856, 40, { size: 26, min: 16, family: 'body', color: '#3D3732', align: 'left' });
    cells.forEach((c, i) => photo(ctx, images[i], c, i));
    const y0 = footer + 50;
    rect(ctx, 72, y0, 8, 130, red);
    text(ctx, t('“Hari yang kami mahu ingat selamanya.”'), 104, y0, 824, 130, { size: 44, min: 24, family: 'serif', italic: true, color: ink, align: 'left', valign: 'middle', lineHeight: 1.1 });
    text(ctx, t('Hidup dibina daripada detik-detik kecil yang hanya kita sedari kemudian: senyuman, gelak tawa dan orang yang tepat di tempat yang tepat.'), 72, y0 + 160, 560, g.bottom - 220, { size: 23, min: 15, family: 'serif', color: '#3D3732', align: 'left', lineHeight: 1.3 });
    rect(ctx, 680, y0 + 160, 248, 150, '#FFFFFF'); ctx.strokeStyle = ink; ctx.lineWidth = 1.5; ctx.strokeRect(680, y0 + 160, 248, 150);
    bars(ctx, 696, y0 + 176, 216, 84, ink, 37); text(ctx, t('EDISI TERHAD'), 690, y0 + 270, 228, 28, { size: 16, family: 'mono', color: ink, track: 0.1 });
  },

  // Cream card between two black bars: a film strip on the right and the names running up the left like a spine.
  moment(ctx, g, images) {
    const { H, cells } = g, { names, date, event: label_ } = g.identity, ink = '#141012', amber = '#D9A54A';
    rect(ctx, 0, 0, 1000, H, '#F1EBDD'); grain(ctx, 0, 0, 1000, H, { seed: 38 });
    rect(ctx, 0, 34, 1000, 54, ink); rect(ctx, 0, H - 88, 1000, 54, ink);
    const b = bounds(cells), fx = b.x - 78, fr = b.r + 78, fy = b.y - 34, fb = b.b + 34;
    shadowed(ctx, 18, 8, 'rgba(0,0,0,.3)', () => rect(ctx, fx, fy, fr - fx, fb - fy, '#161210'));
    ctx.fillStyle = '#F1EBDD'; for (let y = fy + 18; y < fb - 34; y += 50) for (const x of [fx + 18, fr - 46]) { ctx.beginPath(); ctx.roundRect(x, y, 28, 30, 5); ctx.fill(); }
    ctx.save(); ctx.translate(fx + 56, fb); ctx.rotate(-Math.PI / 2); text(ctx, `WARKAH  ${t('KENANGAN')}  ${serial(date)}`.repeat(3), 0, -4, fb - fy, 20, { size: 14, min: 10, family: 'mono', color: amber, align: 'left', track: 0.12 }); ctx.restore();
    cells.forEach((c, i) => { photo(ctx, images[i], c, i); text(ctx, `${i + 1}`, fr - 30, c.y + c.h / 2 - 12, 26, 26, { size: 18, family: 'mono', color: amber }); });
    const len = H - 280;
    ctx.save(); ctx.translate(60, 140 + len); ctx.rotate(-Math.PI / 2); text(ctx, names || t('Detik Itu'), 0, 0, len, 110, { size: 104, min: 40, family: 'serif', color: ink, valign: 'middle', lineHeight: 1 }); ctx.restore();
    ctx.save(); ctx.translate(176, 140 + len); ctx.rotate(-Math.PI / 2); text(ctx, join(t('DETIK ITU'), label_, date), 0, 0, len, 30, { size: 20, min: 13, family: 'mono', color: '#5E4636', track: 0.14 }); ctx.restore();
  },

  // A ransom-note collage: each letter cut from different paper in a different typeface, glued down the right edge.
  letters(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_ } = g.identity;
    rect(ctx, 0, 0, 1000, H, '#E7DCCB'); grain(ctx, 0, 0, 1000, H, { seed: 39, amount: 1.5 });
    cells.forEach((c, i) => { shadowed(ctx, 10, 5, 'rgba(0,0,0,.25)', () => rect(ctx, c.x - 10, c.y - 10, c.w + 20, c.h + 20, '#FFFFFF')); photo(ctx, images[i], c, i); });
    const word = Array.from(t('KENANGAN')), area = footer - 90, size = Math.min(170, area / word.length);
    const papers = [['#F4C2CF', '#B3262E', 'serif', '700'], ['#141012', '#FFFFFF', 'body', '600'], ['#FCE38A', '#2D4E9B', 'news', '700'], ['#FFFFFF', '#141012', 'mono', '500'], ['#B5D8F7', '#6B2119', 'serif', '700'], ['#E5432F', '#FFFFFF', 'body', '600'], ['#F7F1E3', '#1F7A4D', 'hand', '600'], ['#C7E9B0', '#141012', 'serif', '700']];
    const rnd = seeded(40);
    word.forEach((ch, n) => {
      const [paper, inkC, fam, wt] = papers[n % papers.length], cx = 875 + (rnd() - 0.5) * 30, cy = 70 + n * size + size / 2, s = size * (0.82 + rnd() * 0.12);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate((rnd() - 0.5) * 0.36);
      ctx.shadowColor = 'rgba(0,0,0,.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; ctx.fillStyle = paper; ctx.beginPath();
      const pts = 10; for (let k = 0; k < pts; k++) { const a = (k / pts) * TAU + Math.PI / 4, r = (s / 2) * (1.1 + (rnd() - 0.5) * 0.18); ctx.lineTo(Math.max(-s / 2, Math.min(s / 2, Math.cos(a) * r * 1.2)), Math.max(-s / 2, Math.min(s / 2, Math.sin(a) * r * 1.2))); }
      ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent';
      text(ctx, ch, -s / 2, -s * 0.44, s, s * 0.9, { size: s * 0.74, min: 10, family: fam, weight: wt, color: inkC, valign: 'middle', lineHeight: 1 });
      ctx.restore();
    });
    text(ctx, names, 60, footer + 50, 880, g.bottom - 150, { size: 66, min: 30, family: 'hand', weight: '600', color: '#2B1B18', valign: 'middle' });
    label(ctx, join(label_, date), 60, H - 80, 880, 20, '#5E4636');
  },

  // Editorial white: photos with soft shadows, a sideways caption column and "OUR STORY" in tall condensed capitals.
  ourstory(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_ } = g.identity, ink = '#141012';
    rect(ctx, 0, 0, 1000, H, '#FFFFFF'); grain(ctx, 0, 0, 1000, H, { seed: 41, amount: 0.35 });
    text(ctx, t('BAB 01'), 840, 40, 130, 28, { size: 20, family: 'mono', color: ink, track: 0.16 });
    cells.forEach((c, i) => { shadowed(ctx, 22, 10, 'rgba(0,0,0,.22)', () => rect(ctx, c.x, c.y, c.w, c.h, '#000')); photo(ctx, images[i], c, i); });
    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(846, 90); ctx.lineTo(846, footer - 10); ctx.stroke();
    const len = footer - 110;
    ctx.save(); ctx.translate(870, footer - 10); ctx.rotate(-Math.PI / 2); text(ctx, join(label_, date).toUpperCase(), 0, 0, len, 50, { size: 38, min: 18, family: 'body', weight: '600', color: ink, align: 'left', track: 0.08 }); ctx.restore();
    ctx.save(); ctx.translate(924, footer - 10); ctx.rotate(-Math.PI / 2); text(ctx, names, 0, 0, len, 44, { size: 30, min: 16, family: 'mono', color: '#56504A', align: 'left' }); ctx.restore();
    ctx.save(); ctx.translate(500, footer + 40); ctx.scale(0.82, 1.35); text(ctx, t('KISAH KITA'), -600, 0, 1200, 150, { size: 168, min: 60, family: 'body', weight: '600', color: ink, lineHeight: 1 }); ctx.restore();
    rule(ctx, H - 92, 56, 888, ink, [], 2);
    text(ctx, names, 56, H - 74, 888, 36, { size: 24, min: 15, family: 'mono', color: '#56504A', align: 'left' });
  },

  // A camera viewfinder in black: barcode edges, REC light, corner brackets and running timecode on every frame.
  capture(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, white = '#F8F8F6';
    rect(ctx, 0, 0, 1000, H, '#0E0E0E'); grain(ctx, 0, 0, 1000, H, { seed: 42, dark: true, amount: 1.2 });
    bars(ctx, 0, 0, 1000, 26, white, 43); bars(ctx, 0, H - 26, 1000, 26, white, 44);
    ctx.strokeStyle = white; ctx.lineWidth = 6; ctx.strokeRect(72, 64, 856, top - 116);
    text(ctx, t('ABADIKAN'), 90, 86, 820, 80, { size: 76, family: 'body', weight: '600', color: white, track: 0.12 });
    text(ctx, t('HARI INI'), 90, 162, 820, top - 300, { size: 132, min: 60, family: 'body', weight: '600', color: white, valign: 'middle', lineHeight: 1 });
    rect(ctx, 72, top - 100, 856, 48, white); text(ctx, date, 90, top - 92, 820, 34, { size: 24, family: 'mono', weight: '500', color: '#0E0E0E', track: 0.2 });
    cells.forEach((c, i) => {
      photo(ctx, images[i], c, i);
      ctx.strokeStyle = white; ctx.lineWidth = 4; const k = Math.min(46, c.w / 6), m = 16;
      for (const [x, y, sx, sy] of [[c.x + m, c.y + m, 1, 1], [c.x + c.w - m, c.y + m, -1, 1], [c.x + m, c.y + c.h - m, 1, -1], [c.x + c.w - m, c.y + c.h - m, -1, -1]]) { ctx.beginPath(); ctx.moveTo(x, y + k * sy); ctx.lineTo(x, y); ctx.lineTo(x + k * sx, y); ctx.stroke(); }
      ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.7)'; ctx.shadowBlur = 6;
      if (i === 0) { ctx.fillStyle = '#FF3B30'; ctx.beginPath(); ctx.arc(c.x + 46, c.y + 50, 9, 0, TAU); ctx.fill(); text(ctx, 'REC', c.x + 62, c.y + 37, 120, 28, { size: 22, family: 'mono', weight: '500', color: white, align: 'left' }); }
      text(ctx, `00:00:0${i + 1}:${String(12 + i * 7).padStart(2, '0')}`, c.x + c.w - 260, c.y + c.h - 54, 230, 28, { size: 20, family: 'mono', color: white, align: 'right' });
      ctx.restore();
    });
    text(ctx, names, 72, footer + 40, 856, g.bottom - 150, { size: 58, min: 26, family: 'body', weight: '600', color: white, valign: 'middle' });
    text(ctx, label_, 72, H - 104, 856, 34, { size: 23, min: 15, family: 'mono', color: '#A9A9A9', track: 0.1 });
  },

  // Monochrome cheer: tall headline between double rules with drawn stars, rounded photos and a barcode band.
  happy(ctx, g, images) {
    const { H, footer, top, cells } = g, { names, date, event: label_ } = g.identity, ink = '#141012';
    rect(ctx, 0, 0, 1000, H, '#FFFFFF'); grain(ctx, 0, 0, 1000, H, { seed: 45, amount: 0.35 });
    rule(ctx, 44, 40, 920, ink, [], 5); rule(ctx, 56, 40, 920, ink, [], 1.5);
    star(ctx, 92, top / 2 + 6, 26, ink); star(ctx, 908, top / 2 + 6, 26, ink);
    ctx.save(); ctx.translate(500, 80); ctx.scale(0.85, 1.3); text(ctx, t('DETIK GEMBIRA'), -460, 0, 920, 110, { size: 104, min: 50, family: 'body', weight: '600', color: ink, lineHeight: 1 }); ctx.restore();
    rule(ctx, top - 56, 40, 920, ink, [], 1.5); rule(ctx, top - 44, 40, 920, ink, [], 5);
    cells.forEach((c, i) => { photo(ctx, images[i], c, i, 26); round(ctx, c.x, c.y, c.w, c.h, 26, null, ink, 6); });
    const y0 = footer + 40; rect(ctx, 40, y0, 920, 130, ink); bars(ctx, 70, y0 + 20, 860, 90, '#FFFFFF', 46);
    for (let k = 0; k < 3; k++) { star(ctx, 120 + k * 40, y0 + 186, 13, ink); star(ctx, 800 + k * 40, y0 + 186, 13, ink); }
    text(ctx, t('SETIAP DETIK'), 260, y0 + 168, 480, 40, { size: 28, family: 'body', weight: '600', color: ink, track: 0.2 });
    text(ctx, names, 60, y0 + 226, 880, g.bottom - 350, { size: 56, min: 24, family: 'serif', italic: true, weight: '600', color: ink, valign: 'middle' });
    text(ctx, join(label_, date), 60, H - 66, 880, 30, { size: 20, min: 14, family: 'mono', color: '#56504A', track: 0.08 });
  },

  // A colour-coded photo series: numbered colour bars under each photo and a printed spine down the right.
  series(ctx, g, images) {
    const { H, footer, cells } = g, { names, date, event: label_, hashtag } = g.identity, ink = '#141012', pink = '#D6336C';
    rect(ctx, 0, 0, 1000, H, '#FFFFFF'); grain(ctx, 0, 0, 1000, H, { seed: 47, amount: 0.3 });
    const colours = ['#7CB342', '#3B82F6', '#EC4899', '#8B5CF6', '#F97316', '#14B8A6'];
    text(ctx, t('SIRI GAMBAR'), 50, 46, 520, 44, { size: 38, family: 'body', weight: '600', color: ink, align: 'left', track: 0.14 });
    text(ctx, t('JILID 01'), 560, 54, 270, 30, { size: 20, family: 'mono', color: ink, align: 'right', track: 0.14 });
    colours.slice(0, 6).forEach((col, k) => rect(ctx, 50 + k * 130, 102, 120, 10, col));
    cells.forEach((c, i) => { photo(ctx, images[i], c, i); rect(ctx, c.x, c.y + c.h + 8, c.w, 12, colours[i % colours.length]); text(ctx, `${two(i)} / ${two(cells.length - 1)}`, c.x, c.y + c.h + 26, c.w, 26, { size: 18, family: 'mono', color: '#56504A', align: 'right' }); });
    rect(ctx, 848, 0, 4, H, '#F4C2CF');
    const len = footer - 60;
    ctx.save(); ctx.translate(872, len + 30); ctx.rotate(-Math.PI / 2);
    text(ctx, t('SIRI GAMBAR'), len * 0.55, 0, len * 0.45, 64, { size: 58, min: 24, family: 'body', weight: '600', color: pink, align: 'right', track: 0.06 });
    bars(ctx, len * 0.3, 8, len * 0.22, 50, ink, 48);
    text(ctx, hashtag || `#${t('KENANGAN')}`, 0, 0, len * 0.28, 64, { size: 40, min: 18, family: 'body', weight: '600', color: pink, align: 'left' });
    ctx.restore();
    text(ctx, names, 50, footer + 40, 900, g.bottom - 120, { size: 52, min: 24, family: 'body', weight: '600', color: ink, align: 'left', valign: 'middle' });
    text(ctx, join(label_, date), 50, H - 66, 900, 30, { size: 21, min: 14, family: 'mono', color: '#56504A', align: 'left', track: 0.06 });
  }
};

/** Draws the artwork for a design (everything except the optional "from · #hashtag" tail). */
export function drawArt(ctx, g, images, assets = {}) {
  const fn = ART[g.key]; if (!fn) throw new Error('unknown_strip_design');
  ctx.save(); fn(ctx, { ...g, H: g.artHeight, footer: g.artHeight - g.bottom }, images, assets); ctx.restore();
}
