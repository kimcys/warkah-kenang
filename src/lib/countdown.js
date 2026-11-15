import { checkAbort, wait } from "./capture-session.js";
// Countdown for the camera: shows the number, and (group mode) beeps and says it out loud so everyone at the back of
// the group hears it too. Must start from a tap: phones only allow sound after a user gesture.
import { getLang } from "./i18n.js";

import { countdownCue, stopCountdownSound } from "./sound.js";

const WORDS = {
  ms: ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "lapan", "sembilan", "sepuluh"],
  en: ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"]
};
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
      countdownCue(s<=10&&(s<=3||s===seconds||s%5===0)?WORDS[getLang()][s]:null,getLang(),s===1);
    }
    await wait(1000, signal);
  }
  checkAbort(signal);
  onTick(0);

  } finally { el.hidden = true; if(loud)stopCountdownSound(); }
}
