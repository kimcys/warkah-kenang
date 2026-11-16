// Story format for a video message or boomerang: the clip played into a 720 x 1280 (9:16) canvas between the couple's names
// and the hashtag, with the guest's captions, and recorded again with MediaRecorder. Like the highlight reel it runs in
// the browser in real time (a 15 s clip takes about 15 s), so the caller shows progress.
import { displayNames } from "./names.js";
import { pickVideoMime, supportsRecording } from "./media.js";
import { fontsReady } from "./frames.js";
import { chunks } from "./captions.js";
import { t } from "./i18n.js";

const W = 720;
const H = 1280;
const FPS = 30;
const BOOMERANG_LOOPS = 2;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const wrap = (ctx, text, maxWidth) => {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
};

// A recorded webm often reports an unknown length: seeking far past the end makes the browser work it out.
async function knownDuration(video) {
  if (Number.isFinite(video.duration) && video.duration > 0) return video.duration;
  await new Promise((resolve) => { video.addEventListener("durationchange", resolve, { once: true }); video.currentTime = 1e7; setTimeout(resolve, 1500); });
  const d = Number.isFinite(video.duration) ? video.duration : 15;
  video.currentTime = 0;
  await new Promise((resolve) => { video.addEventListener("seeked", resolve, { once: true }); setTimeout(resolve, 500); });
  return d;
}

export const canStoryVideo = () => supportsRecording() && Boolean(HTMLCanvasElement.prototype.captureStream);

/**
 * @param clip      Blob of the video / boomerang
 * @param type      "video" | "boomerang" (a boomerang loops twice and is silent)
 * @returns { blob, ext, seconds }
 */
export async function storyVideo({ event, clip, type = "video", from = "", captions = "", onProgress = () => {} }) {
  if (!canStoryVideo()) throw new Error("recording not supported");
  await fontsReady();
  const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  const ink = css("--ink", "#2f4a2a");
  const accent = css("--accent", "#e11d48");
  const paper = css("--paper", "#f4f1ec");
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");

  const url = URL.createObjectURL(clip);
  const video = Object.assign(document.createElement("video"), { src: url, playsInline: true, preload: "auto" });
  const boomerang = type === "boomerang";
  video.loop = boomerang;
  video.muted = boomerang;
  await new Promise((resolve, reject) => { video.onloadedmetadata = resolve; video.onerror = () => reject(new Error("clip not readable")); });
  const length = await knownDuration(video);
  const total = Math.min(boomerang ? length * BOOMERANG_LOOPS : length, 20);
  const parts = chunks(captions);

  // Audio: only when the browser lets it run, and with a muted tone so the recorder gets audio from the first frame
  // (a recorder waits for the audio track's first samples and would otherwise drop the start of the video).
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audio = AudioCtx && !boomerang ? new AudioCtx() : null;
  if (audio) await Promise.race([audio.resume?.().catch(() => {}), sleep(400)]);
  const sink = audio && audio.state === "running" ? audio.createMediaStreamDestination() : null;
  if (sink) {
    const hum = audio.createOscillator();
    const mute = audio.createGain();
    mute.gain.value = 0;
    hum.connect(mute).connect(sink);
    hum.start();
    try { audio.createMediaElementSource(video).connect(sink); } catch { /* the clip stays silent */ }
  }

  let stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0];
  const manual = typeof track?.requestFrame === "function";
  if (!manual) stream = canvas.captureStream(FPS);
  sink?.stream.getAudioTracks().forEach((a) => stream.addTrack(a));
  const mime = pickVideoMime();
  const recorder = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 3_000_000 });
  const pieces = [];
  const finished = new Promise((resolve) => {
    recorder.ondataavailable = (e) => e.data.size && pieces.push(e.data);
    recorder.onstop = () => resolve(new Blob(pieces, { type: (recorder.mimeType || mime || "video/webm").split(";")[0] }));
  });

  // the part that never changes is drawn once
  const backdrop = Object.assign(document.createElement("canvas"), { width: W, height: H });
  {
    const b = backdrop.getContext("2d");
    const g = b.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, ink); g.addColorStop(1, "#14110f");
    b.fillStyle = g; b.fillRect(0, 0, W, H);
    b.textAlign = "center"; b.fillStyle = paper;
    b.font = "500 22px Jost, sans-serif"; b.fillText(t("MAJLIS PERKAHWINAN"), W / 2, 90);
    b.font = "italic 500 72px 'Cormorant Garamond', Georgia, serif"; b.fillText(`${displayNames(event.couple.first, event.couple.second)}`, W / 2, 180, W - 80);
    b.fillStyle = "#f4a3b3"; b.font = "500 26px Jost, sans-serif"; b.fillText(event.dateLabel, W / 2, 225);
    b.fillStyle = paper; b.font = "500 32px Jost, sans-serif";
    if (event.hashtag) b.fillText(event.hashtag, W / 2, 1190, W - 80);
    if (from) { b.fillStyle = "#b9b2a5"; b.font = "400 24px Jost, sans-serif"; b.fillText(t("dari {name}", { name: from }), W / 2, 1236, W - 80); }
  }

  const vw = video.videoWidth || 720;
  const vh = video.videoHeight || 960;
  const scale = Math.min(620 / vw, 760 / vh);
  const dw = Math.round(vw * scale);
  const dh = Math.round(vh * scale);
  const dx = Math.round((W - dw) / 2);
  const dy = 270;

  recorder.start(500);
  try { await video.play(); } catch { video.muted = true; await video.play().catch(() => {}); }
  const begin = performance.now();
  try {
    for (;;) {
      const sec = (performance.now() - begin) / 1000;
      if (sec >= total + 0.1 || (sec > 0.5 && !boomerang && video.ended)) break;
      ctx.drawImage(backdrop, 0, 0);
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.5)"; ctx.shadowBlur = 36; ctx.shadowOffsetY = 14;
      ctx.fillStyle = "#fff"; ctx.fillRect(dx - 6, dy - 6, dw + 12, dh + 12);
      ctx.restore();
      ctx.drawImage(video, dx, dy, dw, dh);
      if (parts.length) {
        const now = Math.min(video.currentTime / length, 0.999);
        ctx.font = "italic 500 36px 'Cormorant Garamond', Georgia, serif";
        ctx.textAlign = "center";
        const lines = wrap(ctx, parts[Math.floor(now * parts.length)], W - 140).slice(0, 2);
        const boxH = 22 + lines.length * 40;
        const top = dy + dh - boxH - 24;
        ctx.fillStyle = "rgba(0,0,0,0.62)"; ctx.fillRect(dx, top, dw, boxH + 12);
        ctx.fillStyle = "#fff";
        lines.forEach((l, i) => ctx.fillText(l, W / 2, top + 36 + i * 40, dw - 24));
      }
      if (manual) track.requestFrame();
      onProgress({ at: sec, total });
      await sleep(1000 / FPS);
    }
  } finally {
    video.pause();
    if (recorder.state !== "inactive") recorder.stop();
    audio?.close?.().catch(() => {});
    URL.revokeObjectURL(url);
  }
  const blob = await finished;
  return { blob, ext: blob.type.includes("mp4") ? "mp4" : "webm", seconds: total };
}
