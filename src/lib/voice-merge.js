// Merge every approved voice note into ONE mp3 (mono, 24 kHz, 64 kbps: about 0.5 MB per minute), with a short silence
// between guests, so the couple can listen to all the wishes in one go. Runs in the browser: each note is decoded by the
// browser (webm/opus on Chrome, mp4/aac on Safari), resampled, then encoded. The encoder is loaded only when this runs.
const RATE = 24000;
const KBPS = 64;

async function toMono(arrayBuffer, ctx) {
  const decoded = await ctx.decodeAudioData(arrayBuffer);
  const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(decoded.duration * RATE)), RATE);   // downmix + resample
  const src = off.createBufferSource();
  src.buffer = decoded;
  src.connect(off.destination);
  src.start();
  return (await off.startRendering()).getChannelData(0);
}

const toInt16 = (f32) => {
  const out = new Int16Array(f32.length);
  for (let i = 0; i < f32.length; i++) { const s = Math.max(-1, Math.min(1, f32[i])); out[i] = s < 0 ? s * 0x8000 : s * 0x7fff; }
  return out;
};

export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

/**
 * voices: [{ name, mediaUrl }] in the order they should play.
 * Returns { blob, chapters: [{ name, start }], seconds, skipped }. A note the browser cannot decode is skipped, not fatal.
 */
export async function mergeVoiceNotes(voices, { gapSeconds = 0.8, onProgress = () => {} } = {}) {
  const { Mp3Encoder } = await import("@breezystack/lamejs");
  const encoder = new Mp3Encoder(1, RATE, KBPS);
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const parts = [];
  const chapters = [];
  const gap = new Int16Array(Math.round(gapSeconds * RATE));
  let samples = 0;
  let skipped = 0;
  const push = (pcm) => {
    for (let i = 0; i < pcm.length; i += 1152) {
      const chunk = encoder.encodeBuffer(pcm.subarray(i, i + 1152));
      if (chunk.length) parts.push(chunk);
    }
    samples += pcm.length;
  };
  try {
    for (let i = 0; i < voices.length; i++) {
      onProgress(i + 1, voices.length);
      try {
        const data = await (await fetch(voices[i].mediaUrl)).arrayBuffer();
        const pcm = toInt16(await toMono(data, ctx));
        chapters.push({ name: voices[i].name || "Tetamu", start: samples / RATE });
        push(pcm);
        push(gap);
      } catch (err) { console.warn("voice note skipped", voices[i].name, err); skipped++; }
    }
  } finally { ctx.close?.(); }
  const tail = encoder.flush();
  if (tail.length) parts.push(tail);
  return { blob: new Blob(parts, { type: "audio/mpeg" }), chapters, seconds: samples / RATE, skipped };
}
