// Video message (up to 15 s, Company Profile) and boomerang (a short burst played forward then back, baked into a file
// so every phone loops it the same way). Both end as one small video Blob; the wall only needs <video>.

// Prefer mp4 (iPhone, newer Chrome), else webm.
export function pickVideoMime() {
  const list = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  return list.find((t) => window.MediaRecorder?.isTypeSupported?.(t)) || "";
}

export const supportsRecording = () => Boolean(window.MediaRecorder && navigator.mediaDevices?.getUserMedia);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const BASE_TYPE = (mime) => (mime || "video/webm").split(";")[0];

/** Record `stream` until stop() or maxSeconds. Resolves { blob, seconds } through `done`. ~1.8 Mbps keeps 15 s near 3-4 MB. */
export function startRecording(stream, { maxSeconds = 15, onTick = () => {} } = {}) {
  const mime = pickVideoMime();
  const recorder = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 1_800_000 });   // no audioBitsPerSecond: Chrome's AAC encoder throws EncodingError at 64 kbps
  const chunks = [];
  const started = Date.now();
  let tick;
  const done = new Promise((resolve) => {
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => {
      clearInterval(tick);
      resolve({ blob: new Blob(chunks, { type: BASE_TYPE(recorder.mimeType || mime) }), seconds: Math.round((Date.now() - started) / 1000) });
    };
  });
  recorder.start(500);
  tick = setInterval(() => {
    const s = (Date.now() - started) / 1000;
    onTick(s);
    if (s >= maxSeconds && recorder.state === "recording") recorder.stop();
  }, 200);
  return { stop: () => recorder.state === "recording" && recorder.stop(), done, recorder };
}

/**
 * Boomerang: grab `frames` frames from a playing <video> over about frames/fps seconds, then render
 * 0..n-1, n-2..1 into a canvas while recording it, so the file loops seamlessly.
 */
export async function captureBoomerang(video, { frames = 18, fps = 12, maxSide = 720, mirror = false, onStage = () => {} } = {}) {
  const vw = video.videoWidth || 720;
  const vh = video.videoHeight || 960;
  const scale = Math.min(1, maxSide / Math.max(vw, vh));
  const w = Math.round(vw * scale) & ~1;   // even sizes: the mp4 encoders insist
  const h = Math.round(vh * scale) & ~1;
  onStage("capture");
  const shots = [];
  for (let i = 0; i < frames; i++) {
    const c = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const ctx = c.getContext("2d");
    if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); }
    ctx.drawImage(video, 0, 0, w, h);
    shots.push(c);
    await sleep(1000 / fps);
  }
  onStage("encode");
  const out = Object.assign(document.createElement("canvas"), { width: w, height: h });
  const octx = out.getContext("2d");
  octx.drawImage(shots[0], 0, 0);
  const stream = out.captureStream(fps);
  const mime = pickVideoMime();
  const recorder = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: 2_000_000 });
  const chunks = [];
  const finished = new Promise((resolve) => {
    recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    recorder.onstop = () => resolve(new Blob(chunks, { type: BASE_TYPE(recorder.mimeType || mime) }));
  });
  recorder.start(200);
  const order = [...shots.keys(), ...[...shots.keys()].slice(1, -1).reverse()];
  for (const i of order) {
    octx.drawImage(shots[i], 0, 0);
    await sleep(1000 / fps);
  }
  await sleep(150);
  recorder.stop();
  return finished;
}

/** File extension for an uploaded / downloaded clip. */
export const clipExt = (blob) => ((blob.type || "").includes("mp4") ? "mp4" : "webm");
