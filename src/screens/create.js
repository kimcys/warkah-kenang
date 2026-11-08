import { browserSetupStorage, recordSetupTest, setupLinks } from "../lib/setup-progress.js";
import { demoNotice } from "../lib/demo-notice.js";
import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { renderFrame, shrink, decorate, looks, stickerOptions, messageCard, storyCard, cardToneOptions } from "../lib/frames.js";
import { feature } from "../lib/events.js";
import { shareOrSave } from "../lib/share.js";
import { startRecording, captureBoomerang, supportsRecording, clipExt } from "../lib/media.js";
import { runCountdown } from "../lib/countdown.js";
import { t, langSwitch } from "../lib/i18n.js";
import { doneHere, markDone } from "../lib/challenges.js";
import { listen } from "../lib/captions.js";
import { storyVideo, canStoryVideo } from "../lib/story-video.js";
import { marketingOn } from "../lib/site.js";
import { FRAME_NAMES, framesFor, isStripFrame } from "../lib/frame-list.js";
import { stripVars, isFilm } from "../lib/strip-styles.js";
import { STRIP_MAX, defaultLayoutFor, layoutFor, layoutsFor, normalizedCells, stripGeometry } from "../lib/strip-layouts.js";
import { capacityView, uploadError } from "../lib/guest-errors.js";
import { play, soundSwitch } from "../lib/sound.js";
import { quizCard } from "../lib/quiz-card.js";
import { quizFor } from "../lib/quiz.js";
import { takeHandoff } from "../lib/handoff.js";
import { postmarkSend, postNote } from "../lib/postmark-send.js";
import { consentRecord, needsTick, rememberTick } from "../lib/consent.js";
import { envelope, linerFor, initialsOf } from "../lib/envelope.js";
import { reducedMotion } from "../lib/motion.js";
import { isExpired as isEventExpired } from "../lib/expiry.js";
import { outbox } from "../lib/outbox.js";
import { recoveryPanel, receiptLabel } from "../lib/upload-recovery.js";
import { rememberMine } from "../lib/mine.js";

// A small picture of what was sent, kept on this phone so the wall can show the guest their own memory while it waits for approval.
async function thumbOf(blob) {
  try {
    const bmp = await createImageBitmap(blob);
    const c = Object.assign(document.createElement("canvas"), { width: 360, height: Math.round((bmp.height * 360) / bmp.width) });
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.7);
  } catch { return ""; }
}

// The live camera on the choose screen is behind a switch until it has been tried on real phones: open any event link with ?livecam=1
// to turn it on for this phone (and ?livecam=0 to turn it off). The normal camera screen and the photo picker work without it.
const liveCameraOn = () => {
  try {
    const q = new URLSearchParams(location.search).get("livecam");
    if (q === "1") localStorage.setItem("kenang-livecam", "1"); else if (q === "0") localStorage.removeItem("kenang-livecam");
    return localStorage.getItem("kenang-livecam") === "1" && Boolean(navigator.mediaDevices?.getUserMedia);
  } catch { return false; }
};

