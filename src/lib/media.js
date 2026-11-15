import { silenceForRecording } from "./sound.js";
import { checkAbort, wait, aborted } from "./capture-session.js";
// Video message (up to 15 s, Company Profile) and boomerang (a short burst played forward then back, baked into a file
// so every phone loops it the same way). Both end as one small video Blob; the wall only needs <video>.

// Prefer mp4 (iPhone, newer Chrome), else webm.
export function pickVideoMime() {
  const list = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  return list.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) || "";
}

export const supportsRecording = () => Boolean(window.MediaRecorder && navigator.mediaDevices?.getUserMedia);

const BASE_TYPE = (mime) => (mime || "video/webm").split(";")[0];

/** Real recording with finite duration, a rejecting error path, and cancellable callbacks.
 * @param {MediaStream} stream
 * @param {{maxSeconds?: number, onTick?: (seconds: number) => void, signal?: AbortSignal}} options
 */
export function startRecording(stream, { maxSeconds = 15, onTick = () => {}, signal } = {}) {
  checkAbort(signal);
  const mime = pickVideoMime();
  const recorder = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 1_800_000 });
  const releaseSound=silenceForRecording();
  const chunks = [], started = Date.now();
  let tick, settled = false, resolveDone, rejectDone;
  const done = new Promise((resolve, reject) => { resolveDone = resolve; rejectDone = reject; });
  const cleanup = () => { releaseSound();clearInterval(tick); signal?.removeEventListener("abort", cancel); recorder.ondataavailable = recorder.onstop = recorder.onerror = null; };
  const fail = error => { if (settled) return; settled = true; cleanup(); try { if (recorder.state !== "inactive") recorder.stop(); } catch { /* encoder already stopped */ } rejectDone(error); };
  const cancel = () => fail(aborted());
  recorder.ondataavailable = e => { if (!settled && e.data.size) chunks.push(e.data); };
  recorder.onerror = e => fail(e.error || new Error("Recording failed"));
  recorder.onstop = () => {
    if (settled) return;
    const blob = new Blob(chunks, { type: BASE_TYPE(recorder.mimeType || mime) });
    if (!blob.size) { fail(new Error("Empty recording")); return; }
    settled = true; cleanup(); resolveDone({ blob, seconds: Math.round((Date.now() - started) / 1000) });
  };
  signal?.addEventListener("abort", cancel, { once: true });
  try {
    recorder.start(200);
    tick = setInterval(() => {
      if (settled) return;
      const seconds = (Date.now() - started) / 1000; onTick(seconds);
      if (seconds >= maxSeconds && recorder.state === "recording") recorder.stop();
    }, 100);
  } catch (error) { fail(error); }
  return { stop: () => { if (!settled && recorder.state === "recording") recorder.stop(); }, cancel, done, recorder };
}

/**
 * Boomerang: grab `frames` frames from a playing <video> over about frames/fps seconds, then render
 * 0..n-1, n-2..1 into a canvas while recording it, so the file loops seamlessly.
 */
export async function captureBoomerang(video, { frames = 18, fps = 12, maxSide = 720, mirror = false, onStage = () => {}, signal, shouldStop = () => false } = {}) {
  checkAbort(signal);
  if (!video.videoWidth || !video.videoHeight) throw new Error("Camera is not ready");
  const vw = video.videoWidth || 720;
  const vh = video.videoHeight || 960;
  const scale = Math.min(1, maxSide / Math.max(vw, vh));
  const w = Math.round(vw * scale) & ~1;   // even sizes: the mp4 encoders insist
  const h = Math.round(vh * scale) & ~1;
  onStage("capture");
  const shots = [];
  for (let i = 0; i < frames; i++) {
    checkAbort(signal);
    if (i >= 2 && shouldStop()) break;
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const ctx = c.getContext("2d");
    if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, w, h);
    shots.push(c);
    await wait(1000 / fps, signal);
  }
  onStage("encode");
  const out = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const octx = out.getContext("2d");
  octx.drawImage(shots[0], 0, 0);
  const stream = out.captureStream(fps);
  let recording;
  try {
    recording = startRecording(stream, { maxSeconds: 30, signal });
    // Observe abort/error immediately, including while frames are still being encoded.
    recording.done.catch(() => {});
    const order = [...shots.keys(), ...[...shots.keys()].slice(1, -1).reverse()];
    for (const i of order) {
      checkAbort(signal); octx.drawImage(shots[i], 0, 0);
      await wait(1000 / fps, signal);
    }
    await wait(150, signal); recording.stop();
    return (await recording.done).blob;
  } finally {
    recording?.cancel(); stream.getTracks().forEach(track => track.stop());
    shots.forEach(canvas => { canvas.width = canvas.height = 0; });
  }
}

/** File extension for an uploaded / downloaded clip. */
export const clipExt = (blob) => ((blob.type || "").includes("mp4") ? "mp4" : "webm");
