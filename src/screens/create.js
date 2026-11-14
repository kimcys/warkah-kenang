import { guestHeader } from '../lib/guest-shell.js';
import { guestReturn } from '../lib/guest-navigation.js';
import { memoryReview } from "../lib/memory-review.js";
import { claimCeremony, receiptCopy, privateCapability, newSubmissionCopy, validReceipt, immutableEntry } from "../lib/submission-contract.js";
import { stripEditor } from "../lib/strip-editor.js";
import { stripModel } from "../lib/strip-draft.js";
import { captureWorkspace } from "../lib/capture-workspace.js";
import { captureSession, keepDraft, restoreDraft, receiveDraft, CAPTURE_MODES } from "../lib/capture-session.js";
import { snapshotPresentation, clipFrames } from "../lib/memory-presentation.js";
import { memoryCard } from "../lib/memory-card.js";
import { browserSetupStorage, recordSetupTest, setupLinks } from "../lib/setup-progress.js";
import { demoNotice } from "../lib/demo-notice.js";
import { confirmDialog } from "../lib/confirm.js";
import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { renderFrame, shrink, decorate, looks, stickerOptions, messageCard, storyCard, cardToneOptions } from "../lib/frames.js";
import { feature } from "../lib/events.js";
import { shareOrSave } from "../lib/share.js";
import { clipExt } from "../lib/media.js";
import { t, langSwitch } from "../lib/i18n.js";
import { doneHere, markDone } from "../lib/challenges.js";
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
import { demoContextKey, demoVariantOf, matchesDemoVariant } from "../lib/demo-context.js";

// A small picture of what was sent, kept on this phone so the wall can show the guest their own memory while it waits for approval.
async function thumbOf(blob) {
  try {
    const bmp = await createImageBitmap(blob);
    const c = Object.assign(document.createElement("canvas"), { width: 360, height: Math.round((bmp.height * 360) / bmp.width) });
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.7);
  } catch { return ""; }
}