// Create flow:  1 choose  2 shoot or pick  3 frame  4 send  5 thank you
export function create({ event, slug, go, mount, rerender }) {
  const root = h("main", { class: "page flow" });
  const setupTestFlow = new URLSearchParams(location.search).has("setup-test");
  const setupReturn = () => h("a", { href: setupLinks(slug).checklist, onclick: (e) => { e.preventDefault(); go(setupLinks(slug).checklist); } }, t("Kembali ke persediaan"));
  const rememberedName = (() => { try { return localStorage.getItem("kenang-name") || ""; } catch { return ""; } })();
  // The frames this event offers (the couple chooses them in the dashboard); the first single-photo one is where a guest starts.
  const enabled = framesFor(event);
  const stripEnabled = enabled.some(isStripFrame);
  const state = { photos: [], frame: enabled.find((f) => !isStripFrame(f)) || "polaroid", name: rememberedName, message: "", consent: false, facing: "user", timer: 0, group: false, tone: "cream", look: "none", stickers: [], onPhoto: false, prompt: "", stripCount: 2, stripLayout: "", captions: "" };
  const LOOK_CSS = { none: "none", warm: "sepia(0.25) saturate(1.2) brightness(1.04)", bw: "grayscale(1) contrast(1.1)", film: "contrast(0.92) sepia(0.18) saturate(0.9)" };
  const FRAMES = () => enabled.map((id) => [id, t(FRAME_NAMES[id])]);
  const isStrip = (f = state.frame) => f.startsWith("strip");
  const names = `${event.couple.first} & ${event.couple.second}`;
  const hashtagLine = event.hashtag || "";
  // photo strips of 1 to 6 photos in several layouts on the paid packages; 2 photos on the others ("strip3" is the package flag's name)
  const maxStrip = feature(event, "strip3") ? STRIP_MAX : 2;
  // does a memory go straight to the wall? (the couple's setting; the rules enforce it again)
  const autoApproved = (type) => { const mode = getStore().getSettings?.(slug).autoApprove; return mode === "all" || (mode === "text" && type === "message"); };

  let stream = null;
  let recorder = null;
  let audioCtx = null;
  const stop = () => { stream?.getTracks().forEach((tr) => tr.stop()); stream = null; audioCtx?.close?.().catch(() => {}); audioCtx = null; };
  const recoverySupported = getStore().supportsUploadRecovery?.(slug) !== false;
  const retryable = (err) => recoverySupported && !uploadError(err).final;
  const sendEntry = async (entry) => {
    if (!["message", "photo", "strip", "voice", "video", "boomerang"].includes(entry.memory?.type) || (entry.memory.type !== "message" && !entry.blob)) {
      throw Object.assign(new Error("file_required"), { code: "file_required", status: 400 });
    }
    const line = root.querySelector(`[data-upload-id="${entry.clientId}"]`);
    if (line) line.replaceChildren(h("span", { class: "dots", "aria-hidden": "true" }), t("Menghantar…"));
    const receipt = await getStore().addMemory(slug, { ...entry.memory, clientId: entry.clientId }, entry.blob, { receipt: true });
    if (!receipt?.id) throw Object.assign(new Error("invalid_receipt"), { code: "invalid_receipt" });
    if (entry.setupTest) recordSetupTest(browserSetupStorage(), slug, receipt, entry.memory);
    // Local thumbnails/metadata must never turn an accepted upload into a reported transport failure.
    try { rememberMine(localStorage, slug, { id: receipt.id, ...entry.memory, status: receipt.status, private: receipt.private, thumb: ["photo", "strip"].includes(entry.memory.type) && entry.blob ? await thumbOf(entry.blob).catch(() => "") : "" }); } catch { /* storage unavailable */ }
    return receipt;
  };
  const deliver = (entry, existingOnly = false) => outbox().deliver(entry, sendEntry, { retryable, existingOnly });
  let flushing = false;
  const flushOutbox = async () => {
    if (flushing || !recoverySupported || (navigator.onLine === false && slug !== "demo")) return;
    flushing = true;
    try {
      const res = await outbox().flush(slug, sendEntry, { isFinal: (err) => !retryable(err) });
      const mineSent = res.sent.find((entry) => entry.clientId === state.clientId);
      if (mineSent && root.isConnected && root.querySelector('.ty')) sent(Promise.resolve({ state: "received", receipt: mineSent.receipt }), choose, mineSent);
    } finally { flushing = false; }
  };
  const onOnline = () => { flushOutbox(); };
  window.addEventListener("online", onOnline);
  const retryTimer = setInterval(flushOutbox, 20000);
  mount(() => { stop(); recorder?.state === "recording" && recorder.stop(); window.removeEventListener("online", onOnline); clearInterval(retryTimer); root.querySelectorAll(".upload-recovery").forEach((el) => el.dispose?.()); });

  const set = (...nodes) => { root.querySelectorAll(".upload-recovery").forEach((el) => el.dispose?.()); root.className = "page flow"; root.replaceChildren(...[demoNotice(slug), setupTestFlow ? h("aside", { class: "setup-test-notice" }, h("strong", {}, t("Kiriman ujian majlis")), h("p", {}, slug === "demo" ? t("Kiriman ujian demo hanya disimpan dalam pelayar ini. Tetamu pada peranti lain tidak dapat melihatnya.") : autoApproved("photo") ? t("Gambar ujian awam akan terus dipaparkan kepada tetamu yang mempunyai akses ke dinding.") : t("Gambar ujian menunggu kelulusan dan belum boleh dilihat oleh tetamu lain.")), h("p", {}, t("Gunakan gambar dengan kapsyen. Had pakej dan kelulusan biasa masih terpakai; tiada kiriman dipadam secara automatik.")), setupReturn()) : null, ...nodes.flat()].filter(Boolean)); window.scrollTo(0, 0); };
  const header = (title, back, right) => h("header", { class: "bar" },
    h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: back }, icon("back")),
    h("h1", {}, title),
    right || null);
  const step = (n, of) => h("span", { class: "step" }, `${n} / ${of}`);
  const bottom = (...nodes) => h("div", { class: "bottom" }, ...nodes.flat().filter(Boolean));

  /* ---------- 1. choose ---------- */
  // One obvious action (the selfie camera) and the other ways as one list. Room left for photos is told before any work and kept fresh
  // while the guest stays here; the server still decides, and the send screen explains a refusal.
  function choose() {
    if (isEventExpired(event)) {
      set(header(t("Kiriman pada peranti ini"), () => go(`/${slug}`)),
        h("p", { class: "muted pad20" }, t("Tempoh dinding telah tamat. Anda masih boleh menyemak resit atau memuat turun salinan pada peranti ini; kiriman baharu tidak dibuka.")),
        recoveryPanel({ slug, retry: (entry) => deliver(entry, true), supported: recoverySupported }));
      flushOutbox(); return;
    }
    stop(); state.photos = []; state.captions = ""; state.sendError = null;
    const done = doneHere(slug);
    const prompts = feature(event, "prompts") && event.prompts?.length ? event.prompts : [];
    const doneCount = prompts.filter((p) => done.includes(p)).length;
    const single = () => enabled.find((f) => !isStripFrame(f)) || "polaroid";
    const stripFrame = enabled.find(isStripFrame);
    const startCamera = () => { state.frame = single(); camera(); };
    const startUpload = () => { stop(); state.frame = single(); pick(); };
    const startStrip = () => { state.frame = stripFrame; camera(); };
    const startWish = () => { stop(); state.type = "message"; compose(); };

    const allowance = h("p", { class: "ch-allow", role: "status", hidden: true });
    const queued = h("div", { class: "ch-queue" });
    // The live preview: the framed front camera right here, and "Ambil swafoto" takes the photo from it. If the camera cannot be opened
    // (no permission, no camera) the preview disappears and the button opens the normal camera screen, so nothing depends on it.
    let live = null;
    if (liveCameraOn()) {
      const video = h("video", { class: "cam", autoplay: true, playsinline: true, muted: true });
      const overlay = h("div", { class: "frame-ov" });
      const info = h("p", { class: "cam-info", hidden: true });
      const f = single();
      overlay.className = `frame-ov ${f}`;
      if (f === "custom" && event.frameOverlayUrl) overlay.replaceChildren(h("img", { class: "custom-ov", src: event.frameOverlayUrl, alt: "" }));
      else if (f !== "none") overlay.replaceChildren(h("span", { class: "nm" }, names), h("span", { class: "dt" }, event.dateLabel || ""));
      live = { el: h("div", { class: "camview ch-cam", "aria-label": t("Pratonton kamera depan") }, video, overlay, info), video, ok: false };
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 } }, audio: false }).then((st) => {
        if (!live.el.isConnected) { st.getTracks().forEach((tr) => tr.stop()); return; }
        stream = st; video.srcObject = st; video.style.transform = "scaleX(-1)"; live.ok = true;
      }).catch(() => { live.el.remove(); live = null; paintLast(); });
    }
    let lastView = capacityView(null);
    const paintLast = () => paint(lastView);
    const takeLive = () => {
      const video = live.video;
      const c = Object.assign(document.createElement("canvas"), { width: video.videoWidth || 1280, height: video.videoHeight || 960 });
      const ctx = c.getContext("2d");
      ctx.translate(c.width, 0); ctx.scale(-1, 1); // the front camera is mirrored
      ctx.drawImage(video, 0, 0, c.width, c.height);
      state.frame = single(); state.type = "photo"; state.stripCount = 1; state.photos = [c.toDataURL("image/jpeg", 0.9)];
      stop();
      frameStep();
    };
    const panel = recoveryPanel({ slug, retry: (entry) => deliver(entry, true), supported: recoverySupported, showEmpty: new URLSearchParams(location.search).has("recovery") });
    queued.append(panel);
    const main = h("div", { class: "ch-main" });
    const listLabel = h("p", { class: "ch-label" });
    const rowsEl = h("div", { class: "ch-rows" });
    const row = (ico, label, sub, go, off) => h("button", { type: "button", class: `ch-row${off ? " off" : ""}`, "aria-disabled": off ? "true" : null, onclick: off ? null : () => { play("tick"); go(); } },
      h("span", { class: "ch-ic" }, icon(ico)), h("span", { class: "lbl" }, label), h("span", { class: "sub" }, sub), off ? h("span", { class: "ch-lock" }, icon("lock")) : null);
    const lock = (label, where) => row("lock", label, where, null, true);
    const paint = (v) => {
      lastView = v;
      const blocked = v.photosBlocked;
      if (live) live.el.hidden = blocked; // the preview only shows while a photo can still be taken // the limit, or uploads closed
      allowance.hidden = !(v.label && !blocked);
      allowance.replaceChildren(icon("images"), t(v.label || "", v.labelVars));
      if (v.closed || v.allBlocked) {
        main.replaceChildren(h("div", { class: "ch-card" }, icon("lock"), h("span", {}, h("strong", {}, t(v.allBlocked ? "Had kiriman percuma dicapai" : "Muat naik ditutup")), h("span", {}, t(v.note)))),
          h("button", { class: "btn primary", onclick: () => go(`/${slug}/wall`) }, icon("images"), t("Lihat dinding kenangan")));
      } else if (blocked) {
        main.replaceChildren(h("div", { class: "ch-card", role: "status" }, icon("images"), h("span", {}, h("strong", {}, t("Had gambar untuk majlis ini telah dicapai")), h("span", {}, t("Ucapan dan nota suara tiada had. Anda masih boleh menghantarnya.")))),
          h("button", { class: "btn primary", onclick: startWish }, icon("pen"), t("Tulis ucapan")));
      } else {
        main.replaceChildren(
          h("button", { class: "btn primary", onclick: () => (live?.ok ? takeLive() : startCamera()) }, icon("camera"), t("Ambil swafoto")),
          ...(live ? [h("button", { type: "button", class: "hh-link ch-more", onclick: () => { stop(); startCamera(); } }, t("Lebih banyak pilihan kamera"))] : []));
      }
      listLabel.textContent = blocked && !v.closed && !v.allBlocked ? t("Masih boleh dihantar") : t("Cara lain");
      const photoRow = (ico, label, sub, go) => (blocked ? row(ico, label, v.closed ? "" : t("Had dicapai"), null, true) : row(ico, label, sub, go));
      const voiceRow = row("mic", t("Nota suara"), t("Hingga {n} saat", { n: event.voiceMaxSeconds }), () => { stop(); voice(); }, (v.closed || v.allBlocked));
      const videoRow = feature(event, "video")
        ? row("video", t("Video ringkas"), t("Hingga {n} saat", { n: event.videoMaxSeconds || 15 }), () => { stop(); clipCamera("video"); }, (v.closed || v.allBlocked))
        : lock(t("Video ringkas"), t("Dalam pakej berbayar"));
      const boomRow = feature(event, "boomerang")
        ? row("loop", t("Boomerang"), t("Klip pendek ulang-alik"), () => { stop(); clipCamera("boomerang"); }, (v.closed || v.allBlocked))
        : lock(t("Boomerang"), t("Dalam pakej berbayar"));
      const stripRow = stripFrame ? photoRow("strip", t("Jalur gambar"), maxStrip > 2 ? t("1 hingga 6 gambar") : t("2 gambar"), startStrip) : null;
      const wishRow = row("pen", t("Tulis ucapan"), t("Pada kad"), startWish, (v.closed || v.allBlocked));
      rowsEl.classList.remove("in"); void rowsEl.offsetWidth;
      rowsEl.replaceChildren(...(blocked && !v.closed && !v.allBlocked
        ? [voiceRow, videoRow, boomRow, photoRow("camera", t("Swafoto"), "", null), photoRow("images", t("Muat naik gambar"), "", null), stripRow]
        : [photoRow("images", t("Muat naik gambar"), t("Dari galeri"), startUpload), stripRow, wishRow, voiceRow, videoRow, boomRow]).filter(Boolean).map((el, i) => { el.style.setProperty("--i", String(i)); return el; }));
      rowsEl.classList.add("in");
    };

    const list = h("div", { class: "chlist" });
    const drawList = () => list.replaceChildren(...prompts.map((p) => {
      const isDone = done.includes(p);
      const sel = state.prompt === p;
      return h("button", { class: `chitem${isDone ? " done" : ""}${sel ? " sel" : ""}`, "aria-pressed": String(sel), onclick: () => { state.prompt = sel ? "" : p; drawList(); } }, h("span", {}, p), sel ? h("em", {}, t("Dipilih")) : null);
    }));
    drawList();
    paint(lastView);
    if (new URLSearchParams(location.search).has("recovery")) requestAnimationFrame(() => queued.scrollIntoView({ block: "start" }));
    flushOutbox();
    const hero = h("div", { class: "ch-hero" },
      h("span", { class: "ch-seal" }, h("img", { src: "/brand/seal.webp", alt: "", width: 56, height: 56 }), h("i", { class: "ch-ring", "aria-hidden": "true" })),
      h("div", { class: "ch-who" }, h("em", {}, t("Tinggalkan kenangan untuk")), h("strong", {}, names), event.dateLabel ? h("small", {}, event.dateLabel) : null));
    set(
      header(t("Cipta kenangan"), () => go(`/${slug}`), h("span", { class: "hd-tools" }, soundSwitch({ compact: true }), langSwitch(rerender))),
      hero,
      event.memoryCap != null ? h("p", { class: "muted pad20" }, t("Semua ciri tersedia. Had {n} kiriman dikongsi oleh gambar, jalur gambar, ucapan, nota suara, video dan boomerang.", { n: event.memoryCap })) : null,
      allowance, queued, live?.el || null,
      main,
      prompts.length ? h("section", { class: "chcard" },
        h("div", { class: "chhead" },
          h("div", {}, h("p", { class: "eyebrow" }, t("Cabaran pengantin")), h("strong", { class: "serif" }, t("{done} daripada {n} siap", { done: doneCount, n: prompts.length }))),
          h("div", { class: "dots" }, prompts.map((p) => h("span", { class: done.includes(p) ? "dot on" : "dot" }, done.includes(p) ? icon("check") : null)))),
        list) : null,
      listLabel, rowsEl);
    // Ask how much room is left, and again every 10 seconds while the guest stays here (another guest may take the last place).
    const refresh = () => getStore().capacity?.(slug)?.then((cap) => { if (rowsEl.isConnected) paint(capacityView(cap)); }).catch(() => {});
    refresh();
    const timer = setInterval(() => { if (!rowsEl.isConnected) clearInterval(timer); else refresh(); }, 10000);
  }

  /* ---------- shared dark camera layout ---------- */
  function camShell({ back, chips, view, middle, controls }) {
    root.className = "page flow cam";
    root.replaceChildren(
      h("header", { class: "cam-top" }, h("button", { class: "iconbtn dark", "aria-label": t("Kembali"), onclick: back }, icon("back")), h("div", { class: "chiprow" }, chips)),
      view, middle || null, controls);
    window.scrollTo(0, 0);
  }
  const camChip = (ico, label, on, fn) => h("button", { class: `camchip${on ? " on" : ""}`, onclick: fn }, ico ? icon(ico) : null, label);
  // keep the chosen frame in view: the row scrolls sideways, and the chosen one must not sit half outside it
  const reveal = (bar) => requestAnimationFrame(() => { const on = bar.querySelector(".on"); if (on) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2; });
  // small previews of the layouts for `count` photos: tap one to arrange the strip that way
  const layoutPicker = (count, current, onPick) => {
    const list = layoutsFor(count);
    return h("div", { class: "layoutbar", role: "group", "aria-label": t("Susun atur") }, list.length < 2 ? [] : list.map((l) => {
      const on = layoutFor(count, current).id === l.id;
      return h("button", { type: "button", class: `layoutbtn${on ? " on" : ""}`, "aria-pressed": String(on), "aria-label": t(l.name), title: t(l.name), onclick: () => onPick(l.id) },
        h("span", { class: "lt", "aria-hidden": "true" }, normalizedCells(l).map((c) => h("i", { style: `left:${(c.x * 100).toFixed(1)}%;top:${(c.y * 100).toFixed(1)}%;width:${(c.w * 100).toFixed(1)}%;height:${(c.h * 100).toFixed(1)}%` }))));
    }));
  };
  const frameThumb = (key, label, on, fn) => h("button", { class: `fthumb${on ? " on" : ""}`, "aria-pressed": String(on), onclick: fn }, h("i", { class: `ft ${key}${isStrip(key) ? " stripx" : ""}${isFilm(key) ? " film" : ""}`, style: isStrip(key) ? stripVars(key) : null }), h("span", {}, label));

  /* ---------- 2a. camera ---------- */
  // The frame is picked here, before the shot, and drawn over the live view (matte, border, names) so the guest sees
  // what they will get. Group mode: longer timer, a beep and a spoken count, and a "make room" hint.
  async function camera() {
    state.type = isStrip() ? "strip" : "photo";
    state.stripCount = isStrip() ? Math.min(Math.max(state.stripCount, 1), maxStrip) : 1;
    state.stripLayout = layoutFor(state.stripCount, state.stripLayout).id;
    state.photos = [];
    const video = h("video", { class: "cam", autoplay: true, playsinline: true, muted: true });
    const count = h("div", { class: "countdown", hidden: true });
    const overlay = h("div", { class: "frame-ov" });
    const hint = h("div", { class: "cam-hint", hidden: true });
    const info = h("p", { class: "cam-info", hidden: true });
    let busy = false;
    const start = async () => {
      stop();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: state.facing, width: { ideal: 1600 } }, audio: false });
        video.srcObject = stream;
        video.style.transform = state.facing === "user" ? "scaleX(-1)" : "none";
        info.hidden = true; drawBoard();
      } catch {
        info.textContent = t("Kamera tidak dapat dibuka. Sila benarkan akses kamera, atau guna Muat naik.");
        info.hidden = false;
      }
    };
    const grab = () => {
      const c = Object.assign(document.createElement("canvas"), { width: video.videoWidth || 1280, height: video.videoHeight || 960 });
      const ctx = c.getContext("2d");
      if (state.facing === "user") { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
      ctx.drawImage(video, 0, 0, c.width, c.height);
      return c.toDataURL("image/jpeg", 0.9);
    };
    video.style.filter = LOOK_CSS[state.look];

    // A strip is shot onto its own layout: the chosen pattern is drawn in the viewfinder, the photos already taken sit in their places, the live
    // picture is in the next place, and the places still to come are empty. The single video underneath keeps feeding the shots.
    const board = h("div", { class: "stripboard" });
    const drawBoard = () => {
      const on = isStrip() && state.frame !== "none";
      board.hidden = !on; viewRef?.classList.toggle("stripmode", on); if (on) viewRef?.setAttribute("style", stripVars(state.frame));
      if (!on) { board.replaceChildren(); return; }
      const lay = layoutFor(state.stripCount, state.stripLayout);
      const g = stripGeometry(lay, { width: 1000, pad: 0, gap: 24 });
      const cur = Math.min(state.photos.length, lay.cells.length - 1);
      const cells = normalizedCells(lay).map((c, i) => {
        const box = `left:${(c.x * 100).toFixed(2)}%;top:${(c.y * 100).toFixed(2)}%;width:${(c.w * 100).toFixed(2)}%;height:${(c.h * 100).toFixed(2)}%`;
        if (state.photos[i]) return h("div", { class: "sb-cell done", style: box }, h("img", { src: state.photos[i], alt: "" }));
        if (i === cur) {
          const v = h("video", { autoplay: true, playsinline: true, muted: true }); v.muted = true; v.srcObject = stream || null;
          v.style.transform = state.facing === "user" ? "scaleX(-1)" : "none"; v.style.filter = LOOK_CSS[state.look];
          v.play?.().catch(() => {});
          return h("div", { class: "sb-cell live", style: box }, v);
        }
        return h("div", { class: "sb-cell", style: box }, h("span", {}, String(i + 1)));
      });
      board.className = `stripboard stripx${isFilm(state.frame) ? " film" : ""}`; board.setAttribute("style", stripVars(state.frame));
      board.replaceChildren(h("div", { class: "sb-wrap" }, h("div", { class: "sb-area", style: `--sb-ratio:${(g.areaW / g.areaH).toFixed(4)}` }, ...cells)),
        h("div", { class: "sb-cap" }, h("span", { class: "nm" }, names), h("span", { class: "dt" }, t("Gambar {i} / {n}", { i: Math.min(state.photos.length + 1, state.stripCount), n: state.stripCount }))));
    };
    let viewRef = null;
    const drawOverlay = () => {
      drawBoard();
      const f = state.frame;
      overlay.className = `frame-ov ${f}`;
      if (f === "none") { overlay.replaceChildren(); return; }
      if (f === "custom" && event.frameOverlayUrl) { overlay.replaceChildren(h("img", { class: "custom-ov", src: event.frameOverlayUrl, alt: "" })); return; }
      const line = isStrip() ? t("Gambar {i} / {n}", { i: Math.min(state.photos.length + 1, state.stripCount), n: state.stripCount }) : "";
      overlay.replaceChildren(h("span", { class: "nm" }, names), h("span", { class: "dt" }, line || event.dateLabel));
    };
    const timerLabel = () => (state.timer ? `${state.timer}s` : "Off");
    const timerChip = camChip("timer", timerLabel(), state.timer > 0, () => {
      const order = [0, 3, 5, 10];
      state.timer = order[(order.indexOf(state.timer) + 1) % order.length];
      drawChips();
    });
    const groupChip = camChip("users", "", state.group, () => {
      state.group = !state.group;
      if (state.group && state.timer < 5) state.timer = 10;
      drawChips(); showGroupHint();
    });
    const drawChips = () => {
      timerChip.lastChild.textContent = timerLabel(); timerChip.classList.toggle("on", state.timer > 0);
      groupChip.replaceChildren(icon("users"), state.group ? `${t("Kumpulan")} · ${state.timer}s` : t("Kumpulan")); groupChip.classList.toggle("on", state.group);
    };
    const showGroupHint = () => { hint.hidden = !state.group; hint.textContent = t("Rapatkan semua dalam bingkai. Pemasa {n} saat untuk kumpulan.", { n: state.timer }); };

    const stripCounts = h("div", { class: "stripcount" });
    const drawStripCounts = () => {
      stripCounts.hidden = !isStrip();
      const pick = (n) => { state.stripCount = n; state.stripLayout = defaultLayoutFor(n); state.photos = []; drawStripCounts(); drawOverlay(); };
      stripCounts.replaceChildren(
        h("div", { class: "counts" }, [...Array(maxStrip)].map((_, i) => i + 1).map((n) => h("button", { type: "button", class: state.stripCount === n ? "on" : "", "aria-pressed": String(state.stripCount === n), "aria-label": t("{n} gambar", { n }), onclick: () => pick(n) }, String(n)))),
        layoutPicker(state.stripCount, state.stripLayout, (id) => { state.stripLayout = id; drawStripCounts(); }));
      drawBoard();
    };
    // The frame is part of the shot (v2): swipe the viewfinder, tap the arrows, or use the dots to change it. The strip layouts stay under it.
    const frameName = h("span", { class: "fp-name" });
    const dots = h("div", { class: "framedots", "aria-hidden": "true" }, enabled.map(() => h("i")));
    const frameIdx = () => Math.max(0, enabled.indexOf(state.frame));
    const drawFrames = () => {
      frameName.textContent = t(FRAME_NAMES[state.frame]);
      [...dots.children].forEach((d, i) => d.classList.toggle("on", i === frameIdx()));
    };
    const slideIn = (dir) => { // the new frame arrives from the side it was swiped towards
      overlay.style.transition = "none"; overlay.style.transform = `translateX(${dir * 40}px)`; overlay.style.opacity = "0.3";
      void overlay.offsetWidth;
      overlay.style.transition = ""; overlay.style.transform = ""; overlay.style.opacity = "";
    };
    const selectFrame = (k) => {
      const wasStrip = isStrip();
      state.frame = k; state.photos = [];
      state.type = isStrip(k) ? "strip" : "photo";
      // choosing a strip starts at 2 photos (a strip of one is still possible with the 1 button); changing between strips keeps the count
      state.stripCount = isStrip(k) ? (wasStrip ? Math.min(Math.max(state.stripCount, 1), maxStrip) : Math.min(Math.max(2, 1), maxStrip)) : 1;
      state.stripLayout = layoutFor(state.stripCount, state.stripLayout).id;
      drawFrames(); drawStripCounts(); drawOverlay(); drawModes();
    };
    const goFrame = (step) => { const n = enabled.length; if (n < 2) return; selectFrame(enabled[(frameIdx() + step + n) % n]); slideIn(step); play("tick"); };
    const prevBtn = h("button", { type: "button", class: "fp-arrow", "aria-label": t("Bingkai sebelum"), onclick: () => goFrame(-1) }, icon("back"));
    const nextBtn = h("button", { type: "button", class: "fp-arrow", "aria-label": t("Bingkai seterusnya"), onclick: () => goFrame(1) }, icon("forward"));
    const framePicker = h("div", { class: "framepicker", hidden: enabled.length < 2 }, h("div", { class: "framepill" }, prevBtn, frameName, nextBtn), dots, h("p", { class: "fp-hint" }, t("Leret untuk tukar bingkai")));
    const swipe = (view) => {
      let x0 = null; let dx = 0;
      view.style.touchAction = "pan-y";
      view.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; x0 = e.clientX; dx = 0; try { view.setPointerCapture(e.pointerId); } catch { /* not every browser allows it */ } });
      view.addEventListener("pointermove", (e) => { if (x0 == null) return; dx = e.clientX - x0; overlay.style.transition = "none"; overlay.style.transform = `translateX(${dx}px)`; overlay.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / 260)); });
      const end = () => { if (x0 == null) return; const d = dx; x0 = null; overlay.style.transition = ""; if (Math.abs(d) > 50) goFrame(d < 0 ? 1 : -1); else { overlay.style.transform = ""; overlay.style.opacity = ""; } };
      view.addEventListener("pointerup", end); view.addEventListener("pointercancel", end);
    };
    // The modes: photo and strip here, boomerang and video on their own camera. A mode the package or event lacks is shown locked and says why.
    const MODES = [["photo", "Gambar", true, ""], ["strip", "Jalur", stripEnabled, "Jalur: tiada dalam majlis ini"], ["boomerang", "Boomerang", feature(event, "boomerang"), "Boomerang: Dalam pakej berbayar"], ["video", "Video", feature(event, "video"), "Video: tiada dalam majlis ini"]];
    const modeBar = h("div", { class: "modetabs", role: "group", "aria-label": t("Mod kamera") });
    const drawModes = () => {
      const now = isStrip() ? "strip" : "photo";
      modeBar.replaceChildren(...MODES.map(([id, label, ok, why]) => h("button", { type: "button", class: `mt${id === now ? " on" : ""}${ok ? "" : " locked"}`, "aria-pressed": String(id === now), "aria-disabled": ok ? null : "true",
        onclick: () => {
          if (!ok) { toast(t(why), "lock"); return; }
          if (id === "boomerang" || id === "video") { stop(); clipCamera(id); return; }
          if (id === now) return;
          selectFrame(id === "strip" ? enabled.find(isStripFrame) : enabled.find((f) => !isStripFrame(f)) || "polaroid");
        } }, t(label), ok ? null : icon("lock"))));
    };
    const left = h("span", { class: "cam-left", hidden: true });
    getStore().capacity?.(slug)?.then((cap) => { const v = capacityView(cap); if (v.label && !v.photosBlocked) { left.textContent = t(v.label, v.labelVars); left.hidden = false; } }).catch(() => {});
    const flash = h("i", { class: "cam-flash", "aria-hidden": "true" });

    const shoot = async () => {
      if (!stream || busy) return;
      busy = true;
      try {
        if (state.timer) {
          await runCountdown(state.timer, count, {
            loud: state.group,
            onTick: (s) => { if (!state.group && s > 0) play("tick"); if (state.group) { hint.hidden = false; hint.textContent = s === 0 ? "" : s <= 3 ? t("Senyum!") : t("Rapatkan semua dalam bingkai. Pemasa {n} saat untuk kumpulan.", { n: state.timer }); } }
          });
        }
        play("shutter"); flash.classList.remove("go"); void flash.offsetWidth; flash.classList.add("go");
        state.photos.push(grab());
        const need = state.type === "strip" ? state.stripCount : 1;
        if (state.photos.length >= need) { stop(); frameStep(); return; }
        toast(t("Gambar {i} / {n} diambil", { i: state.photos.length, n: need }));
        drawOverlay();
      } finally { busy = false; showGroupHint(); }
    };
    const flip = h("button", { class: "iconbtn dark big", "aria-label": t("Tukar kamera"), onclick: () => { state.facing = state.facing === "user" ? "environment" : "user"; start(); } }, icon("flip"));
    const gallery = h("button", { class: "gallerybtn", "aria-label": t("Muat naik"), onclick: () => pick() }, icon("images"));
    const shutter = h("button", { class: "shutter", "aria-label": t("Ambil gambar"), onclick: shoot }, h("i"));
    camShell({
      back: choose,
      chips: [timerChip, groupChip],
      view: (() => { const v = h("div", { class: "camview" }, video, board, overlay, flash, left, hint, count, info); viewRef = v; swipe(v); drawBoard(); return v; })(),
      middle: h("div", { class: "camdock" }, framePicker, stripCounts),
      controls: h("div", { class: "camctl" }, modeBar, h("div", { class: "shutterrow" }, gallery, shutter, flip))
    });
    drawChips(); drawFrames(); drawStripCounts(); drawOverlay(); drawModes(); showGroupHint();
    start();
  }

  /* ---------- 2b. upload ---------- */
  // The pictures chosen from the computer (the file picker, or dropped on the laptop page): resized, then on to the frame step.
  async function usePhotos(chosen) {
    const files = chosen.slice(0, stripEnabled ? maxStrip : 1); // several pictures make a strip, so only where a strip frame is offered
    if (!files.length) return;
    stop();
    state.photos = await Promise.all(files.map((f) => shrink(URL.createObjectURL(f)).then((r) => r.url)));
    state.type = state.photos.length > 1 ? "strip" : "photo";
    state.stripCount = state.photos.length; state.stripLayout = layoutFor(state.stripCount, state.stripLayout).id;
    if (state.photos.length > 1 && !isStrip()) state.frame = enabled.find(isStripFrame) || "strip-cream";
    if (state.photos.length === 1 && isStrip()) state.frame = enabled.find((f) => !isStripFrame(f)) || "polaroid";
    frameStep();
  }

  function pick() {
    const input = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
    input.addEventListener("change", () => usePhotos([...input.files]));
    document.body.append(input);
    input.click();
    setTimeout(() => input.remove(), 60000);
  }

  /* ---------- shared: consent, banners, sending ---------- */
  // Consent is a tick on the guest's first post of a visit and a line under "Hantar" after that; each send carries the time and the wording version.
  function consentPart(auto) {
    const tick = needsTick(sessionStorage, slug);
    const privacy = marketingOn ? [" ", h("a", { href: "/privasi", target: "_blank", rel: "noopener" }, t("Privasi"))] : [];
    if (tick) {
      const box = h("input", { type: "checkbox", id: "consent-box" });
      const node = h("label", { class: "hh-tick", for: "consent-box" }, h("span", { class: "tickwrap" }, box, h("i", { "aria-hidden": "true" }, icon("check"))),
        h("span", {}, auto ? t("Saya bersetuju kenangan ini dipaparkan dan ia tiada kandungan yang tidak sesuai.") : t("Saya bersetuju kenangan ini dipaparkan selepas diluluskan pengantin dan ia tiada kandungan yang tidak sesuai."), ...privacy,
          h("small", {}, t("Ditanya sekali sahaja untuk lawatan ini."))));
      return { top: node, line: null, box, ok: () => box.checked, record: () => consentRecord("tick"), commit: () => rememberTick(sessionStorage, slug), hint: t("Tandakan persetujuan untuk menghantar") };
    }
    const line = h("p", { class: "hh-consent" }, auto ? t("Dengan menekan Hantar, anda bersetuju kenangan ini dipaparkan dan ia tiada kandungan yang tidak sesuai.") : t("Dengan menekan Hantar, anda bersetuju kenangan ini dipaparkan selepas diluluskan pengantin dan ia tiada kandungan yang tidak sesuai."), ...privacy);
    return { top: null, line, box: null, ok: () => true, record: () => consentRecord("line"), commit() {}, hint: "" };
  }

  // The notice above the send button after a send that did not go through. The photo stays; sending again never makes a second copy.
  function problemBanner(failure) {
    if (!failure) return null;
    const k = failure.kind;
    const mini = (state.type === "photo" || state.type === "strip") && state.blob ? { photo: URL.createObjectURL(state.blob) } : { eyebrow: "" };
    const crack = envelope({ size: 0.19, state: "error", initials: initialsOf(event.couple.first, event.couple.second), liner: linerFor(event.theme?.decoration), letter: { ...mini, names: [event.couple.first, event.couple.second] } }).el;
    const box = (cls, lead, title, body) => h("div", { class: `hh-banner ${cls}`, role: "alert" }, lead, h("span", { class: "msg" }, h("strong", {}, title), h("span", {}, body)));
    if (k === "photoLimit") return { node: box("info", icon("images"), t("Had gambar untuk majlis ini telah dicapai"), t("Tetamu lain sempat menghantar dahulu. Gambar anda masih di sini, dan ucapan tiada had.")), primary: { label: t("Tulis ucapan"), ico: "pen", run: () => { state.type = "message"; state.sendError = null; compose(); } }, secondary: { label: t("Simpan ke galeri"), run: saveCopy } };
    if (k === "uploadsClosed" || k === "wallClosed") return { node: box("info", icon("lock"), t("Muat naik telah ditutup"), t("Pengantin menutup muat naik semasa anda menyediakan kenangan ini. Anda boleh menyimpannya ke telefon.")), primary: { label: t("Simpan ke galeri"), ico: "download", run: saveCopy }, secondary: { label: t("Lihat dinding kenangan"), run: () => go(`/${slug}/wall`) } };
    if (failure.final) return { node: box("info", icon("alert"), t("Belum dihantar"), t(failure.text)), primary: { label: t("Simpan ke galeri"), ico: "download", run: saveCopy } };
    return { node: box("err", h("span", { class: "crack" }, crack), t("Belum dihantar"), k === "network" ? t("Tiada sambungan internet. Ketik Hantar untuk cuba lagi; kenangan ini tidak akan dihantar dua kali.") : t(failure.text) + " " + t("Kenangan ini tidak akan dihantar dua kali.")) };
  }
  const saveCopy = async () => { if (state.type === "message") return shareOrSave(await messageCard({ event, name: state.name, message: state.message, tone: state.tone }), "ucapan.jpg", hashtagLine); if (state.blob) await shareOrSave(state.blob, state.type === "voice" ? "kenangan.m4a" : state.type === "video" || state.type === "boomerang" ? `kenangan.${clipExt(state.blob)}` : "kenangan.jpg", hashtagLine); };

  // Show sending immediately, then confirm the saved status. Failed sends keep the same client id for a safe retry.
  function begin(consent, back) {
    const type = state.type;
    const isPhoto = type === "photo" || type === "strip";
    const frame = isPhoto ? state.frame : type === "message" ? state.tone : "";
    state.sendError = null;
    const memory = { type, name: state.name, message: state.message, frame, prompt: state.prompt, captions: state.captions, clientId: state.clientId, consent };
    const entry = { clientId: state.clientId, slug, name: state.name, memory, blob: state.blob || null, setupTest: setupTestFlow };
    sent(deliver(entry), back, entry);
  }

  /* ---------- 3. decorate and send (photos and strips) ---------- */
  async function frameStep() {
    stop();
    state.clientId ||= crypto.randomUUID();
    const auto = autoApproved(state.type === "strip" ? "strip" : "photo");
    const consent = consentPart(auto);
    const captionPreview = h("p", { class: "memory-caption caption-preview", hidden: !state.message.trim() }, state.message);
    const previewImage = h("div", { class: "caption-photo" });
    const preview = h("figure", { class: "preview hh-preview captioned-preview" }, previewImage, captionPreview);
    let drawing = Promise.resolve(), pendingDraws = 0;
    const preparing = h("p", { class: "caption-preparing", role: "status" });
    let url = "";
    const draw = () => {
      pendingDraws++; check(); preparing.textContent = t("Menyediakan gambar…");
      return drawing = drawing.then(async () => {
      const from = state.onPhoto ? state.name.trim() : "";
      const looked = await Promise.all(state.photos.map((p) => decorate(p, { look: state.look, stickers: state.stickers, event })));
      state.blob = await renderFrame(state.frame, { photos: looked, event, from, layout: state.stripLayout });
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(state.blob);
      previewImage.replaceChildren(h("img", { src: url, alt: t("Pratonton bingkai") }));
    }).catch((err) => { console.error(err); state.blob = null; preparing.textContent = t("Gambar tidak dapat disediakan. Pilih bingkai sekali lagi atau gunakan gambar lain."); })
      .finally(() => { pendingDraws--; if (state.blob && !pendingDraws) preparing.textContent = ""; check(); });
    };
    const many = state.photos.length > 1;
    const stripOptions = FRAMES().filter(([k]) => isStrip(k));
    const options = many ? (stripOptions.length ? stripOptions : [["strip-cream", t("Strip krim")]]) : FRAMES().filter(([k]) => !isStrip(k) || k === "strip-cream");
    if (!options.some(([k]) => k === state.frame)) state.frame = options[0][0];

    // tabs: Bingkai | Rupa | Pelekat | Susun (strips only)
    const frameRow = h("div", { class: "framebar light" });
    const drawFrames = () => { frameRow.replaceChildren(...options.map(([k, label]) => frameThumb(k, label, state.frame === k, () => { state.frame = k; drawFrames(); draw(); }))); reveal(frameRow); };
    const layoutRow = h("div", {});
    const drawLayouts = () => { layoutRow.replaceChildren(layoutPicker(state.photos.length, state.stripLayout, (id) => { state.stripLayout = id; drawLayouts(); draw(); })); };
    const nameInput = h("input", { type: "text", class: "inline-name", maxlength: 40, placeholder: t("Nama anda"), value: state.name, hidden: !state.onPhoto, "aria-label": t("Nama anda") });
    nameInput.addEventListener("change", () => { state.name = nameInput.value; draw(); });
    const nameField = feature(event, "nameOnPhoto") ? h("label", { class: "hh-onphoto" },
      h("input", { type: "checkbox", checked: state.onPhoto, onchange: (e) => { state.onPhoto = e.target.checked; nameInput.hidden = !state.onPhoto; draw(); } }),
      h("span", {}, t("Letak nama saya pada gambar"))) : null;
    const lookRow = h("div", { class: "hh-chips" }, looks().map(([k, label]) =>
      h("button", { type: "button", class: state.look === k ? "on" : "", "aria-pressed": String(state.look === k), onclick: (e) => { state.look = k; [...e.currentTarget.parentNode.children].forEach((b) => { b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); }); e.currentTarget.classList.add("on"); e.currentTarget.setAttribute("aria-pressed", "true"); draw(); } }, label)));
    const stickerRow = h("div", { class: "hh-chips" }, stickerOptions(event).map(([k, text]) =>
      h("button", { type: "button", class: state.stickers.includes(k) ? "on" : "", "aria-pressed": String(state.stickers.includes(k)), onclick: (e) => {
        state.stickers = state.stickers.includes(k) ? state.stickers.filter((x) => x !== k) : [...state.stickers, k];
        e.currentTarget.classList.toggle("on"); e.currentTarget.setAttribute("aria-pressed", String(state.stickers.includes(k))); draw();
      } }, text)));
    const tabs = [["frame", t("Bingkai"), h("div", {}, frameRow, nameField, nameInput)],
      ...(feature(event, "filters") ? [["look", t("Rupa"), lookRow]] : []),
      // stickers are no longer offered to guests

      ...(many && layoutsFor(state.photos.length).length > 1 ? [["layout", t("Susun"), layoutRow]] : [])];
    let tab = "frame";
    const tabBar = h("div", { class: "hh-tabs", role: "tablist" });
    const panel = h("div", { class: "hh-panel", role: "tabpanel" });
    const drawTabs = () => {
      tabBar.replaceChildren(...tabs.map(([k, label]) => h("button", { type: "button", role: "tab", "aria-selected": String(tab === k), class: tab === k ? "on" : "", onclick: () => { tab = k; drawTabs(); } }, label)));
      panel.replaceChildren(tabs.find(([k]) => k === tab)[2]);
      if (tab === "frame") reveal(frameRow);
    };
    drawFrames(); if (many) drawLayouts(); drawTabs();

    // the guest: name (required) and a short caption (optional)
    const name = h("input", { type: "text", maxlength: 60, placeholder: t("Nama anda"), autocomplete: "name", value: state.name });
    const captionHelpId = `caption-help-${crypto.randomUUID()}`;
    const msg = h("textarea", { rows: 3, maxlength: 400, placeholder: t("Untuk pengantin…"), "aria-describedby": captionHelpId }, state.message);
    const captionCount = h("span", { class: "caption-count" }, `${state.message.length} / 400`);
    msg.addEventListener("input", () => {
      state.message = msg.value;
      captionPreview.textContent = msg.value;
      captionPreview.hidden = !msg.value.trim();
      captionCount.textContent = `${msg.value.length} / 400`;
    });
    const failure = problemBanner(state.sendError);
    state.sendError = null;
    const send = h("button", { class: "btn primary", disabled: true }, icon("send"), t("Hantar"));
    const hint = h("p", { class: "hh-hint", hidden: true });
    const check = () => {
      const ok = name.value.trim() && consent.ok();
      send.disabled = !ok || pendingDraws > 0 || !state.blob;
      hint.textContent = !name.value.trim() ? t("Taip nama anda untuk menghantar") : consent.hint;
      hint.hidden = Boolean(ok);
    };
    name.addEventListener("input", () => { state.name = name.value; check(); });
    msg.addEventListener("input", check);
    consent.box?.addEventListener("change", check);
    const doSend = () => {
      send.disabled = true;
      state.name = name.value.trim(); state.message = msg.value.trim(); state.captions = "";
      try { localStorage.setItem("kenang-name", state.name); } catch { /* private mode */ }
      consent.commit();
      begin(consent.record(), frameStep);
    };
    send.addEventListener("click", failure?.primary ? () => failure.primary.run() : doSend);
    if (failure?.primary) { send.replaceChildren(failure.primary.ico ? icon(failure.primary.ico) : "", failure.primary.label); send.disabled = false; }
    else name.addEventListener("keydown", (e) => e.key === "Enter" && !send.disabled && doSend());

    const remaining = h("span", { class: "hh-left" });
    getStore().capacity?.(slug)?.then((cap) => { const v = capacityView(cap); if (v.label && !v.photosBlocked) remaining.textContent = t(v.label, v.labelVars); }).catch(() => {});
    set(
      h("header", { class: "bar" }, h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: choose }, icon("back")), h("h1", {}, t("Hias & hantar")), remaining),
      preview, preparing,
      tabBar, panel,
      h("div", { class: "hh-fields photo-caption-fields" },
        h("label", { class: "field flat" }, t("Nama"), name),
        h("label", { class: "field flat" }, h("span", {}, t("Kapsyen gambar (pilihan)"), captionCount), msg,
          h("small", { id: captionHelpId }, t("Kapsyen ini dipaparkan bersama gambar anda di dinding kenangan.")))),
      state.prompt ? h("p", { class: "prompt-note" }, h("b", {}, t("Cabaran")), state.prompt) : null,
      failure?.node || null,
      h("div", { class: "hh-bottom" }, consent.top, send, hint, failure?.secondary ? h("button", { type: "button", class: "hh-link", onclick: failure.secondary.run }, failure.secondary.label) : null, failure?.primary ? null : consent.line)
    );
    check();
    await draw();
  }

  /* ---------- video message + boomerang ---------- */
  async function clipCamera(kind) {
    state.type = kind;
    const max = event.videoMaxSeconds || 15;
    const video = h("video", { class: "cam", autoplay: true, playsinline: true, muted: true });
    const count = h("div", { class: "countdown", hidden: true });
    const info = h("p", { class: "cam-info", hidden: supportsRecording() }, t("Pelayar ini tidak menyokong rakaman video. Cuba Chrome atau Safari terkini."));
    const clock = h("p", { class: "camclock" }, kind === "video" ? `0:00 / 0:${String(max).padStart(2, "0")}` : t("Tekan untuk rakam ±1.5 saat"));
    let rec = null;
    const shutter = h("button", { class: "shutter", "aria-label": kind === "video" ? t("Mula rakam") : t("Ambil boomerang") }, h("i"));
    const start = async () => {
      stop();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: state.facing, width: { ideal: 1280 } }, audio: kind === "video" });
        video.srcObject = stream;
        video.style.transform = state.facing === "user" ? "scaleX(-1)" : "none";
      } catch { info.textContent = t("Kamera tidak dapat dibuka. Sila benarkan akses kamera dan mikrofon."); info.hidden = false; }
    };
    const countdown = () => runCountdown(state.timer, count);
    shutter.addEventListener("click", async () => {
      if (!stream) return;
      if (kind === "video") {
        if (rec) { rec.stop(); return; }
        await countdown();
        const speech = listen();
        rec = startRecording(stream, { maxSeconds: max, onTick: (s) => (clock.textContent = `0:${String(Math.floor(s)).padStart(2, "0")} / 0:${String(max).padStart(2, "0")}`) });
        shutter.classList.add("recording");
        const { blob } = await rec.done;
        rec = null; stop();
        state.captions = speech.stop();
        state.blob = blob;
        clipPreview();
      } else {
        shutter.disabled = true;
        await countdown();
        clock.textContent = t("Merakam…");
        try {
          state.blob = await captureBoomerang(video, { mirror: state.facing === "user", onStage: (s) => (clock.textContent = s === "capture" ? t("Merakam…") : t("Menyediakan klip…")) });
          stop();
          clipPreview();
        } catch (err) { console.error(err); info.textContent = t("Boomerang tidak dapat disediakan pada pelayar ini."); info.hidden = false; shutter.disabled = false; clock.textContent = ""; }
      }
    });
    const timerChip = camChip("timer", state.timer ? `${state.timer}s` : "Off", state.timer > 0, () => {
      const order = [0, 3, 5];
      state.timer = order[(order.indexOf(state.timer) + 1) % order.length];
      timerChip.lastChild.textContent = state.timer ? `${state.timer}s` : "Off"; timerChip.classList.toggle("on", state.timer > 0);
    });
    camShell({
      back: () => { rec?.stop(); choose(); },
      chips: [timerChip],
      view: h("div", { class: "camview" }, video, count, info),
      middle: clock,
      controls: h("div", { class: "shutterrow" }, h("span", { class: "spacer" }), shutter,
        h("button", { class: "iconbtn dark big", "aria-label": t("Tukar kamera"), onclick: () => { state.facing = state.facing === "user" ? "environment" : "user"; start(); } }, icon("flip")))
    });
    start();
  }

  function clipPreview() {
    const url = URL.createObjectURL(state.blob);
    const player = state.type === "boomerang"
      ? h("video", { class: "clip", src: url, autoplay: true, loop: true, muted: true, playsinline: true })
      : h("video", { class: "clip", src: url, controls: true, playsinline: true });
    set(
      header(state.type === "video" ? t("Pratonton video") : t("Pratonton boomerang"), () => clipCamera(state.type), step(1, 2)),
      h("div", { class: "preview dark" }, player),
      h("p", { class: "muted center" }, `${(state.blob.size / 1048576).toFixed(1)} MB`),
      bottom(h("button", { class: "btn primary", onclick: compose }, t("Seterusnya")), h("button", { class: "btn light", onclick: () => clipCamera(state.type) }, t("Rakam semula")))
    );
    player.play?.().catch(() => {});
  }

  /* ---------- voice ---------- */
  function voice() {
    state.type = "voice";
    const max = event.voiceMaxSeconds;
    const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
    const BARS = 28;
    const levels = Array(BARS).fill(0);
    const wave = h("div", { class: "wave", "aria-hidden": "true" }, levels.map(() => h("i")));
    const draw = () => [...wave.children].forEach((b, i) => { b.style.height = `${6 + levels[i] * 60}px`; b.classList.toggle("on", levels[i] > 0); });
    const clock = h("div", { class: "bigclock" }, h("span", {}, "0:00"), h("small", {}, ` / ${fmt(max)}`));
    const player = h("audio", { controls: true, hidden: true });
    const label = h("span", { class: "reclabel" }, t("Ketik untuk merakam"));
    const rec = h("button", { class: "recbtn", "aria-label": t("Mula rakam") }, h("i"));
    const next = h("button", { class: "btn primary", hidden: true, onclick: compose }, t("Seterusnya"));
    let started = 0;
    let tick;
    rec.addEventListener("click", async () => {
      if (recorder?.state === "recording") { recorder.stop(); return; }
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { toast(t("Mikrofon tidak dapat dibuka. Sila benarkan akses.")); return; }
      let analyser = null;
      try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        analyser = audioCtx.createAnalyser(); analyser.fftSize = 256;
        audioCtx.createMediaStreamSource(stream).connect(analyser);
      } catch { analyser = null; }
      const data = analyser ? new Uint8Array(analyser.fftSize) : null;
      const chunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.onstop = () => {
        clearInterval(tick); stop();
        state.blob = new Blob(chunks, { type: recorder.mimeType || "audio/mp4" });
        player.src = URL.createObjectURL(state.blob); player.hidden = false;
        rec.classList.remove("on"); label.textContent = t("Rakam semula"); next.hidden = false;
      };
      recorder.start();
      started = Date.now();
      rec.classList.add("on"); label.textContent = t("Ketik untuk berhenti"); next.hidden = true; player.hidden = true;
      tick = setInterval(() => {
        const s = Math.round((Date.now() - started) / 1000);
        clock.firstChild.textContent = fmt(s);
        let peak = 0.15 + Math.random() * 0.1;
        if (data) { analyser.getByteTimeDomainData(data); let sum = 0; for (const v of data) sum += Math.abs(v - 128); peak = Math.min(1, (sum / data.length) / 40); }
        levels.shift(); levels.push(peak); draw();
        if (s >= max) recorder.stop();
      }, 120);
    });
    set(
      header(t("Nota suara"), choose),
      h("div", { class: "voicebox" },
        h("p", { class: "lead" }, t("Ucapkan doa atau pesanan anda. Maksimum satu minit.")),
        wave, clock, rec, label, player),
      bottom(next)
    );
    draw();
  }

  /* ---------- 4. send (wish card, voice note, video, boomerang) ---------- */
  function compose() {
    // One id for this memory. If the answer to a send is lost and the guest presses Hantar again, the same id goes with it and the server
    // hands back the memory it already stored. A new memory (Hantar satu lagi) gets a new id.
    state.clientId ||= crypto.randomUUID();
    const isCard = state.type === "message";
    const isVideo = state.type === "video";
    const isClip = isVideo || state.type === "boomerang";
    const auto = autoApproved(state.type);
    const consent = consentPart(auto);
    const name = h("input", { type: "text", maxlength: 60, placeholder: t("Nama anda"), autocomplete: "name", value: state.name });
    const maxMsg = 400;
    const counter = h("span", {}, `${state.message.length} / ${maxMsg}`);
    const msg = h("textarea", { maxlength: maxMsg, rows: isCard ? 4 : 3, placeholder: isCard ? (state.prompt || t("Tulis ucapan anda…")) : t("Tulis sesuatu untuk {names}", { names }) }, state.message);
    const captions = h("textarea", { maxlength: 600, rows: 3, placeholder: t("Taip sari kata supaya saudara yang kurang mendengar dapat mengikuti.") }, state.captions || "");
    const failure = problemBanner(state.sendError);
    state.sendError = null;
    const send = h("button", { class: "btn primary", disabled: true }, icon("send"), isCard ? t("Hantar ucapan") : t("Hantar"));
    const hint = h("p", { class: "hh-hint", hidden: true });
    const check = () => {
      const ok = name.value.trim() && (!isCard || msg.value.trim()) && consent.ok();
      send.disabled = !ok;
      hint.textContent = !name.value.trim() ? t("Taip nama anda untuk menghantar") : isCard && !msg.value.trim() ? t("Tulis ucapan anda untuk menghantar") : consent.hint;
      hint.hidden = Boolean(ok);
    };

    // a written wish is shown on its card: the guest picks the paper and sees it as it will look on the wall
    const card = h("div", { class: "wishprev" }, h("div", { class: "wishin" }, h("span", { class: "orn", "aria-hidden": "true" }, "“"), h("p", {}), h("i", { class: "wr" }), h("b", {})));
    const drawCard = () => {
      card.className = `wishprev tone-${state.tone}`;
      card.querySelector("p").textContent = msg.value.trim() || t("Ucapan anda akan kelihatan di sini");
      card.querySelector("b").textContent = name.value.trim() || t("Tetamu");
    };
    const tones = h("div", { class: "tones" }, cardToneOptions().map(([k, label]) =>
      h("button", { class: `tone tone-${k}${state.tone === k ? " on" : ""}`, "aria-label": label, "aria-pressed": String(state.tone === k), onclick: (e) => { state.tone = k; [...tones.children].forEach((b) => b.classList.remove("on")); e.currentTarget.classList.add("on"); drawCard(); } }, h("i"), h("span", {}, label))));

    [name, msg].forEach((el) => el.addEventListener("input", check));
    [name, msg].forEach((el) => el.addEventListener("input", drawCard));
    consent.box?.addEventListener("change", check);
    msg.addEventListener("input", () => (counter.textContent = `${msg.value.length} / ${maxMsg}`));
    const doSend = () => {
      send.disabled = true;
      state.name = name.value.trim(); state.message = msg.value.trim(); state.captions = isVideo ? captions.value.trim() : "";
      try { localStorage.setItem("kenang-name", state.name); } catch { /* private mode */ }
      consent.commit();
      begin(consent.record(), compose);
    };
    send.addEventListener("click", failure?.primary ? () => failure.primary.run() : doSend);
    if (failure?.primary) { send.replaceChildren(failure.primary.ico ? icon(failure.primary.ico) : "", failure.primary.label); send.disabled = false; }
    const back = isCard ? choose : state.type === "voice" ? voice : clipPreview;
    // thumbnail of the clip, tilted like a print on a table
    const thumbUrl = state.blob && isClip ? URL.createObjectURL(state.blob) : "";
    const thumb = isClip && thumbUrl ? h("div", { class: "printrow center" }, h("video", { class: "clipthumb", src: thumbUrl, muted: true, loop: true, autoplay: true, playsinline: true })) : null;
    set(
      header(isCard ? t("Tulis ucapan") : t("Hantar kenangan"), back, isCard ? null : step(2, 2)),
      isCard ? [card, tones] : thumb,
      state.prompt ? h("p", { class: "prompt-note" }, h("b", {}, t("Cabaran")), state.prompt) : null,
      h("label", { class: "field" }, t("Nama"), name),
      h("label", { class: "field" }, h("span", { class: "row" }, isCard ? h("span", {}, t("Ucapan")) : h("span", {}, t("Pesanan ringkas"), " ", h("em", {}, t("(pilihan)"))), counter), msg),
      isVideo ? h("label", { class: "field" }, t("Sari kata (boleh diedit)"), captions) : null,
      failure?.node ? h("div", { class: "hh-wrap" }, failure.node) : null,
      h("div", { class: "hh-bottom" }, consent.top, send, hint, failure?.secondary ? h("button", { type: "button", class: "hh-link", onclick: failure.secondary.run }, failure.secondary.label) : null, failure?.primary ? null : consent.line)
    );
    drawCard();
    check();
  }

  /* ---------- 5. thank you ---------- */
  // Shown at the tap. The envelope seals and the print develops in 1.3 s while the request runs; the status line says when it is done.
  function sent(promise, back, entry) {
    stop();
    const submitted = { ...state, ...entry?.memory, clientId: entry?.clientId || state.clientId };
    const type = submitted.type;
    const isPhoto = type === "photo" || type === "strip";
    const isClip = type === "video" || type === "boomerang";
    const isCard = type === "message";
    const mine = isPhoto || isClip ? (entry?.blob || state.blob) : null;
    const card = isCard ? { event, name: state.name, message: state.message, tone: state.tone } : null;
    const clipStory = mine && isClip ? { clip: mine, type, captions: state.captions } : null;
    const thanks = getStore().getSettings?.(slug).thanks;
    const from = submitted.name;
    const share = feature(event, "share");
    const heroUrl = mine ? URL.createObjectURL(mine) : "";
    const reduced = reducedMotion();
    const status = h("p", { class: "ty-status", role: "status", "data-upload-id": submitted.clientId }, h("span", { class: "dots", "aria-hidden": "true" }), t("Menyediakan kiriman…"));
    const heading = h("h1", {}, t("Kenangan anda"));
    const visibility = h("p", { class: "ty-visibility", role: "status" }, t("Sedang dihantar. Belum disahkan diterima."));
    const extra = h("div", { class: "ty-extra" });
    const hero = isCard ? h("div", { class: `wishprev tilt tone-${state.tone}` }, h("div", { class: "wishin" }, h("span", { class: "orn", "aria-hidden": "true" }, "“"), h("p", {}, state.message), h("i", { class: "wr" }), h("b", {}, from || t("Tetamu"))))
      : isClip ? h("div", { class: "print dark tilt" }, h("video", { src: heroUrl, muted: true, loop: true, autoplay: true, playsinline: true }))
      : type === "voice" ? h("div", { class: "print dark tilt voicecard" }, icon("mic"))
      : heroUrl ? h("div", { class: `ty-print${reduced ? "" : " pre"}` }, h("img", { src: heroUrl, alt: "" }), h("i", { class: "dev", "aria-hidden": "true" }), h("i", { class: "warm", "aria-hidden": "true" }), h("span", { class: "cap" }, from ? `${from} · ${event.dateLabel || ""}` : event.dateLabel || "")) : null;
    const saveRaw = async () => {
      if (card) return shareOrSave(await messageCard(card), "ucapan.jpg", hashtagLine);
      const file = entry?.blob || mine;
      if (file) return shareOrSave(file, type === "voice" ? `kenangan.${clipExt(file)}` : isClip ? `kenangan.${clipExt(file)}` : "kenangan.jpg", hashtagLine);
    };
    const copy = h("button", { type: "button", onclick: async () => {
      try { await navigator.clipboard.writeText(event.hashtag); } catch { /* the chip text can still be selected by hand */ }
      copy.lastChild.textContent = t("Disalin"); setTimeout(() => (copy.lastChild.textContent = t("Salin")), 2000);
    } }, icon("copy"), h("span", {}, t("Salin")));
    const left = h("span", { class: "ty-left" });
    const another = h("button", { class: "btn primary", onclick: () => { state.clientId = null; choose(); } }, icon("camera"), t("Hantar satu lagi"));
    another.disabled = true;
    set(
      h("div", { class: "ty" },
        h("img", { class: "ty-seal", src: "/brand/seal.webp", alt: "", width: 56, height: 56 }),
        heading,
        status, visibility,
        hero,
        isPhoto && submitted.message ? h("p", { class: "memory-caption" }, submitted.message) : null,
        extra,
        event.hashtag ? h("span", { class: "gl-chip" }, event.hashtag, copy) : null,
        h("div", { class: "ty-actions" },
          another,
          h("a", { class: "ty-wall", href: `/${slug}/wall`, onclick: (e) => { e.preventDefault(); go(`/${slug}/wall`); } }, h("span", {}, t("Lihat kenangan tetamu")), left),
          share && (card || mine) ? h("div", { class: "ty-more" },
            h("button", { class: "hh-link", onclick: async (e) => {
              const btn = e.currentTarget; btn.disabled = true;
              try {
                if (clipStory) {
                  if (!canStoryVideo()) await shareOrSave(clipStory.clip, `kenangan.${clipExt(clipStory.clip)}`, hashtagLine);
                  else {
                    const out = await storyVideo({ event, clip: clipStory.clip, type: clipStory.type, from, captions: clipStory.captions, onProgress: ({ at, total }) => (btn.textContent = t("Menyediakan video Story… {at}/{total} saat", { at: Math.floor(at), total: Math.ceil(total) })) });
                    await shareOrSave(out.blob, `story.${out.ext}`, hashtagLine);
                  }
                } else await shareOrSave(await storyCard({ event, image: card ? await messageCard(card) : mine, from }), "story.jpg", hashtagLine);
              } catch (err) { console.error(err); toast(t("Kad Story tidak dapat disediakan.")); }
              btn.disabled = false; btn.textContent = t("Kongsi ke Story");
            } }, t("Kongsi ke Story")),
            h("button", { class: "hh-link", onclick: saveRaw }, t("Simpan"))) : null)));
    // A sent stamp is shown only after the store confirms receipt.
    const ceremony = () => {
      if (reduced || !root.contains(status)) return;
      const ps = postmarkSend({ image: isPhoto ? heroUrl : "", names, note: postNote({ type, message: submitted.message, t }), from, forLabel: t("Untuk"), fromLabel: t("Daripada"), sentLabel: t("DIHANTAR"), slotLabel: t("Peti kenangan") });
      root.append(ps.el);
      ps.run().then(() => { const pr = root.querySelector(".ty-print"); if (pr) { pr.classList.remove("pre"); pr.classList.add("developing"); } });
    };
    const finish = async (receipt) => {
      const id = receipt?.id;
      if (setupTestFlow || entry?.setupTest) recordSetupTest(browserSetupStorage(), slug, receipt, { type, message: submitted.message });
      const mineEntry = id ? { id, type, name: submitted.name, message: submitted.message, status: receipt.status, private: receipt.private, frame: type === "message" ? submitted.tone : submitted.frame, thumb: "" } : null;
      const thumbP = mineEntry && isPhoto && mine ? thumbOf(mine).catch(() => "") : Promise.resolve("");
      const published = receipt?.status === "approved" && !receipt?.private && !receipt?.eventClosed;
      heading.textContent = t(receipt?.local ? "Disimpan pada telefon ini" : published ? "Sudah di dinding kenangan" : receipt?.private ? "Dihantar kepada pengantin" : receipt?.eventClosed ? "Kiriman telah diterima" : receipt?.status === "rejected" ? "Kenangan tidak dipaparkan" : "Menunggu kelulusan pengantin");
      status.replaceChildren(icon(published ? "check" : "timer"), t(receiptLabel(receipt)));
      visibility.textContent = t(receipt?.local ? "Demo ini hanya disimpan pada telefon ini. Tetamu di telefon lain tidak dapat melihatnya." : published ? "Semua tetamu boleh melihat kenangan ini di dinding majlis." : receipt?.private ? "Kenangan peribadi ini hanya boleh dilihat oleh pengantin." : receipt?.eventClosed ? "Kiriman telah diterima, tetapi tempoh akses dinding majlis telah tamat. Hubungi pengantin untuk bantuan." : receipt?.status === "rejected" ? "Kenangan ini tidak boleh dilihat oleh tetamu lain." : "Tetamu lain belum boleh melihatnya. Ia akan muncul selepas diluluskan pengantin.");
      another.disabled = false;
      ceremony();
      status.classList.add("done");
      const doneNow = submitted.prompt ? markDone(slug, submitted.prompt) : null;
      const progress = doneNow && event.prompts?.length ? { done: doneNow.filter((p) => event.prompts.includes(p)).length, n: event.prompts.length } : null;
      if (progress) extra.append(h("p", { class: `badge${progress.done === progress.n ? " seal" : ""}` }, h("b", {}, `${progress.done} / ${progress.n}`), progress.done === progress.n ? t("Juara Cabaran · lencana anda sudah dimeterai") : t("Cabaran selesai")));
      const quizN = quizFor(event, getStore().getSettings?.(slug)).length;
      if (quizN) extra.append(quizCard({ event, count: quizN, go: () => go(`/${slug}/quiz`) }));
      if (thanks) extra.append(h("p", { class: "thanks" }, `“${thanks}”`, h("span", {}, ` · ${names}`)));
      if (state.clientId === submitted.clientId) { state.message = ""; state.prompt = ""; state.stickers = []; state.captions = ""; state.clientId = null; }
      getStore().capacity?.(slug)?.then((cap) => { const v = capacityView(cap); if (v.label && !v.photosBlocked) left.textContent = t(v.label, v.labelVars); }).catch(() => {});
      if (mineEntry) { mineEntry.thumb = await thumbP; rememberMine(localStorage, slug, mineEntry); }
    };
    promise.then((outcome) => {
      if (!root.isConnected) return;
      if (outcome.state === "received") { finish(outcome.receipt); return; }
      const failure = outcome.error ? uploadError(outcome.error) : null;
      const saved = outcome.persisted;
      heading.textContent = t(outcome.state === "expired" ? "Tempoh cubaan semula tamat" : saved ? "Menunggu pada peranti ini" : "Kiriman belum disahkan");
      status.replaceChildren(icon("alert"), t(outcome.state === "blocked" ? (recoverySupported ? "Gagal dihantar · perlu tindakan anda" : "Perlu tindakan anda") : "Belum disahkan diterima"));
      visibility.textContent = t(slug === "demo" ? "Kiriman demo hanya disimpan dalam pelayar pada peranti ini. Tiada kiriman dihantar ke pelayan atau peranti lain." : "Kiriman yang belum disahkan mungkin sudah diterima pelayan. Cubaan semula menggunakan ID yang sama; membuka dinding sahaja tidak menjalankan cubaan semula.");
      another.disabled = false;
      if (failure) extra.append(h("p", { role: "alert" }, t(failure.text)));
      if (!saved) extra.append(h("p", { role: "alert" }, t("Salinan tidak dapat disimpan dalam pelayar. Kekalkan halaman ini terbuka untuk mencuba lagi atau muat turun salinan sebelum keluar.")));
      if (!recoverySupported) extra.append(h("p", {}, t("Majlis lama ini tidak menyokong pemulihan resit yang selamat. Cubaan semula automatik dihentikan; semak dengan pengantin sebelum menghantar kiriman baharu.")));
      if (saved) extra.append(recoveryPanel({ slug, retry: (item) => {
        const attempt = deliver(item, true); sent(attempt, back, item); return attempt;
      }, supported: recoverySupported }));
      if (!saved && recoverySupported && !failure?.final && outcome.state !== "expired") extra.append(h("button", { type: "button", class: "btn light", onclick: () => sent(deliver(outcome.entry), back, outcome.entry) }, t("Cuba hantar semula")));
      if (failure && ["tooLarge", "unsupported", "incomplete"].includes(failure.kind)) extra.append(h("button", { type: "button", class: "btn light", onclick: () => { state.clientId = null; back(); } }, t("Ubah dan sediakan kiriman baharu")));
      extra.append(h("button", { type: "button", class: "btn light", onclick: saveRaw }, t("Muat turun salinan fail")));
    }).catch((err) => { console.error(err); status.textContent = t("Kiriman belum disahkan"); visibility.textContent = t("Salinan tidak dapat disimpan dalam pelayar. Kekalkan halaman ini terbuka untuk mencuba lagi atau muat turun salinan sebelum keluar."); another.disabled = false; });
  }

  // "Sertai cabaran" on the wall comes here with ?prompt=<number>: open the camera with that challenge attached.
  const promptAt = Number(new URLSearchParams(location.search).get("prompt"));
  if (isEventExpired(event)) choose();
  else if (new URLSearchParams(location.search).has("prompt") && Number.isInteger(promptAt) && feature(event, "prompts") && event.prompts?.[promptAt] && event.uploadsOpen !== false) {
    state.prompt = event.prompts[promptAt];
    state.frame = enabled.find((f) => !isStripFrame(f)) || "polaroid";
    camera();
  } else {
    // the laptop page starts a memory with a dropped picture, a written wish or the microphone, and hands it over here
    const hand = takeHandoff(slug);
    if (hand?.files?.length) { state.frame = enabled.find((f) => !isStripFrame(f)) || "polaroid"; usePhotos(hand.files); }
    else if (hand?.message) { stop(); state.type = "message"; state.message = hand.message; compose(); }
    else if (hand?.mode === "voice") { stop(); voice(); }
    else choose();
  }
  return root;
}
