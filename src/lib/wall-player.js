import { displayNames } from "./names.js";
import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { reducedMotion } from "./motion.js";
import { play } from "./sound.js";
import { ago } from "./time.js";

// The slideshow of every memory, one by one, for a guest: full screen, each one dropped in like a print, with a slow zoom on photos, wishes that
// rise line by line, clips and voice notes that play and then move on. Tap the left or right side (or swipe, or use the arrow keys) to go back or
// forward, tap the middle to pause, swipe down or press Escape to close. Photos stay 5 seconds, wishes as long as they take to read.

const isPhoto = (m) => m.type === "photo" || m.type === "strip";
const isClip = (m) => m.type === "video" || m.type === "boomerang";
const KIND_ICON = { photo: "photo", strip: "strip", message: "wish", voice: "voice", video: "video", boomerang: "boomerang" };
const holdFor = (m) => (m.type === "message" ? Math.min(9000, 3500 + (m.message || "").length * 55) : m.type === "strip" ? 5500 : 5000);

/**
 * `list` is the memories to show, in the order to show them. `tone(m)` gives a wish its paper colour name. `onAdd` opens the create page.
 * Returns { close }.
 */
export function openPlayer({ list, event, start = 0, tone = () => "cream", onClose = () => {}, onAdd = null, mount = document.body }) {
  if (!list.length) return { close() {} };
  const rm = reducedMotion();
  let i = Math.min(Math.max(0, start), list.length - 1);
  let paused = false; let timer = 0; let raf = 0; let started = 0; let elapsed = 0; let hold = 5000; let media = null; let muted = false; let ended = false; let closed = false;
  const names = `${displayNames(event.couple.first, event.couple.second)}`;

  const bg = h("div", { class: "wpl-bg" });
  const stage = h("div", { class: "wpl-stage" });
  const bar = h("div", { class: "wpl-bar" }, h("i"));
  const count = h("span", { class: "wpl-count" });
  const who = h("div", { class: "wpl-who" });
  const pauseBtn = h("button", { type: "button", class: "wpl-btn", "aria-label": t("Henti") }, icon("pause"));
  const muteBtn = h("button", { type: "button", class: "wpl-btn", "aria-label": t("Bunyi") }, icon("sound"));
  const fsBtn = h("button", { type: "button", class: "wpl-btn wpl-fs", "aria-label": t("Skrin penuh") }, icon("expand"));
  const closeBtn = h("button", { type: "button", class: "wpl-btn", "aria-label": t("Tutup") }, icon("close"));
  const prev = h("button", { type: "button", class: "wpl-nav l", "aria-label": t("Sebelum") }, icon("back"));
  const next = h("button", { type: "button", class: "wpl-nav r", "aria-label": t("Seterusnya") }, icon("forward"));
  const top = h("div", { class: "wpl-top" }, bar, h("div", { class: "wpl-row" }, h("span", { class: "wpl-title" }, names), count, h("span", { class: "wpl-tools" }, muteBtn, fsBtn, pauseBtn, closeBtn)));
  const root = h("div", { class: "wpl", role: "dialog", "aria-modal": "true", "aria-label": t("Tayangan slaid") }, bg, stage, top, prev, next, who);

  const stopMedia = () => { if (media) { try { media.pause(); } catch { /* ignore */ } media = null; } };
  const clear = () => { clearTimeout(timer); cancelAnimationFrame(raf); };
  const fillBar = (frac) => { bar.firstChild.style.transform = `scaleX(${Math.min(1, Math.max(0, frac))})`; };
  const tick = () => { if (paused || closed) return; fillBar((elapsed + performance.now() - started) / hold); raf = requestAnimationFrame(tick); };
  const schedule = (ms) => {
    clear(); hold = ms; elapsed = 0; started = performance.now(); fillBar(0);
    if (!paused) { raf = requestAnimationFrame(tick); timer = setTimeout(() => go(1), ms); }
  };

  function slideFor(m) {
    const caption = h("div", { class: "wpl-cap" }, h("b", {}, m.name || t("Tetamu")), h("span", {}, icon(KIND_ICON[m.type] || "photo")));
    if (isPhoto(m)) {
      const img = h("img", { src: m.mediaUrl, alt: m.message || t("Kenangan"), draggable: "false" });
      return h("div", { class: `wpl-print${m.type === "strip" ? " strip" : ""}` }, h("div", { class: "wpl-pic" }, img), caption);
    }
    if (isClip(m)) {
      const v = h("video", { src: m.mediaUrl, playsinline: true, autoplay: true, preload: "auto", loop: m.type === "boomerang" });
      v.muted = muted || m.type === "boomerang"; media = v;
      return h("div", { class: "wpl-print clip" }, h("div", { class: "wpl-pic" }, v), caption);
    }
    if (m.type === "voice") {
      const a = h("audio", { src: m.mediaUrl, preload: "auto" }); a.muted = muted; media = a;
      const bars = Array.from({ length: 28 }, (_, k) => h("i", { style: `--h:${20 + ((k * 37) % 70)}%;--d:${(0.6 + (k % 5) * 0.14).toFixed(2)}s;--l:${(-(k % 7) * 0.1).toFixed(1)}s` }));
      return h("div", { class: "wpl-print voice" }, h("div", { class: "wpl-vbox" }, h("span", { class: "wpl-vi" }, icon("voice")), h("div", { class: "wpl-bars" }, bars)), caption, a);
    }
    const words = `“${m.message || ""}”`;
    return h("div", { class: `wpl-wish tone-${tone(m)}` }, h("span", { class: "wpl-q" }, words), h("span", { class: "wpl-by" }, `${t("Daripada")} ${m.name || t("Tetamu")}`));
  }

  function show(dir = 1) {
    const m = list[i];
    stopMedia(); ended = false;
    const olds = [...stage.children]; const slide = slideFor(m);
    slide.classList.add("wpl-slide"); if (!rm) slide.style.setProperty("--dir", String(dir));
    stage.append(slide);
    olds.forEach((o) => { o.classList.add("out"); setTimeout(() => o.remove(), 420); });
    if (isPhoto(m)) bg.style.backgroundImage = `url("${m.mediaUrl}")`; else bg.style.backgroundImage = "";
    count.textContent = `${i + 1} / ${list.length}`;
    who.replaceChildren(h("span", { class: "wpl-time" }, m.createdAt ? ago(m.createdAt) : ""));
    const nxt = list[i + 1]; if (nxt && isPhoto(nxt)) { const pre = new Image(); pre.src = nxt.mediaUrl; }
    if (isClip(m) && m.type === "video") {
      media.addEventListener("ended", () => { ended = true; if (!paused) go(1); }, { once: true });
      media.play().catch(() => { media.muted = true; media.play().catch(() => {}); });
      schedule(30000);
    } else if (isClip(m)) { schedule(6500); media.play().catch(() => {}); }
    else if (m.type === "voice") {
      media.addEventListener("ended", () => { ended = true; if (!paused) go(1); }, { once: true });
      media.addEventListener("loadedmetadata", () => { if (isFinite(media.duration)) schedule(Math.min(65000, media.duration * 1000 + 600)); }, { once: true });
      media.play().catch(() => {}); schedule(20000);
    } else schedule(holdFor(m));
    if (!rm) play("rustle");
  }

  function finish() {
    clear(); stopMedia(); ended = true;
    [...stage.children].forEach((o) => { o.classList.add("out"); setTimeout(() => o.remove(), 420); });
    const end = h("div", { class: "wpl-end wpl-slide" },
      h("span", { class: "wpl-endseal" }, icon("seal")), h("strong", {}, t("Itu sahaja buat masa ini")), h("p", {}, t("{n} kenangan untuk {names}.", { n: list.length, names })),
      h("div", { class: "wpl-endbtns" }, h("button", { type: "button", class: "btn primary", onclick: () => { i = 0; stage.replaceChildren(); show(1); } }, icon("undo"), t("Main semula")),
        onAdd ? h("button", { type: "button", class: "btn light", onclick: () => { close(); onAdd(); } }, icon("camera"), t("Tambah kenangan")) : null,
        h("button", { type: "button", class: "wpl-link", onclick: () => close() }, t("Tutup"))));
    stage.append(end); fillBar(1); count.textContent = `${list.length} / ${list.length}`; who.replaceChildren();
  }

  function go(d) {
    if (closed) return;
    const n = i + d;
    if (n >= list.length) { finish(); return; }
    if (n < 0) { elapsed = 0; show(-1); return; }
    i = n; show(d);
  }
  const setPaused = (p) => {
    paused = p; root.classList.toggle("paused", p); pauseBtn.replaceChildren(icon(p ? "play" : "pause")); pauseBtn.setAttribute("aria-label", p ? t("Main") : t("Henti"));
    if (p) { elapsed += performance.now() - started; clear(); media?.pause?.(); }
    else if (!ended) { started = performance.now(); raf = requestAnimationFrame(tick); timer = setTimeout(() => go(1), Math.max(300, hold - elapsed)); media?.play?.().catch(() => {}); }
  };
  function close() {
    if (closed) return; closed = true; clear(); stopMedia();
    document.removeEventListener("keydown", key, true); document.body.style.overflow = "";
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    root.classList.remove("on"); setTimeout(() => root.remove(), 380); onClose();
  }
  const key = (e) => { if (e.key === "Escape") { e.preventDefault(); close(); } else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); else if (e.key === " ") { e.preventDefault(); setPaused(!paused); } };

  prev.addEventListener("click", () => go(-1)); next.addEventListener("click", () => go(1)); closeBtn.addEventListener("click", close);
  pauseBtn.addEventListener("click", () => setPaused(!paused));
  muteBtn.addEventListener("click", () => { muted = !muted; muteBtn.replaceChildren(icon(muted ? "soundOff" : "sound")); if (media) media.muted = muted && media.tagName !== "VIDEO" ? true : muted; });
  fsBtn.addEventListener("click", () => { if (document.fullscreenElement) document.exitFullscreen?.(); else root.requestFullscreen?.().catch(() => {}); });
  if (!document.documentElement.requestFullscreen) fsBtn.hidden = true;
  // swipe sideways to move, down to close, tap the middle to pause; the controls fade when nothing moves
  let sx = 0; let sy = 0; let st = 0; let idle = 0;
  const wake = () => { root.classList.remove("idle"); clearTimeout(idle); idle = setTimeout(() => root.classList.add("idle"), 2800); };
  root.addEventListener("pointermove", wake);
  stage.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; st = Date.now(); wake(); });
  stage.addEventListener("pointerup", (e) => {
    const dx = e.clientX - sx; const dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) close();
    else if (Math.abs(dx) < 8 && Math.abs(dy) < 8 && Date.now() - st < 400 && !e.target.closest("button, a, audio, video")) setPaused(!paused);
  });
  document.addEventListener("keydown", key, true); document.body.style.overflow = "hidden";
  mount.append(root); wake();
  requestAnimationFrame(() => root.classList.add("on"));
  show(1);
  return { close };
}
