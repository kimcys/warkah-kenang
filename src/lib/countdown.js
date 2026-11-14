import { checkAbort, wait } from "./capture-session.js";
// Countdown for the camera: shows the number, and (group mode) beeps and says it out loud so everyone at the back of
// the group hears it too. Must start from a tap: phones only allow sound after a user gesture.
import { getLang } from "./i18n.js";

let audio;
function beep(freq = 880, ms = 140) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume?.();
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.35, audio.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + ms / 1000);
    osc.connect(gain).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + ms / 1000 + 0.02);
  } catch { /* no audio on this device: the number on screen still counts down */ }
}

const WORDS = {
  ms: ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "lapan", "sembilan", "sepuluh"],
  en: ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]
};
function say(text) {
  try {
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = getLang() === "en" ? "en-GB" : "ms-MY";
    u.rate = 1.05;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch { /* speech is optional */ }
}

/**
 * Counts `seconds` down to 0 in `el`. `onTick(s)` lets the caller change a hint ("make room!") as the count goes.
 * With `loud`, each second beeps (a higher, longer tone on the last one) and numbers up to 10 are spoken.
 */
/** @param {number} seconds @param {any} el @param {{loud?: boolean, onTick?: (seconds: number) => void, signal?: AbortSignal}} options */
export async function runCountdown(seconds, el, { loud = false, onTick = () => {}, signal } = {}) {
  checkAbort(signal);
  if (!seconds) return;
  el.hidden = false;
  try {
  for (let s = seconds; s > 0; s--) {
    checkAbort(signal);
    el.textContent = s;
    onTick(s);
    if (loud) {
      beep(s === 1 ? 1175 : 880, s === 1 ? 260 : 140);
      if (s <= 10 && (s <= 3 || s === seconds || s % 5 === 0)) say(WORDS[getLang()][s]);
    }
    await wait(1000, signal);
  }
  checkAbort(signal);
  onTick(0);
  if (loud) beep(1568, 320);   // the "click"
  } finally { el.hidden = true; if (signal?.aborted && loud) window.speechSynthesis?.cancel(); }
}
