// Highlight reel: every approved video and boomerang (and, if asked, the guests' photos) played one after the other into a
// 720 x 1280 canvas and recorded with MediaRecorder, with a title card, the guest's name on each clip and an end card.
// It runs in the couple's browser, in real time (a 2 minute reel takes 2 minutes) and needs the tab in the foreground;
// no server, no ffmpeg download. Clips keep their own sound; boomerangs and photos are silent.
import { displayNames } from "./names.js";
import { pickVideoMime, supportsRecording } from "./media.js";
import { fontsReady } from "./frames.js";

const W = 720;
const H = 1280;
const FPS = 30;
const PHOTO_SECONDS = 3;
const CARD_SECONDS = 2.5;
const BOOMERANG_LOOPS = 2;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const loadImage = (src) => new Promise((resolve, reject) => { const img = new Image(); img.crossOrigin = "anonymous"; img.onload = () => resolve(img); img.onerror = reject; img.src = src; });

function contain(ctx, el, w, h) {
  const s = Math.min(W / w, H / h);
  ctx.drawImage(el, (W - w * s) / 2, (H - h * s) / 2, w * s, h * s);
}

function wrap(ctx, text, maxWidth) {
  const lines = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * @param clips   approved video / boomerang memories, oldest first
 * @param photos  optional approved photos shown for 3 s each (after the clips)
 * @returns { blob, seconds, used, ext }   `used` = how many clips / photos made it in
 */
export async function buildReel({ event, clips, photos = [], maxSeconds = 120, onProgress = () => {}, signal }) {
  if (!supportsRecording() || !HTMLCanvasElement.prototype.captureStream) throw new Error("recording not supported");
  await fontsReady();
  const mime = pickVideoMime();
  const css = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
  const ink = css("--ink", "#2f4a2a");
  const accent = css("--accent", "#e11d48");
  const paper = css("--paper", "#f4f1ec");
  const canvas = Object.assign(document.createElement("canvas"), { width: W, height: H });
  const ctx = canvas.getContext("2d");
  const names = `${displayNames(event.couple.first, event.couple.second)}`;

  // Sound from the clips goes into the recording only if the browser lets audio run. The recorder holds back all video until
  // the audio track delivers its first samples, and an empty destination delivers none: a muted tone keeps audio flowing from
  // the first frame (otherwise the title card is lost). If audio cannot run at all the reel is recorded silent.
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  const audio = AudioCtx ? new AudioCtx() : null;
  if (audio) await Promise.race([audio.resume?.().catch(() => {}), sleep(400)]);
  const sink = audio && audio.state === "running" ? audio.createMediaStreamDestination() : null;
  if (sink) {
    const hum = audio.createOscillator();
    const mute = audio.createGain();
    mute.gain.value = 0;
    hum.connect(mute).connect(sink);
    hum.start();
  }
  // Frames are pushed by hand (requestFrame) so a still title card is still recorded; browsers without it fall back to a timed capture.
  let stream = canvas.captureStream(0);
  const track = stream.getVideoTracks()[0];
  const manual = typeof track?.requestFrame === "function";
  if (!manual) stream = canvas.captureStream(FPS);
  sink?.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  const recorder = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 3_500_000 });
  const chunks = [];
  const finished = new Promise((resolve) => {
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => resolve(new Blob(chunks, { type: (recorder.mimeType || mime || "video/webm").split(";")[0] }));
  });

  const abortError = () => (signal?.aborted ? Object.assign(new Error("aborted"), { name: "AbortError" }) : null);
  let elapsed = 0;
  // Paint for `seconds` (fading in and out); `until()` ends it early, e.g. when a clip finished.
  // Cards and photos drift slowly (a 4 percent zoom over their time on screen): a perfectly still picture is dropped by
  // the recorder, which would make the title card flash by, and the movement also reads better than a frozen slide.
  const play = async (seconds, paint, { until = () => false, fade = 0.25, drift = true } = {}) => {
    const begin = performance.now();
    for (;;) {
      if (abortError()) throw abortError();
      const t = (performance.now() - begin) / 1000;
      if (t >= seconds || (t > 0.3 && until())) break;
      ctx.fillStyle = ink; ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = Math.max(0, Math.min(1, t / fade, (seconds - t) / fade));
      ctx.save();
      if (drift) { const z = 1 + 0.04 * (t / seconds); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); }
      paint();
      ctx.restore();
      ctx.globalAlpha = 1;
      if (manual) track.requestFrame();
      await sleep(1000 / FPS);
    }
    elapsed += (performance.now() - begin) / 1000;
  };

  const titleCard = (title, sub, small) => () => {
    ctx.fillStyle = paper; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.strokeRect(40, 40, W - 80, H - 80);
    ctx.textAlign = "center"; ctx.fillStyle = ink;
    ctx.font = "500 26px Jost, sans-serif"; ctx.fillText(small, W / 2, 470, W - 120);
    ctx.font = "italic 500 84px 'Cormorant Garamond', Georgia, serif"; ctx.fillText(title, W / 2, 620, W - 100);
    ctx.fillStyle = accent; ctx.font = "500 32px Jost, sans-serif"; ctx.fillText(sub, W / 2, 700, W - 120);
  };

  const caption = (m) => {
    const who = m.name || "";
    ctx.font = "italic 500 33px 'Cormorant Garamond', Georgia, serif";
    const lines = (m.message || "").trim() ? wrap(ctx, `“${m.message.trim()}”`, W - 120).slice(0, 2) : [];
    if (!who && !lines.length) return;
    const boxH = 30 + (who ? 44 : 0) + lines.length * 36;
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(0, H - 80 - boxH, W, boxH + 40);
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    let y = H - 80 - boxH + 44;
    if (who) { ctx.font = "500 34px Jost, sans-serif"; ctx.fillText(who, W / 2, y, W - 80); y += 44; }
    ctx.font = "italic 500 33px 'Cormorant Garamond', Georgia, serif";
    for (const l of lines) { ctx.fillText(l, W / 2, y, W - 80); y += 36; }
  };

  // Stay inside maxSeconds: clips go in oldest first until the budget is used, then photos.
  const budget = maxSeconds - 2 * CARD_SECONDS;
  const jobs = [];
  let planned = 0;
  for (const m of clips) {
    const guess = m.type === "boomerang" ? 2.8 * BOOMERANG_LOOPS : 12;
    if (planned + guess > budget && jobs.length) break;
    jobs.push({ photo: false, m }); planned += guess;
  }
  for (const m of photos) {
    if (planned + PHOTO_SECONDS > budget) break;
    jobs.push({ photo: true, m }); planned += PHOTO_SECONDS;
  }
  const total = planned + 2 * CARD_SECONDS;

  let used = 0;
  recorder.start(500);
  try {
    onProgress({ i: 0, n: jobs.length, at: 0, total });
    await play(CARD_SECONDS, titleCard(names, event.dateLabel, "KENANGAN"));
    let i = 0;
    for (const { photo, m } of jobs) {
      i += 1;
      onProgress({ i, n: jobs.length, at: elapsed, total });
      try {
        if (photo) {
          const img = await loadImage(m.mediaUrl);
          await play(PHOTO_SECONDS, () => contain(ctx, img, img.width, img.height));
        } else {
          const blobUrl = URL.createObjectURL(await (await fetch(m.mediaUrl)).blob());
          const video = Object.assign(document.createElement("video"), { src: blobUrl, playsInline: true, preload: "auto" });
          const boomerang = m.type === "boomerang";
          video.loop = boomerang;
          video.muted = boomerang;
          await new Promise((resolve, reject) => { video.onloadedmetadata = resolve; video.onerror = reject; });
          if (!boomerang && audio && sink) {
            try { audio.createMediaElementSource(video).connect(sink); } catch { /* sound is optional */ }
          }
          await video.play().catch(() => { video.muted = true; return video.play(); });
          const length = Math.min(boomerang ? (video.duration || 2.8) * BOOMERANG_LOOPS : video.duration || 15, 20);
          await play(length + 0.1, () => { if (video.videoWidth) contain(ctx, video, video.videoWidth, video.videoHeight); caption(m); }, { until: () => !boomerang && video.ended, drift: false });
          video.pause(); URL.revokeObjectURL(blobUrl);
        }
        used += 1;
      } catch (err) {
        if (err?.name === "AbortError") throw err;
        console.warn("reel: left out a clip that would not play", err);
      }
    }
    await play(CARD_SECONDS, titleCard(event.hashtag || names, event.hashtag ? names : event.dateLabel, "TERIMA KASIH"));
  } finally {
    if (recorder.state !== "inactive") recorder.stop();
    audio?.close?.().catch(() => {});
  }
  const blob = await finished;
  if (signal?.aborted) throw abortError();
  return { blob, seconds: elapsed, used, ext: blob.type.includes("mp4") ? "mp4" : "webm" };
}
