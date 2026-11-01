// Sound and vibration for taps and ceremonies: one switch (on by default, a tap on the speaker mutes it), kept on this device only. Every sound is made on the spot with the Web
// Audio API (no audio files, nothing to license or download), and short and soft so it can sit in a wedding hall or a quiet room.
import { h, icon } from "./dom.js";
import { t } from "./i18n.js";

export const SOUND_KEY = "kenang-sound";

/** Whether the person turned sound and vibration on in this browser (default: off). */
export function soundOn() { try { return localStorage.getItem(SOUND_KEY) !== "off"; } catch { return true; } }

/** Turns sound and vibration on or off for this device. */
export function setSound(on) {
  try { localStorage.setItem(SOUND_KEY, on ? "on" : "off"); } catch { /* private mode: it lasts for this page only */ }
  enabled = on;
}

let enabled = soundOn();
let ctx = null;
let master = null;
let noiseBuf = null;

function audio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => {}); return ctx; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor(); // keeps a stack of sounds from ever clipping
  master = ctx.createGain();
  master.gain.value = 0.7;
  master.connect(comp).connect(ctx.destination);
  const n = ctx.sampleRate; // one second of white noise, reused by every noisy sound
  noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return ctx;
}

// ---- the building blocks ----
const env = (g, t0, peak, attack, decay) => { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + decay); };

/** A tone that glides from one pitch to another while it fades. */
function tone(c, t0, { from, to = from, peak = 0.3, attack = 0.005, decay = 0.2, type = "sine" }) {
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t0);
  if (to !== from) o.frequency.exponentialRampToValueAtTime(to, t0 + attack + decay);
  env(g, t0, peak, attack, decay);
  o.connect(g).connect(master);
  o.start(t0); o.stop(t0 + attack + decay + 0.05);
}

/** A burst of filtered noise (paper, a latch, the hit of a stamp). */
function puff(c, t0, { type = "bandpass", freq = 3000, q = 0.8, peak = 0.2, attack = 0.004, decay = 0.08, offset = Math.random() * 0.5 }) {
  const s = c.createBufferSource(); const f = c.createBiquadFilter(); const g = c.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
  env(g, t0, peak, attack, decay);
  s.connect(f).connect(g).connect(master);
  s.start(t0, offset, attack + decay + 0.05);
}

// ---- the sounds ----
const SOUNDS = {
  /** The wax seal breaking or pressing: a low, soft thump. */
  thump(c, t) { tone(c, t, { from: 120, to: 42, peak: 0.6, decay: 0.28 }); puff(c, t, { type: "lowpass", freq: 700, peak: 0.25, decay: 0.05 }); },
  /** A letter's paper sliding out: a short, airy rustle. */
  rustle(c, t) { for (let i = 0; i < 5; i++) puff(c, t + i * 0.07 + Math.random() * 0.03, { freq: 2600 + Math.random() * 1800, q: 0.6, peak: 0.05 + Math.random() * 0.05, decay: 0.07 }); },
  /** The camera shutter: two quick clicks. */
  shutter(c, t) { puff(c, t, { type: "highpass", freq: 1500, peak: 0.28, decay: 0.03 }); tone(c, t, { from: 1900, to: 900, peak: 0.1, decay: 0.03 }); puff(c, t + 0.06, { type: "highpass", freq: 1100, peak: 0.22, decay: 0.05 }); },
  /** The postmark landing: a firm, short thud. */
  stamp(c, t) { tone(c, t, { from: 150, to: 55, peak: 0.7, decay: 0.14 }); puff(c, t, { type: "lowpass", freq: 1200, peak: 0.35, decay: 0.06 }); },
  /** The postcard dropping into the slot: a soft plop. */
  plop(c, t) { tone(c, t, { from: 520, to: 190, peak: 0.35, decay: 0.12 }); },
  /** A new memory arriving on the TV: a soft two-note chime. */
  chime(c, t) {
    for (const [at, f] of [[0, 880], [0.16, 1318.5]]) { tone(c, t + at, { from: f, peak: 0.22, attack: 0.01, decay: 1.1 }); tone(c, t + at, { from: f * 2, peak: 0.05, attack: 0.01, decay: 0.6 }); }
  },
  /** A small gold "ting": approved, saved, copied. */
  ting(c, t) { tone(c, t, { from: 1568, peak: 0.16, decay: 0.35 }); tone(c, t, { from: 2093, peak: 0.07, decay: 0.2 }); },
  /** The camera timer's count. */
  tick(c, t) { tone(c, t, { from: 1000, peak: 0.18, attack: 0.002, decay: 0.04 }); },
  /** Voice recording starts: two notes up. */
  recStart(c, t) { tone(c, t, { from: 660, to: 880, peak: 0.2, decay: 0.09 }); },
  /** Voice recording stops: two notes down. */
  recStop(c, t) { tone(c, t, { from: 880, to: 520, peak: 0.2, decay: 0.1 }); }
};

/** How the same moments feel in the hand, in milliseconds, on phones that can vibrate. */
const BUZZ = { thump: [18], stamp: [30], shutter: [10], plop: [12], ting: [8], chime: [], rustle: [], tick: [6], recStart: [14], recStop: [10] };

export const SOUND_NAMES = Object.keys(SOUNDS);

/** Plays one sound (and the matching vibration) if the person turned them on. Safe to call anywhere: it does nothing when off or unsupported. */
export function play(name) {
  if (!enabled || !SOUNDS[name]) return;
  try { navigator.vibrate?.(BUZZ[name] || []); } catch { /* not every phone allows it */ }
  const c = audio();
  if (!c) return;
  try { SOUNDS[name](c, c.currentTime + 0.005); } catch { /* a sound must never break a screen */ }
}

/** Plays a sound whether or not the switch is on: only for the review board, so a designer can hear each one. */
export function preview(name) {
  const was = enabled; enabled = true;
  try { play(name); } finally { enabled = was; }
}

/**
 * The one switch for sound and vibration: a small pill with a speaker icon. It starts off, keeps its state on this device only, and
 * confirms with a "ting" when turned on (a tap is also the gesture browsers need before they allow any sound).
 */
export function soundSwitch({ dark = false, compact = false } = {}) {
  const btn = h("button", { class: "sound-switch" + (dark ? " dark" : "") + (compact ? " compact" : ""), type: "button", "aria-pressed": String(soundOn()), title: t("Bunyi") });
  const paint = () => {
    const on = soundOn();
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? t("Bunyi hidup") : t("Senyap"));
    btn.replaceChildren(...[icon(on ? "sound" : "soundOff"), compact ? null : h("span", {}, on ? t("Bunyi hidup") : t("Senyap"))].filter(Boolean));
  };
  btn.addEventListener("click", (e) => { e.stopPropagation(); setSound(!soundOn()); paint(); play("ting"); }); // the switch is never also a tap on whatever is behind it
  paint();
  return btn;
}