// Create flow:  1 choose  2 shoot or pick  3 frame  4 send  5 thank you
export function create({ event, slug, go, mount, rerender, beforeLeave }) {
  const root = h("main", { class: "page flow" });
  const contextKey = demoContextKey(slug, event.demoVariant);
  const acceptsEntry = entry => slug !== "demo" || matchesDemoVariant(entry, event.demoVariant);
  const setupTestFlow = new URLSearchParams(location.search).has("setup-test");
  const setupReturn = () => h("a", { href: setupLinks(slug).checklist, onclick: (e) => { e.preventDefault(); go(setupLinks(slug).checklist); } }, t("Kembali ke persediaan"));
  const rememberedName = (() => { try { return localStorage.getItem("kenang-name") || ""; } catch { return ""; } })();
  // The frames this event offers (the couple chooses them in the dashboard); the first single-photo one is where a guest starts.
  const enabled = framesFor(event);
  const stripEnabled = enabled.some(isStripFrame);
  let disposePreview = () => {};
  const session = captureSession(contextKey, { photos: [], frame: enabled.find((f) => !isStripFrame(f)) || "polaroid", name: rememberedName, message: "", consent: false, facing: "user", timer: 0, group: false, tone: "cream", look: "none", stickers: [], onPhoto: false, prompt: "", stripCount: 2, stripLayout: "", captions: "" });
  const state = session.state;
  session.ceremonies ||= new Set(); session.aux ||= {};
  const keepAux = () => { if (["message","voice"].includes(state.type) && !state.captureReceived) session.aux[state.type] = {name:state.name,message:state.message,captions:state.captions,tone:state.tone,private:state.private,blob:state.blob,clientId:state.clientId}; };
  function enterAux(type,patch={}) { keepAux();Object.assign(state,{name:state.name||rememberedName,message:"",captions:"",tone:"cream",private:false,blob:null,clientId:null,presentationId:null,captureReceived:false},session.aux[type]||{},patch,{type}); }

  let workspace = null, alive = true, epoch = 0;
  const pickerCleanups = new Set();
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
    if (!acceptsEntry(entry)) throw Object.assign(new Error("demo_variant_mismatch"), { code: "invalid_input", status: 400 });
    if (!["message", "photo", "strip", "voice", "video", "boomerang"].includes(entry.memory?.type) || (entry.memory.type !== "message" && !entry.blob)) {
      throw Object.assign(new Error("file_required"), { code: "file_required", status: 400 });
    }
    if(entry.memory.private && !privateCapability(getStore(),slug,entry.memory.type))throw Object.assign(new Error("Private submissions unavailable"),{code:"invalid_input",status:400});
    const line = root.querySelector(`[data-upload-id="${entry.clientId}"]`);
    if (line) line.replaceChildren(h("span", { class: "dots", "aria-hidden": "true" }), t("Menghantar…"));
    const memory = { ...entry.memory, clientId: entry.clientId, ...(slug === "demo" ? { demoVariant: demoVariantOf(entry) } : {}) };
    const receipt = await getStore().addMemory(slug, memory, entry.blob, { receipt: true });
    if (!validReceipt(receipt)) throw Object.assign(new Error("invalid_receipt"), { code: "invalid_receipt" });
    if (entry.setupTest) recordSetupTest(browserSetupStorage(), slug, receipt, entry.memory);
    // Local thumbnails/metadata must never turn an accepted upload into a reported transport failure.
    try { rememberMine(localStorage, slug, { id: receipt.id, ...memory, status: receipt.status, private: receipt.private, thumb: ["photo", "strip"].includes(entry.memory.type) && entry.blob ? await thumbOf(entry.blob).catch(() => "") : "" }); } catch { /* storage unavailable */ }
    return receipt;
  };
  const deliver = (entry, existingOnly = false) => outbox().deliver(entry, sendEntry, { retryable, existingOnly });
  let flushing = false;
  const flushOutbox = async () => {
    if (flushing || !recoverySupported || (navigator.onLine === false && slug !== "demo")) return;
    flushing = true;
    try {
      const res = await outbox().flush(slug, sendEntry, { isFinal: (err) => !retryable(err), accept: acceptsEntry });
      const mineSent = res.sent.find((entry) => entry.clientId === state.clientId);
      if (mineSent && root.isConnected && root.querySelector('.ty')) sent(Promise.resolve({ state: "received", receipt: mineSent.receipt }), choose, mineSent);
    } finally { flushing = false; }
  };
  const onOnline = () => { flushOutbox(); };
  window.addEventListener("online", onOnline);
  const retryTimer = setInterval(flushOutbox, 20000);
  mount(() => { for (const clean of pickerCleanups) clean(); keepDraft(session, state);keepAux(); alive = false; epoch++; workspace?.dispose(); disposePreview(); stop(); recorder?.state === "recording" && recorder.stop(); window.removeEventListener("online", onOnline); clearInterval(retryTimer); root.querySelectorAll(".upload-recovery").forEach((el) => el.dispose?.()); });

  const set = (...nodes) => { epoch++; workspace?.dispose(); workspace = null; disposePreview(); disposePreview = () => {}; root.querySelectorAll(".upload-recovery").forEach((el) => el.dispose?.()); root.className = "page flow"; root.replaceChildren(...[demoNotice(slug), setupTestFlow ? h("aside", { class: "setup-test-notice" }, h("strong", {}, t("Kiriman ujian majlis")), h("p", {}, slug === "demo" ? t("Kiriman ujian demo hanya disimpan dalam pelayar ini. Tetamu pada peranti lain tidak dapat melihatnya.") : autoApproved("photo") ? t("Gambar ujian awam akan terus dipaparkan kepada tetamu yang mempunyai akses ke dinding.") : t("Gambar ujian menunggu kelulusan dan belum boleh dilihat oleh tetamu lain.")), h("p", {}, t("Gunakan gambar dengan kapsyen. Had pakej dan kelulusan biasa masih terpakai; tiada kiriman dipadam secara automatik.")), setupReturn()) : null, ...nodes.flat()].filter(Boolean)); window.scrollTo(0, 0); };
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
      set(guestHeader({event,slug,go,onLanguage:rerender,title:"Kiriman pada peranti ini",back:()=>go(guestReturn(slug,"create"))}),
        h("p", { class: "muted pad20" }, t("Tempoh dinding telah tamat. Anda masih boleh menyemak resit atau memuat turun salinan pada peranti ini; kiriman baharu tidak dibuka.")),
        recoveryPanel({ slug, retry: (entry) => deliver(entry, true), supported: recoverySupported }));
      flushOutbox(); return;
    }
    keepDraft(session, state);keepAux(); session.view = "choose"; stop(); state.sendError = null;
    const done = doneHere(slug);
    const prompts = feature(event, "prompts") && event.prompts?.length ? event.prompts : [];
    const doneCount = prompts.filter((p) => done.includes(p)).length;
    const single = () => enabled.find((f) => !isStripFrame(f)) || "polaroid";
    const stripFrame = enabled.find(isStripFrame);
    const startCamera = () => camera("photo");
    const startUpload = () => { stop(); state.frame = single(); pick(); };
    const startStrip = () => camera("strip");
    const startWish = () => { stop(); enterAux("message"); compose(); };

    const allowance = h("p", { class: "ch-allow", role: "status", hidden: true });
    const queued = h("div", { class: "ch-queue" });
    // The live preview: the framed front camera right here, and "Ambil swafoto" takes the photo from it. If the camera cannot be opened
    // (no permission, no camera) the preview disappears and the button opens the normal camera screen, so nothing depends on it.
    const live = null;
    let lastView = capacityView(null);
    const panel = recoveryPanel({ slug, retry: (entry) => deliver(entry, true), supported: recoverySupported, onCopy:editNewCopy, event, showEmpty: new URLSearchParams(location.search).has("recovery") });
    queued.append(panel);
    const main = h("div", { class: "ch-main" });
    const listLabel = h("p", { class: "ch-label" });
    const rowsEl = h("div", { class: "ch-rows" });
    const row = (ico, label, sub, go, off) => h("button", { type: "button", class: `ch-row${off ? " off" : ""}`, "aria-label":label,"aria-description":sub||null, "aria-disabled": off ? "true" : null, onclick: off ? null : () => { play("tick"); go(); } },
      h("span", { class: "ch-ic" }, icon(ico)), h("span", { class: "lbl" }, label), h("span", { class: "sub" }, sub), off ? h("span", { class: "ch-lock" }, icon("lock")) : null);
    const lock = (label, where) => row("lock", label, where, null, true);
    let studio = null;
    const paint = (v) => {
      lastView = v;
      const blocked = v.photosBlocked;
      if (live) live.el.hidden = blocked; // the preview only shows while a photo can still be taken // the limit, or uploads closed
      allowance.hidden = !(v.label && !blocked);
      if (studio) studio.hidden = Boolean(blocked || v.closed || v.allBlocked);
      allowance.replaceChildren(icon("images"), t(v.label || "", v.labelVars));
      if (v.closed || v.allBlocked) {
        main.replaceChildren(h("div", { class: "ch-card" }, icon("lock"), h("span", {}, h("strong", {}, t(v.allBlocked ? "Had kiriman percuma dicapai" : "Muat naik ditutup")), h("span", {}, t(v.note)))),
          h("button", { class: "btn primary", onclick: () => go(`/${slug}/wall`) }, icon("images"), t("Lihat dinding kenangan")));
      } else if (blocked) {
        main.replaceChildren(h("div", { class: "ch-card", role: "status" }, icon("images"), h("span", {}, h("strong", {}, t("Had gambar untuk majlis ini telah dicapai")), h("span", {}, t("Ucapan dan nota suara tiada had. Anda masih boleh menghantarnya.")))),
          h("button", { class: "btn primary", onclick: startWish }, icon("pen"), t("Tulis ucapan")));
      } else {
        main.replaceChildren(
          h("div", {class:"wk-create-modes"},
            row("camera",t("Ambil swafoto"),t("Foto"),startCamera,false),
            row("strip",t("Jalur gambar"),!stripFrame?t("Bingkai jalur tidak diaktifkan untuk majlis ini."):maxStrip>2?t("1 hingga 6 gambar"):t("2 gambar"),startStrip,!stripFrame),
            row("loop",t("Boomerang"),t("Klip pendek ulang-alik"),()=>clipCamera("boomerang"),!feature(event,"boomerang")),
            row("video",t("Video ringkas"),t("Hingga {n} saat",{n:event.videoMaxSeconds||15}),()=>clipCamera("video"),!feature(event,"video"))),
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
        : [photoRow("images", t("Muat naik gambar"), t("Dari galeri"), startUpload), wishRow, voiceRow]).filter(Boolean).map((el, i) => { el.style.setProperty("--i", String(i)); return el; }));
      rowsEl.classList.add("in");
    };

    const demo = false; // Cipta kenangan follows the live event page, for the demo too (the two-column studio was dropped).
    const list = h("div", { class: "chlist" });
    const drawList = () => list.replaceChildren(...prompts.map((p) => {
      const isDone = done.includes(p);
      const sel = state.prompt === p;
      if (demo) return h("button", { type: "button", class: `v3-check cv-check${isDone ? " v3-done" : ""}${sel ? " cv-sel" : ""}`, "aria-pressed": String(sel), onclick: () => { state.prompt = sel ? "" : p; drawList(); } },
        h("span", { class: "v3-bx", "aria-hidden": "true" }, isDone ? icon("check") : null), h("span", { class: "v3-tx" }, p),
        isDone ? h("span", { class: "v3-tag v3-ok cv-done-tag" }, t("Siap")) : sel ? h("span", { class: "v3-tag v3-maroon" }, t("Sedang")) : null);
      return h("button", { class: `chitem${isDone ? " done" : ""}${sel ? " sel" : ""}`, "aria-pressed": String(sel), onclick: () => { state.prompt = sel ? "" : p; drawList(); } }, h("span", {}, p), sel ? h("em", {}, t("Dipilih")) : null);
    }));
    drawList();
    paint(lastView);
    if (new URLSearchParams(location.search).has("recovery")) requestAnimationFrame(() => queued.scrollIntoView({ block: "start" }));
    flushOutbox();
    let signature = null, side = null, titleRow = null;
    if (demo) {
    // Studio (demo, accepted design): pick the kind of memory, then start it. It only launches the same steps as the rows it replaces,
    // so the camera, frame, review and stamp stay exactly as they were; nothing opens the camera until the guest taps the shutter.
    const studioModes = [
      ["photo", "Foto", "camera", t("Foto: satu gambar, kemudian pilih bingkai sebelum dihantar."), startCamera, true],
      ["strip", "Jalur foto", "strip", t("Jalur foto: beberapa gambar berturut-turut, dicetak seperti photobooth."), startStrip, Boolean(stripFrame)],
      ["boomerang", "Boomerang", "loop", t("Boomerang: klip pendek ulang-alik."), () => clipCamera("boomerang"), feature(event, "boomerang")],
      ["video", "Video", "video", t("Video: hingga {n} saat.", { n: event.videoMaxSeconds || 15 }), () => clipCamera("video"), feature(event, "video")],
      ["voice", "Suara", "mic", t("Nota suara: hingga {n} saat.", { n: event.voiceMaxSeconds }), () => { stop(); voice(); }, Boolean(event.voiceMaxSeconds)],
      ["wish", "Ucapan", "pen", t("Ucapan: tulis ucapan pada kad."), startWish, true]
    ];
    let picked = studioModes[0];
    const initials = [event.couple?.first, event.couple?.second].map((n) => (n || "").trim().charAt(0).toUpperCase()).filter(Boolean).join(" & ");
    const studioTabs = h("div", { class: "v3-tabs cv-tabs", role: "tablist", "aria-label": t("Jenis kenangan") });
    const studioHint = h("p", { class: "v3-t-body cv-hint" });
    const stageLabel = h("span", {});
    const stageCaption = h("span", { class: "cv-caption" });
    const shutterLabel = h("span", {});
    const shutter = h("button", { type: "button", class: "cv-shutter", onclick: () => { play("tick"); picked[4](); } });
    const signName = h("input", { class: "v3-input", id: "ch-sign-name", autocomplete: "name", maxlength: "60", placeholder: t("cth. Mak Long Rosnah"), value: state.name || "", oninput: e => { state.name = e.target.value; } });
    const counter = h("span", { class: "v3-hint" }, `${(state.message || "").length} / 280 ${t("aksara")}`);
    const signMsg = h("textarea", { class: "v3-input", id: "ch-sign-msg", maxlength: "280", placeholder: t("Tulis doa atau ucapan untuk pengantin…"), oninput: e => { state.message = e.target.value; counter.textContent = `${e.target.value.length} / 280 ${t("aksara")}`; } }, state.message || "");
    const print = h("div", { class: "v3-print cv-print", "aria-hidden": "true" },
      [1, 2, 3].map((n) => h("div", { class: "cv-slot" }, String(n))), h("span", { class: "cv-print-cap" }, [initials, event.dateLabel].filter(Boolean).join(" · ")));
    const stageEl = h("div", { class: "cv-stage" },
      h("div", { class: "cv-frame v3-ph v3-dark" }, stageLabel), stageCaption,
      h("div", { class: "cv-bar" },
        h("button", { type: "button", class: "v3-btn v3-btn-light v3-btn-sm cv-gallery", onclick: startUpload }, icon("images"), h("span", {}, t("Dari galeri"))),
        shutter,
        h("button", { type: "button", class: "v3-btn v3-btn-light v3-btn-sm cv-reset", onclick: () => { picked = studioModes[0]; state.name = ""; state.message = ""; signName.value = ""; signMsg.value = ""; counter.textContent = `0 / 280 ${t("aksara")}`; drawStudio(); } }, icon("undo"), h("span", {}, t("Ulang semula")))));
    const goBtn = h("button", { type: "button", class: "v3-btn v3-btn-primary v3-btn-block cv-go", onclick: () => { play("tick"); picked[4](); } });
    const drawStudio = () => {
      studioTabs.replaceChildren(...studioModes.map(m => h("button", { type: "button", role: "tab", class: "v3-tab", "aria-selected": String(m === picked), disabled: m[5] ? null : true, onclick: () => { picked = m; drawStudio(); } }, icon(m[2]), h("span", {}, t(m[1])))));
      studioHint.textContent = picked[3];
      const strip = picked[0] === "strip";
      stageEl.parentElement?.classList.toggle("cv-is-strip", strip);
      studioWrap.classList.toggle("cv-is-strip", strip);
      stageCaption.hidden = !strip; stageCaption.textContent = strip ? t("Gambar {i} daripada {n}", { i: 1, n: 3 }) : "";
      stageLabel.replaceChildren(icon(picked[0] === "wish" ? "pen" : picked[0] === "voice" ? "mic" : "camera"), document.createTextNode(picked[0] === "wish" ? t("Pratonton kad ucapan") : picked[0] === "voice" ? t("Nota suara") : t("Pratonton kamera")));
      shutterLabel.textContent = t("Mula") + " · " + t(picked[1]);
      shutter.replaceChildren(h("i", { "aria-hidden": "true" }), h("span", { class: "sr" }, shutterLabel.textContent));
      goBtn.textContent = shutterLabel.textContent;
    };
    const studioWrap = h("div", { class: "cv-stagewrap" }, stageEl, print);
    drawStudio();
    studio = h("section", { class: "ch-studio cv-studio", "aria-label": t("Cipta kenangan") },
      h("h2", { class: "v3-t-h3 cv-step" }, t("1 · Pilih jenis kenangan")), studioTabs, studioHint,
      h("h2", { class: "v3-t-h3 cv-step" }, t("2 · Ambil gambar")), studioWrap,
      h("p", { class: "v3-t-body cv-nocam" }, t("Kamera tidak dibenarkan?"), " ", h("button", { type: "button", class: "cv-link", onclick: startUpload }, t("Muat naik dari galeri")), " ", t("sebaliknya.")));
    signature = h("section", { class: "v3-card ch-sign cv-sign" },
      h("h2", { class: "v3-t-h3 cv-sign-title" }, h("span", { class: "cv-n" }, "3 · "), t("Tandatangan")),
      h("div", { class: "v3-field" }, h("label", { for: "ch-sign-name" }, t("Nama anda")), signName),
      h("div", { class: "v3-field" }, h("label", { for: "ch-sign-msg" }, t("Ucapan ringkas"), " ", h("span", { class: "cv-opt" }, "(" + t("pilihan") + ")")), signMsg, counter),
      h("div", { class: "cv-gobar" }, goBtn, h("span", { class: "v3-t-meta cv-gohelp" }, t("Anda menyemak gambar dahulu sebelum menghantar."))));
    const promptCount = prompts.length;
    side = h("aside", { class: "ch-side cv-side" }, promptCount ? h("section", { class: "v3-card cv-challenge" },
      h("div", { class: "cv-chead" }, h("h2", { class: "v3-t-h3" }, t("Cabaran pengantin")), h("span", { class: "v3-t-meta cv-count" }, `${doneCount} / ${promptCount}`)),
      h("div", { class: "v3-progress", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(promptCount), "aria-valuenow": String(doneCount), "aria-label": t("{done} daripada {n} siap", { done: doneCount, n: promptCount }) }, h("i", { style: `width:${Math.round(doneCount / promptCount * 100)}%` })),
      list) : null, signature);
    titleRow = h("div", { class: "cv-titlerow" }, h("h1", { class: "v3-t-h1", tabindex: "-1" }, t("Cipta kenangan")), h("span", { class: "v3-t-meta" }, `${t("Untuk")} ${names}${event.dateLabel ? " · " + event.dateLabel : ""}`));
    }
    const hero = h("div", { class: "ch-hero" },
      h("span", { class: "ch-seal" }, h("img", { src: "/brand/seal.webp", alt: "", width: 56, height: 56 }), h("i", { class: "ch-ring", "aria-hidden": "true" })),
      h("div", { class: "ch-who" }, h("em", {}, t("Tinggalkan kenangan untuk")), h("strong", {}, names), event.dateLabel ? h("small", {}, event.dateLabel) : null));
    set(
      guestHeader({event,slug,go,onLanguage:rerender,title:demo?null:"Cipta kenangan",back:()=>go(guestReturn(slug,"create"))}),
      demo ? titleRow : hero,
      event.memoryCap != null ? h("p", { class: "muted pad20" }, t("Semua ciri tersedia. Had {n} kiriman dikongsi oleh gambar, jalur gambar, ucapan, nota suara, video dan boomerang.", { n: event.memoryCap })) : null,
      allowance, queued, live?.el || null,
      demo ? h("div", { class: "cv-body" }, h("div", { class: "cv-left" }, studio, main, listLabel, rowsEl), side) : null,
      demo ? null : [main,
        h("aside", { class: "ch-side" }, prompts.length ? h("section", { class: "chcard" },
        h("div", { class: "chhead" },
          h("div", {}, h("p", { class: "eyebrow" }, t("Cabaran pengantin")), h("strong", { class: "serif" }, t("{done} daripada {n} siap", { done: doneCount, n: prompts.length }))),
          h("div", { class: "dots" }, prompts.map((p) => h("span", { class: done.includes(p) ? "dot on" : "dot" }, done.includes(p) ? icon("check") : null)))),
        list) : null, signature),
      listLabel, rowsEl]);
    root.classList.add("wk-ui","wk-guest-create-entry");root.setAttribute("data-event-theme","");
    // Ask how much room is left, and again every 10 seconds while the guest stays here (another guest may take the last place).
    const refresh = () => getStore().capacity?.(slug)?.then((cap) => { if (rowsEl.isConnected) paint(capacityView(cap)); }).catch(() => {});
    refresh();
    const timer = setInterval(() => { if (!rowsEl.isConnected) clearInterval(timer); else refresh(); }, 10000);
    const previousDispose = disposePreview; disposePreview = () => { previousDispose(); clearInterval(timer); };
  }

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
  function camera(mode = state.type, targetCell = null) {
    keepDraft(session, state);
    const chosen = CAPTURE_MODES.includes(mode) ? mode : (isStrip() ? "strip" : "photo");
    set();
    workspace = captureWorkspace({ event, session, mode: chosen, maxStrip,
      available: mode => mode === "photo" || (mode === "strip" ? stripEnabled : feature(event, mode)),
      capacity: async () => capacityView(await getStore().capacity?.(slug)),
      onBack: () => targetCell !== null ? stripStep() : choose(),
      onEditStrip: count => stripStep(count),
      targeted: targetCell !== null,
      onCaptured: targetCell !== null ? url => {
        const model = stripModel(session.drafts.strip, maxStrip); model.replace(targetCell,url);
        state.photos = model.draft.photos; state.stripCount = model.draft.stripCount;
        stripStep(); return true;
      } : null,
      onNext: mode => { keepDraft(session,state); if (["photo","strip"].includes(mode)) frameStep(); else clipPreview(); },
      onGallery: () => pick(state.type === "strip"),
      onWish: () => { keepDraft(session,state); enterAux("message"); compose(); },
      onVoice: () => { keepDraft(session,state); voice(); },
      onLanguage: rerender
    });
    root.className = "page flow wk-ui wk-capture-page";
    root.replaceChildren(workspace.el);
  }
  beforeLeave?.(() => workspace ? workspace.guard() : true);

  /* ---------- 2b. upload ---------- */
  // The pictures chosen from the computer (the file picker, or dropped on the laptop page): resized, then on to the frame step.
  async function usePhotos(chosen, captureMode) {
    const files = chosen.slice(0, captureMode === "photo" ? 1 : stripEnabled ? maxStrip : 1); // several pictures make a strip, so only where a strip frame is offered
    if (!files.length) return;
    stop();
    const token = ++epoch, importMode = state.type;
    try {
      const photos = await Promise.all(files.map(async f => { const url = URL.createObjectURL(f); try { return (await shrink(url)).url; } finally { URL.revokeObjectURL(url); } }));
      if (!alive || token !== epoch || state.type !== importMode) return;
      const target = captureMode || (photos.length > 1 ? "strip" : "photo");
      restoreDraft(session, target, enabled.find(f => target === "strip" ? isStripFrame(f) : !isStripFrame(f)) || "none");
      session.drafts[target].shots = []; delete session.drafts[target].stripEdit;
      state.photos = photos;
    } catch { if (alive && token === epoch) toast(t("Gambar tidak dapat dibaca. Pilih gambar lain.")); return; }
    state.clientId = null; state.presentationId = null;
    state.type = captureMode || (state.photos.length > 1 ? "strip" : "photo");
    state.stripCount = state.photos.length; state.stripLayout = layoutFor(state.stripCount, state.stripLayout).id;
    if (state.photos.length > 1 && !isStrip()) state.frame = enabled.find(isStripFrame) || "strip-cream";
    if (state.type === "photo" && isStrip()) state.frame = enabled.find((f) => !isStripFrame(f)) || "polaroid";
    keepDraft(session, state); frameStep();
  }

  function pick(multiple = true) {
    const input = h("input", { type: "file", accept: "image/*", multiple, hidden: true });
    const token = epoch, mode = state.type;
    const cleanup = () => { clearTimeout(timer); input.remove(); pickerCleanups.delete(cleanup); };
    const timer = setTimeout(cleanup, 60000); pickerCleanups.add(cleanup);
    input.addEventListener("cancel", cleanup, { once: true });
    input.addEventListener("change", () => { if (alive && token === epoch && mode === state.type) usePhotos([...input.files], workspace && CAPTURE_MODES.includes(mode) ? mode : undefined); cleanup(); });
    document.body.append(input);
    input.click();

  }

  /* ---------- shared: consent, banners, sending ---------- */
  // Consent is a tick on the guest's first post of a visit and a line under "Hantar" after that; each send carries the time and the wording version.
  function consentPart(auto, privateOption = false) {
    const tick = privateOption || needsTick(sessionStorage, slug);
    const privacy = marketingOn ? [" ", h("a", { href: "/privasi", target: "_blank", rel: "noopener" }, t("Privasi"))] : [];
    if (tick) {
      const box = h("input", { type: "checkbox", id: "consent-box" });
      const node = h("label", { class: "hh-tick", for: "consent-box" }, h("span", { class: "tickwrap" }, box, h("i", { "aria-hidden": "true" }, icon("check"))),
        h("span", {}, auto ? t("Saya bersetuju kenangan ini dipaparkan dan ia tiada kandungan yang tidak sesuai.") : t("Saya bersetuju kenangan ini dipaparkan selepas diluluskan pengantin dan ia tiada kandungan yang tidak sesuai."), ...privacy,
          h("small", {}, t("Ditanya sekali sahaja untuk lawatan ini."))));
      return { top: node, line: null, box, ok: () => box.checked,
        visibility: privateOption ? (privateValue, reset=true) => { if(reset)box.checked=false; const text=node.lastChild; text.replaceChildren(t(privateValue ? "Saya bersetuju kiriman ini diterima untuk pengantin sahaja dan ia tiada kandungan yang tidak sesuai." : auto ? "Saya bersetuju kenangan ini dipaparkan dan ia tiada kandungan yang tidak sesuai." : "Saya bersetuju kenangan ini dipaparkan selepas diluluskan pengantin dan ia tiada kandungan yang tidak sesuai."), ...privacy); } : null,
        record: () => state.private ? {version:"2026-11:tick",at:Date.now()} : consentRecord("tick"), commit: () => {if(!state.private)rememberTick(sessionStorage, slug);}, hint: t("Tandakan persetujuan untuk menghantar") };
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
    const frame = isPhoto || ["video", "boomerang"].includes(type) ? state.frame : type === "message" ? state.tone : "";
    if (state.presentationId !== state.clientId) { state.presentationId = state.clientId; state.presentation = snapshotPresentation(event, { type, frame }); }
    state.sendError = null;
    keepDraft(session,state);
    const memory = { private: Boolean(state.private), type, name: state.name, message: state.message, frame, presentation: state.presentation, prompt: state.prompt, captions: state.captions, clientId: state.clientId, consent, ...(slug === "demo" ? { demoVariant: event.demoVariant } : {}) };
    const entry = { clientId: state.clientId, slug, name: state.name, memory, blob: state.blob || null, setupTest: setupTestFlow || Boolean(state.setupTestDraft) };
    const immutable=immutableEntry(entry);session.delivery=deliver(immutable);sent(session.delivery, back, immutable);
  }

  function stripStep(initialCount) {
    keepDraft(session,state); session.view = "frame"; stop(); state.clientId ||= crypto.randomUUID();
    const draft=session.drafts.strip, consent=consentPart(autoApproved("strip")), failure=problemBanner(state.sendError);
    state.sendError=null;
    set();
    const editor=stripEditor({draft,event,max:maxStrip,initialCount,consent,failure,canLook:feature(event,"filters"),canName:feature(event,"nameOnPhoto"),
      onChange: d => { for(const key of ["photos","stripCount","stripLayout","frame","look","onPhoto","name","message"]) state[key]=d[key]; },
      onBack: () => camera("strip"),onRetake: index => camera("strip",index),onLanguage:rerender,
      onReview: blob => {state.blob=blob;reviewMemory(stripStep);},
      onSend: (blob,record) => {state.blob=blob;begin(record,stripStep);}
    });
    root.className="page flow wk-ui wk-strip-page";root.replaceChildren(...[demoNotice(slug),editor.el].filter(Boolean));
    disposePreview=editor.dispose;
  }

  /* ---------- 3. decorate and send (photos and strips) ---------- */
  async function frameStep() {
    if (state.type === "strip") return stripStep();
    keepDraft(session,state); session.view = "frame";
    stop();
    state.clientId ||= crypto.randomUUID();
    const auto = autoApproved(state.type === "strip" ? "strip" : "photo");
    const consent = consentPart(auto);
    const captionPreview = h("p", { class: "memory-caption caption-preview", hidden: !state.message.trim() }, state.message);
    const previewImage = h("div", { class: "caption-photo" });
    const preview = h("figure", { class: "preview hh-preview captioned-preview" }, previewImage, captionPreview);
    let drawing = Promise.resolve(), pendingDraws = 0;
    const preparing = h("p", { class: "caption-preparing", role: "status" });
    let url = "", drawEpoch, photoCard;
    const draw = () => {
      pendingDraws++; check(); preparing.textContent = t("Menyediakan gambar…");
      return drawing = drawing.then(async () => {
      if (!alive || epoch !== drawEpoch) return;
      const from = state.onPhoto ? state.name.trim() : "";
      const looked = await Promise.all(state.photos.map((p) => decorate(p, { look: state.look, stickers: state.stickers, event })));
      if (!alive || epoch !== drawEpoch) return;
      const blob = await renderFrame(state.frame, { photos: looked, event, from, layout: state.stripLayout });
      if (!alive || epoch !== drawEpoch) return;
      state.blob = blob;
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(state.blob);
      photoCard?.dispose();photoCard=memoryCard({type:"photo",frame:state.frame,mediaUrl:url,name:state.name,message:"",presentation:snapshotPresentation(event,{type:"photo"})},{event});previewImage.replaceChildren(photoCard.el);
    }).catch((err) => { if (!alive || epoch !== drawEpoch) return; console.error(err); state.blob = null; preparing.textContent = t("Gambar tidak dapat disediakan. Pilih bingkai sekali lagi atau gunakan gambar lain."); })
      .finally(() => { pendingDraws--; if (state.blob && !pendingDraws) preparing.textContent = ""; check(); });
    };
    const many = state.photos.length > 1;
    const stripOptions = FRAMES().filter(([k]) => isStrip(k));
    const options = state.type === "strip" ? (stripOptions.length ? stripOptions : [["strip-cream", t("Strip krim")]]) : FRAMES().filter(([k]) => !isStrip(k));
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
    const send = h("button", { class: "btn primary", disabled: true }, icon("send"), t("Semak kenangan"));
    const hint = h("p", { class: "hh-hint", hidden: true });
    const check = () => {
      const ok = name.value.trim();
      send.disabled = !ok || pendingDraws > 0 || !state.blob;
      hint.textContent = !name.value.trim() ? t("Taip nama anda untuk menghantar") : consent.hint;
      hint.hidden = Boolean(ok);
    };
    name.addEventListener("input", () => { state.name = name.value;photoCard?.update({name:state.name}); check(); });
    msg.addEventListener("input", check);
    consent.box?.addEventListener("change", check);
    const doSend = () => {
      send.disabled = true;
      state.name = name.value.trim(); state.message = msg.value.trim(); state.captions = "";
      try { localStorage.setItem("kenang-name", state.name); } catch { /* private mode */ }
      reviewMemory(frameStep);
    };
    send.addEventListener("click", failure?.primary ? () => failure.primary.run() : doSend);
    if (failure?.primary) { send.replaceChildren(failure.primary.ico ? icon(failure.primary.ico) : "", failure.primary.label); send.disabled = false; }
    else name.addEventListener("keydown", (e) => e.key === "Enter" && !send.disabled && doSend());

    const remaining = h("span", { class: "hh-left" });
    getStore().capacity?.(slug)?.then((cap) => { const v = capacityView(cap); if (v.label && !v.photosBlocked) remaining.textContent = t(v.label, v.labelVars); }).catch(() => {});
    set(
      h("header", { class: "bar" }, h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: () => camera(state.type) }, icon("back")), h("h1", {}, t("Hias & hantar")), remaining),
      preview, preparing,
      tabBar, panel,
      h("div", { class: "hh-fields photo-caption-fields" },
        h("label", { class: "field flat" }, t("Nama"), name),
        h("label", { class: "field flat" }, h("span", {}, t("Kapsyen gambar (pilihan)"), captionCount), msg,
          h("small", { id: captionHelpId }, t("Kapsyen ini dipaparkan bersama gambar anda di dinding kenangan.")))),
      state.prompt ? h("p", { class: "prompt-note" }, h("b", {}, t("Cabaran")), state.prompt) : null,
      failure?.node || null,
      h("div", { class: "hh-bottom" }, send, hint, failure?.secondary ? h("button", { type: "button", class: "hh-link", onclick: failure.secondary.run }, failure.secondary.label) : null)
    );
    drawEpoch = epoch;
    disposePreview = () => { photoCard?.dispose();if (url) URL.revokeObjectURL(url); };
    check();
    await draw();
  }

  /* ---------- video message + boomerang ---------- */
  function clipCamera(kind) { camera(kind); }

  function clipPreview() {
    keepDraft(session, state); session.view = "clip";
    const mode = state.type, url = URL.createObjectURL(state.blob);
    const card = memoryCard({ type: mode, mediaUrl: url, frame: state.frame, presentation: snapshotPresentation(event, { type: mode, frame: state.frame }), frameOverlayUrl: event.frameOverlayUrl, message: state.message, captions: state.captions, name: state.name }, { event });
    set(header(t(mode === "video" ? "Pratonton video" : "Pratonton boomerang"), () => camera(mode), step(1, 2)),
      card.el, h("p", { class: "muted center" }, `${(state.blob.size / 1048576).toFixed(1)} MB`),
      bottom(h("button", { class: "btn primary", onclick: compose }, t("Seterusnya")), h("button", { class: "btn light", onclick: () => camera(mode) }, t("Kembali ke kamera"))));
    disposePreview = () => { card.dispose(); URL.revokeObjectURL(url); };
  }

  /* ---------- voice ---------- */
  function voice() {
    if(state.type!=="voice")enterAux("voice");
    session.view = "voice";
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
      const token = epoch;rec.disabled=true;
      if(!window.MediaRecorder){rec.disabled=false;toast(t("Pelayar ini tidak menyokong rakaman video. Cuba Chrome atau Safari terkini."));return;}
      try { const requested = await navigator.mediaDevices.getUserMedia({ audio: true }); if (!alive || token !== epoch) { requested.getTracks().forEach(track => track.stop()); return; } stream = requested; } catch {if(alive&&token===epoch){rec.disabled=false;toast(t("Mikrofon tidak dapat dibuka. Sila benarkan akses."));}return;}
      rec.disabled=false;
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
        if (!alive || token !== epoch) return;
        const recorded=new Blob(chunks,{type:recorder.mimeType||"audio/mp4"});
        if(!recorded.size){label.textContent=t("Rakaman gagal. Draf sebelumnya disimpan. Cuba lagi.");rec.classList.remove("on");return;}state.blob=recorded;
        if(player.src.startsWith("blob:"))URL.revokeObjectURL(player.src);
        player.src = URL.createObjectURL(state.blob); player.hidden = false;
        rec.classList.remove("on");rec.setAttribute("aria-label",t("Mula rakam")); label.textContent = t("Rakam semula"); next.hidden = false;
      };
      recorder.onerror=()=>{clearInterval(tick);stop();if(alive&&token===epoch){rec.classList.remove("on");label.textContent=t("Rakaman gagal. Draf sebelumnya disimpan. Cuba lagi.");}};
      try{recorder.start();}catch{stop();label.textContent=t("Rakaman gagal. Draf sebelumnya disimpan. Cuba lagi.");return;}
      started = Date.now();
      rec.classList.add("on");rec.setAttribute("aria-label",t("Henti rakaman")); label.textContent = t("Ketik untuk berhenti"); next.hidden = true; player.hidden = true;
      tick = setInterval(() => {
        const s = Math.round((Date.now() - started) / 1000);
        clock.firstChild.textContent = fmt(s);
        let peak = 0;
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
    disposePreview = () => { clearInterval(tick); if (recorder) { recorder.onstop = null; if (recorder.state === "recording") recorder.stop(); } if (player.src.startsWith("blob:")) URL.revokeObjectURL(player.src); };
    if(state.blob){player.src=URL.createObjectURL(state.blob);player.hidden=false;next.hidden=false;label.textContent=t("Rakam semula");}
    draw();
  }

  /* ---------- 4. send (wish card, voice note, video, boomerang) ---------- */
  function compose(frozen=false) { frozen=frozen===true;const back=state.type==="message"?choose:state.type==="voice"?voice:state.type==="photo"?frameStep:state.type==="strip"?stripStep:clipPreview;reviewMemory(frozen?choose:back,frozen); }
  function reviewMemory(back = choose, frozen = false) {
    keepDraft(session,state);keepAux();session.view="review";session.reviewFrozen=frozen;stop();state.clientId ||= crypto.randomUUID();
    const type=state.type,canPrivate=privateCapability(getStore(),slug,type),consent=consentPart(autoApproved(type),canPrivate);
    const memory={type,name:state.name,message:state.message,captions:state.captions,private:Boolean(state.private),frame:type==="message"?state.tone:state.frame,
      presentation:frozen&&state.presentation?state.presentation:snapshotPresentation(event,{type,frame:state.frame})};
    const sources=[...state.photos],look=state.look,stickers=[...state.stickers],frame=state.frame,layout=state.stripLayout;
    let looked;
    const prepare=!frozen&&["photo","strip"].includes(type)&&state.onPhoto ? async values => {
      looked ||= Promise.all(sources.map(photo=>decorate(photo,{look,stickers,event})));
      return renderFrame(frame,{photos:await looked,event,from:values.name.trim(),layout});
    } : null;
    set();
    const review=memoryReview({memory,blob:state.blob,event,consent,canPrivate,
      frames:["video","boomerang"].includes(type)?clipFrames(event):[],tones:type==="message"?cardToneOptions():[],prepare,
      onChange: values => {state.name=values.name;state.message=values.message;state.captions=values.captions;state.private=values.private;
        if(type==="message")state.tone=values.frame;else state.frame=values.frame;
        state.presentation=values.presentation;state.presentationId=state.clientId;keepDraft(session,state);keepAux();},
      onBack:back,onLanguage:rerender,
      onRetake: frozen ? null : type==="message" ? null : ["photo","strip"].includes(type) ? back : () => {
        if(type==="voice"){voice();return;}const draft=session.drafts[type];if(draft)draft.blob=null;state.blob=null;camera(type);
      },
      onSend: (values,blob) => {state.name=values.name.trim();state.message=values.message.trim();state.captions=(values.captions||"").trim();state.private=Boolean(values.private);state.blob=blob;
        try{localStorage.setItem("kenang-name",state.name);}catch{}consent.commit();begin(consent.record(),()=>reviewMemory(back,frozen));}
    });
    root.className="page flow wk-ui wk-review-page";root.replaceChildren(...[demoNotice(slug),review.el].filter(Boolean));disposePreview=review.dispose;
  }
  async function editNewCopy(entry) {
    if(!await confirmDialog({title:t("Sediakan sebagai kenangan baharu?"),text:t(entry.receipt?"Kiriman asal sudah diterima dan tidak diubah. Salinan baharu menggunakan ID baharu dan satu lagi ruang kiriman.":"Salinan asal dan cubaan semulanya kekal. Salinan baharu menggunakan ID baharu dan boleh menggunakan satu lagi ruang kiriman."),confirmLabel:t("Cipta salinan baharu")}))return;
    if(!alive)return;const copy=newSubmissionCopy(entry);Object.assign(state,copy.memory,{type:copy.memory.type,blob:copy.blob,clientId:copy.clientId,presentationId:copy.clientId,captureReceived:false,photos:[],stickers:[],tone:copy.memory.frame||"cream"});
    state.setupTestDraft=copy.setupTest;session.delivery=null;reviewMemory(choose,true);
  }

  /* ---------- 5. thank you ---------- */
  // Shown at the tap. The envelope seals and the print develops in 1.3 s while the request runs; the status line says when it is done.
  function sent(promise, back, entry) {
    stop();session.view="result";session.submission=entry;session.delivery=promise;
    let disposed=false,handled=false,ps=null,skip=null;

    const submitted = { ...state, ...entry?.memory, clientId: entry?.clientId || state.clientId };
    const type = submitted.type;
    const isPhoto = type === "photo" || type === "strip";
    const isClip = type === "video" || type === "boomerang";
    const isCard = type === "message";
    const mine = isPhoto || isClip ? (entry ? entry.blob : state.blob) : null;
    const card = isCard ? { event, name: submitted.name, message: submitted.message, tone: submitted.frame || submitted.tone } : null;
    const clipStory = mine && isClip ? { clip: mine, type, captions: submitted.captions } : null;
    const thanks = getStore().getSettings?.(slug).thanks;
    const from = submitted.name;
    const share = feature(event, "share");
    const file=entry ? entry.blob : state.blob;
    const heroUrl = file ? URL.createObjectURL(file) : "";
    const reduced = reducedMotion();
    const status = h("p", { class: "ty-status", role: "status", "data-upload-id": submitted.clientId }, h("span", { class: "dots", "aria-hidden": "true" }), t("Menyediakan kiriman…"));
    const heading = h("h1", {}, t("Kenangan anda"));
    const visibility = h("p", { class: "ty-visibility", role: "status" }, t("Sedang dihantar. Belum disahkan diterima."));
    const extra = h("div", { class: "ty-extra" });
    const livePresentation=snapshotPresentation(event,{type,frame:submitted.frame});
    const resultOverlay=submitted.presentation?.overlayVersion===livePresentation.overlayVersion?event.frameOverlayUrl:submitted.frameOverlayUrl;
    const resultCard=!isPhoto ? memoryCard({...submitted,frame:isCard?submitted.frame||submitted.tone:submitted.frame,mediaUrl:heroUrl,frameOverlayUrl:resultOverlay},{event}) : null;
    const hero = resultCard ? resultCard.el : heroUrl ? h("div", { class: `ty-print${reduced ? "" : " pre"}` }, h("img", { src: heroUrl, alt: "" }), h("i", { class: "dev", "aria-hidden": "true" }), h("i", { class: "warm", "aria-hidden": "true" }), h("span", { class: "cap" }, from ? `${from} · ${event.dateLabel || ""}` : event.dateLabel || "")) : null;
    const saveRaw = async () => {
      if (card) return shareOrSave(await messageCard(card), "ucapan.jpg", hashtagLine);
      const file = entry?.blob || mine;
      if (file) return shareOrSave(file, type === "voice" ? `kenangan.${clipExt(file)}` : isClip ? `kenangan.${clipExt(file)}` : "kenangan.jpg", hashtagLine);
    };
    const copy = h("button", { type: "button", onclick: async () => {
      try { await navigator.clipboard.writeText(event.hashtag); } catch { if (copy.isConnected) toast(t("Tidak dapat menyalin. Salin teks yang dipaparkan secara manual.")); return; }
      copy.lastChild.textContent = t("Disalin"); setTimeout(() => (copy.lastChild.textContent = t("Salin")), 2000);
    } }, icon("copy"), h("span", {}, t("Salin")));
    const left = h("span", { class: "ty-left" });
    const another = h("button", { class: "btn primary", onclick: () => {
      if(session.drafts[type]?.clientId===submitted.clientId)delete session.drafts[type];
      if(session.aux[type]?.clientId===submitted.clientId)delete session.aux[type];
      Object.assign(state,{clientId:null,presentationId:null,message:"",captions:"",prompt:"",private:false,setupTestDraft:false,captureReceived:true});session.submission=null;session.delivery=null;session.reviewFrozen=false;choose();
    } }, icon("camera"), t("Hantar satu lagi"));
    another.disabled = true;
    set(
      h("header",{class:"wk-result-header"},h("p",{},names),langSwitch(rerender)),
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
    root.className="page flow wk-ui wk-result-page";root.setAttribute("aria-busy","true");
    const resultEpoch=epoch;
    const current=()=>alive&&!disposed&&epoch===resultEpoch&&root.isConnected;
    disposePreview=()=>{disposed=true;ps?.skip();skip?.remove();resultCard?.dispose();if(heroUrl)URL.revokeObjectURL(heroUrl);};
    const ceremony = receipt => {
      if(!claimCeremony(session.ceremonies,slug,submitted.clientId,receipt)||reduced||!current())return;
      ps=postmarkSend({image:isPhoto?heroUrl:"",names,note:postNote({type,message:submitted.message,t}),from,forLabel:t("Untuk"),fromLabel:t("Daripada"),sentLabel:t("DIHANTAR"),slotLabel:t("Peti kenangan")});
      skip=h("button",{type:"button",class:"wk-result-skip",onclick:()=>ps.skip()},t("Langkau animasi"));root.append(ps.el,skip);skip.focus({preventScroll:true});
      ps.run().then(()=>{skip?.remove();if(!current())return;const print=root.querySelector(".ty-print");if(print){print.classList.remove("pre");print.classList.add("developing");}heading.focus({preventScroll:true});});
    };
    heading.tabIndex=-1;
    const finish = async (receipt) => {
      if(handled||!validReceipt(receipt)||!current())return;handled=true;root.setAttribute("aria-busy","false");
      const id = receipt.id;
      if (id && CAPTURE_MODES.includes(type)) receiveDraft(session,type,submitted.clientId);
      session.view="result";
      if (setupTestFlow || entry?.setupTest) recordSetupTest(browserSetupStorage(), slug, receipt, { type, message: submitted.message });
      const mineEntry = id ? { id, type, name: submitted.name, message: submitted.message, status: receipt.status, private: receipt.private, frame: type === "message" ? submitted.tone : submitted.frame, thumb: "", ...(slug === "demo" ? { demoVariant: entry ? demoVariantOf(entry) : event.demoVariant } : {}) } : null;
      const thumbP = mineEntry && isPhoto && mine ? thumbOf(mine).catch(() => "") : Promise.resolve("");
      const copy=receiptCopy(receipt),published=copy.state==="published";
      heading.textContent=t(copy.title);status.replaceChildren(icon(published?"check":"timer"),t(receiptLabel(receipt)));visibility.textContent=t(copy.body);root.dataset.resultState=copy.state;
      if(receipt.eventClosed&&receipt.private)extra.append(h("p",{},t("Tempoh akses dinding telah tamat. Kiriman ini kekal peribadi.")));
      extra.append(h("button",{type:"button",class:"wk-btn",disabled:type!=="message"&&!entry?.blob,onclick:()=>editNewCopy({...entry,receipt})},t("Ubah sebagai kenangan baharu")));
      another.disabled=false;ceremony(receipt);if(!ps)root.querySelector(".ty-print")?.classList.remove("pre");if(reduced||!ps)heading.focus({preventScroll:true});
      if(receipt.local||receipt.private)resultCard?.update({private:receipt.private});
      if(type==="voice")extra.append(h("button",{type:"button",class:"wk-btn",onclick:saveRaw},t("Muat turun salinan fail")));
      status.classList.add("done");
      const doneNow = submitted.prompt ? markDone(slug, submitted.prompt) : null;
      const progress = doneNow && event.prompts?.length ? { done: doneNow.filter((p) => event.prompts.includes(p)).length, n: event.prompts.length } : null;
      if (progress) extra.append(h("p", { class: `badge${progress.done === progress.n ? " seal" : ""}` }, h("b", {}, `${progress.done} / ${progress.n}`), progress.done === progress.n ? t("Juara Cabaran · lencana anda sudah dimeterai") : t("Cabaran selesai")));
      const quizN = quizFor(event, getStore().getSettings?.(slug)).length;
      if (quizN) extra.append(quizCard({ event, count: quizN, go: () => go(`/${slug}/quiz`) }));
      if (thanks) extra.append(h("p", { class: "thanks" }, `“${thanks}”`, h("span", {}, ` · ${names}`)));
      if (state.clientId === submitted.clientId) { state.captureReceived=true;delete session.aux[type];state.message = ""; state.prompt = ""; state.stickers = []; state.captions = ""; state.clientId = null; }
      getStore().capacity?.(slug)?.then((cap) => { const v = capacityView(cap); if (v.label && !v.photosBlocked) left.textContent = t(v.label, v.labelVars); }).catch(() => {});
      if (mineEntry) { mineEntry.thumb = await thumbP; try{rememberMine(localStorage, slug, mineEntry);}catch{} }
    };
    promise.then((outcome) => {
      if(session.submission?.clientId===submitted.clientId)session.outcome=outcome;
      if (!current()) return;
      if (outcome.state === "received"&&validReceipt(outcome.receipt)) { finish(outcome.receipt);if(outcome.storageError)extra.append(h("p",{role:"status"},t("Kiriman diterima, tetapi resit tidak dapat disimpan pada peranti ini.")));return; }
      root.setAttribute("aria-busy","false");root.querySelector(".ty-print")?.classList.remove("pre");root.dataset.resultState=outcome.state;heading.focus({preventScroll:true});
      const failure = outcome.error ? uploadError(outcome.error) : null;
      const saved = outcome.persisted;
      heading.textContent = t(outcome.state === "expired" ? "Tempoh cubaan semula tamat" : saved ? "Menunggu pada peranti ini" : "Kiriman belum disahkan");
      status.replaceChildren(icon("alert"), t(outcome.state === "blocked" ? (recoverySupported ? "Gagal dihantar · perlu tindakan anda" : "Perlu tindakan anda") : "Belum disahkan diterima"));
      visibility.textContent = t(slug === "demo" ? "Kiriman demo hanya disimpan dalam pelayar pada peranti ini. Tiada kiriman dihantar ke pelayan atau peranti lain." : "Kiriman yang belum disahkan mungkin sudah diterima pelayan. Cubaan semula menggunakan ID yang sama; membuka dinding sahaja tidak menjalankan cubaan semula.");
      another.disabled = false;
      extra.append(h("button",{type:"button",class:"wk-btn",onclick:()=>editNewCopy(entry)},t("Ubah sebagai kenangan baharu")));
      if (failure) extra.append(h("p", { role: "alert" }, t(failure.text)));
      if (!saved) extra.append(h("p", { role: "alert" }, t("Salinan tidak dapat disimpan dalam pelayar. Kekalkan halaman ini terbuka untuk mencuba lagi atau muat turun salinan sebelum keluar.")));
      if (!recoverySupported) extra.append(h("p", {}, t("Majlis lama ini tidak menyokong pemulihan resit yang selamat. Cubaan semula automatik dihentikan; semak dengan pengantin sebelum menghantar kiriman baharu.")));
      if (saved) extra.append(recoveryPanel({ slug, retry: (item) => {
        const attempt = deliver(item, true); sent(attempt, back, item); return attempt;
      }, onCopy:editNewCopy, event, supported: recoverySupported }));
      if (!saved && recoverySupported && !failure?.final && outcome.state !== "expired") extra.append(h("button", { type: "button", class: "btn light", onclick: () => sent(deliver(outcome.entry), back, outcome.entry) }, t("Cuba hantar semula")));
      if (failure && ["tooLarge", "unsupported", "incomplete"].includes(failure.kind)) extra.append(h("button", { type: "button", class: "btn light", onclick: () => editNewCopy(entry) }, t("Ubah dan sediakan kiriman baharu")));
      extra.append(h("button", { type: "button", class: "btn light", onclick: saveRaw }, t("Muat turun salinan fail")));
    }).catch((err) => { if(!current())return;console.error(err);root.setAttribute("aria-busy","false");root.querySelector(".ty-print")?.classList.remove("pre");status.textContent = t("Kiriman belum disahkan"); visibility.textContent = t("Salinan tidak dapat disimpan dalam pelayar. Kekalkan halaman ini terbuka untuk mencuba lagi atau muat turun salinan sebelum keluar."); another.disabled = false; });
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
    const hand = takeHandoff(contextKey);
    if (hand?.files?.length) { state.frame = enabled.find((f) => !isStripFrame(f)) || "polaroid"; usePhotos(hand.files); }
    else if (hand?.message) { stop(); enterAux("message",{message:hand.message});compose(); }
    else if (hand?.mode === "voice") { stop(); voice(); }
    else if(new URLSearchParams(location.search).has("recovery"))choose();
    else if (session.view === "camera") camera(session.mode);
    else if (session.view === "frame" && (state.photos.length || (state.type === "strip" && session.drafts.strip?.stripEdit))) frameStep();
    else if (session.view === "clip" && state.blob) clipPreview();
    else if (["review","compose"].includes(session.view)) compose(Boolean(session.reviewFrozen));
    else if(session.view==="result"&&session.submission)sent(session.delivery||Promise.resolve(session.outcome),()=>reviewMemory(),session.submission);
    else choose();
  }
  return root;
}
