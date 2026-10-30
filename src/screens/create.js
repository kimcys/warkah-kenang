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
import { STRIP_MAX, defaultLayoutFor, layoutFor, layoutsFor, normalizedCells } from "../lib/strip-layouts.js";
import { capacityView, uploadError } from "../lib/guest-errors.js";

// Create flow:  1 choose  2 shoot or pick  3 frame  4 send  5 thank you
export function create({ event, slug, go, mount, rerender }) {
  const root = h("main", { class: "page flow" });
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
  mount(() => { stop(); recorder?.state === "recording" && recorder.stop(); });

  const set = (...nodes) => { root.className = "page flow"; root.replaceChildren(...nodes.flat().filter(Boolean)); window.scrollTo(0, 0); };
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
    stop(); state.photos = []; state.captions = "";
    const done = doneHere(slug);
    const prompts = feature(event, "prompts") && event.prompts?.length ? event.prompts : [];
    const doneCount = prompts.filter((p) => done.includes(p)).length;
    const single = () => enabled.find((f) => !isStripFrame(f)) || "polaroid";
    const stripFrame = enabled.find(isStripFrame);
    const startCamera = () => { state.frame = single(); camera(); };
    const startUpload = () => { state.frame = single(); pick(); };
    const startStrip = () => { state.frame = stripFrame; camera(); };
    const startWish = () => { state.type = "message"; compose(); };

    const allowance = h("p", { class: "ch-allow", role: "status", hidden: true });
    const main = h("div", { class: "ch-main" });
    const listLabel = h("p", { class: "ch-label" });
    const rowsEl = h("div", { class: "ch-rows" });
    const row = (ico, label, sub, go, off) => h("button", { type: "button", class: `ch-row${off ? " off" : ""}`, "aria-disabled": off ? "true" : null, onclick: off ? null : go },
      icon(ico), h("span", { class: "lbl" }, label), h("span", { class: "sub" }, sub));
    const lock = (label, where) => row("lock", label, where, null, true);
    const paint = (v) => {
      const blocked = v.photosBlocked; // the limit, or uploads closed
      allowance.hidden = !(v.label && !blocked);
      allowance.replaceChildren(icon("images"), t(v.label || "", v.labelVars));
      if (v.closed) {
        main.replaceChildren(h("div", { class: "ch-card" }, icon("lock"), h("span", {}, h("strong", {}, t("Muat naik ditutup")), h("span", {}, t(v.note)))),
          h("button", { class: "btn primary", onclick: () => go(`/${slug}/wall`) }, icon("images"), t("Lihat dinding kenangan")));
      } else if (blocked) {
        main.replaceChildren(h("div", { class: "ch-card", role: "status" }, icon("images"), h("span", {}, h("strong", {}, t("Had gambar untuk majlis ini telah dicapai")), h("span", {}, t("Ucapan dan nota suara tiada had. Anda masih boleh menghantarnya.")))),
          h("button", { class: "btn primary", onclick: startWish }, icon("pen"), t("Tulis ucapan")));
      } else {
        main.replaceChildren(h("button", { class: "btn primary", onclick: startCamera }, icon("camera"), t("Ambil swafoto")));
      }
      listLabel.textContent = blocked && !v.closed ? t("Masih boleh dihantar") : t("Cara lain");
      const photoRow = (ico, label, sub, go) => (blocked ? row(ico, label, v.closed ? "" : t("Had dicapai"), null, true) : row(ico, label, sub, go));
      const voiceRow = row("mic", t("Nota suara"), t("Hingga {n} saat", { n: event.voiceMaxSeconds }), voice, v.closed);
      const videoRow = feature(event, "video")
        ? row("video", t("Video ringkas"), t("Hingga {n} saat", { n: event.videoMaxSeconds || 15 }), () => clipCamera("video"), v.closed)
        : lock(t("Video ringkas"), t("Dalam pakej Kenang Warkah"));
      const boomRow = feature(event, "boomerang")
        ? row("loop", t("Boomerang"), t("Klip pendek ulang-alik"), () => clipCamera("boomerang"), v.closed)
        : lock(t("Boomerang"), t("Dalam pakej Penuh"));
      const stripRow = stripFrame ? photoRow("strip", t("Jalur gambar"), maxStrip > 2 ? t("1 hingga 6 gambar") : t("2 gambar"), startStrip) : null;
      const wishRow = row("pen", t("Tulis ucapan"), t("Pada kad"), startWish, v.closed);
      rowsEl.replaceChildren(...(blocked && !v.closed
        ? [voiceRow, videoRow, boomRow, photoRow("camera", t("Swafoto"), "", null), photoRow("images", t("Muat naik gambar"), "", null), stripRow]
        : [photoRow("images", t("Muat naik gambar"), t("Dari galeri"), startUpload), stripRow, wishRow, voiceRow, videoRow, boomRow]).filter(Boolean));
    };

    const list = h("div", { class: "chlist" });
    const drawList = () => list.replaceChildren(...prompts.map((p) => {
      const isDone = done.includes(p);
      const sel = state.prompt === p;
      return h("button", { class: `chitem${isDone ? " done" : ""}${sel ? " sel" : ""}`, "aria-pressed": String(sel), onclick: () => { state.prompt = sel ? "" : p; drawList(); } }, h("span", {}, p), sel ? h("em", {}, t("Dipilih")) : null);
    }));
    drawList();
    paint(capacityView(null));
    set(
      header(t("Cipta kenangan"), () => go(`/${slug}`), langSwitch(rerender)),
      allowance,
      prompts.length ? h("section", { class: "chcard" },
        h("div", { class: "chhead" },
          h("div", {}, h("p", { class: "eyebrow" }, t("Cabaran pengantin")), h("strong", { class: "serif" }, t("{done} daripada {n} siap", { done: doneCount, n: prompts.length }))),
          h("div", { class: "dots" }, prompts.map((p) => h("span", { class: done.includes(p) ? "dot on" : "dot" }, done.includes(p) ? icon("check") : null)))),
        list) : null,
      main, listLabel, rowsEl);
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
  const frameThumb = (key, label, on, fn) => h("button", { class: `fthumb${on ? " on" : ""}`, "aria-pressed": String(on), onclick: fn }, h("i", { class: `ft ${key}` }), h("span", {}, label));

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
        info.hidden = true;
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

    const drawOverlay = () => {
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
    };
    const frameBar = h("div", { class: "framebar" });
    const drawFrames = () => { frameBar.replaceChildren(...FRAMES().map(([k, label]) => frameThumb(k, label, state.frame === k, () => {
      const wasStrip = isStrip();
      state.frame = k; state.photos = [];
      state.type = isStrip(k) ? "strip" : "photo";
      // choosing a strip starts at 2 photos (a strip of one is still possible with the 1 button); changing between strips keeps the count
      state.stripCount = isStrip(k) ? (wasStrip ? Math.min(Math.max(state.stripCount, 1), maxStrip) : Math.min(Math.max(2, 1), maxStrip)) : 1;
      state.stripLayout = layoutFor(state.stripCount, state.stripLayout).id;
      drawFrames(); drawStripCounts(); drawOverlay();
    }))); reveal(frameBar); };

    const shoot = async () => {
      if (!stream || busy) return;
      busy = true;
      try {
        if (state.timer) {
          await runCountdown(state.timer, count, {
            loud: state.group,
            onTick: (s) => { if (state.group) { hint.hidden = false; hint.textContent = s === 0 ? "" : s <= 3 ? t("Senyum!") : t("Rapatkan semua dalam bingkai. Pemasa {n} saat untuk kumpulan.", { n: state.timer }); } }
          });
        }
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
      view: h("div", { class: "camview" }, video, overlay, hint, count, info),
      middle: h("div", { class: "camdock" }, stripCounts, frameBar),
      controls: h("div", { class: "shutterrow" }, gallery, shutter, flip)
    });
    drawChips(); drawFrames(); drawStripCounts(); drawOverlay(); showGroupHint();
    start();
  }

  /* ---------- 2b. upload ---------- */
  function pick() {
    const input = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
    input.addEventListener("change", async () => {
      const files = [...input.files].slice(0, stripEnabled ? maxStrip : 1); // several pictures make a strip, so only where a strip frame is offered
      if (!files.length) return;
      stop();
      state.photos = await Promise.all(files.map((f) => shrink(URL.createObjectURL(f)).then((r) => r.url)));
      state.type = state.photos.length > 1 ? "strip" : "photo";
      state.stripCount = state.photos.length; state.stripLayout = layoutFor(state.stripCount, state.stripLayout).id;
      if (state.photos.length > 1 && !isStrip()) state.frame = enabled.find(isStripFrame) || "strip-cream";
      if (state.photos.length === 1 && isStrip()) state.frame = enabled.find((f) => !isStripFrame(f)) || "polaroid";
      frameStep();
    });
    document.body.append(input);
    input.click();
    setTimeout(() => input.remove(), 60000);
  }

  /* ---------- 3. frame ---------- */
  async function frameStep() {
    stop();
    const preview = h("div", { class: "preview" });
    let drawing = Promise.resolve();
    let url = "";
    const draw = () => (drawing = drawing.then(async () => {
      const from = state.onPhoto ? state.name.trim() : "";
      const looked = await Promise.all(state.photos.map((p) => decorate(p, { look: state.look, stickers: state.stickers, event })));
      state.blob = await renderFrame(state.frame, { photos: looked, event, from, layout: state.stripLayout });
      if (url) URL.revokeObjectURL(url);
      url = URL.createObjectURL(state.blob);
      preview.replaceChildren(h("img", { src: url, alt: t("Pratonton bingkai") }));
    }));
    const many = state.photos.length > 1;
    const stripOptions = FRAMES().filter(([k]) => isStrip(k));
    const options = many ? (stripOptions.length ? stripOptions : [["strip-cream", t("Strip krim")]]) : FRAMES().filter(([k]) => !isStrip(k) || k === "strip-cream");
    if (!options.some(([k]) => k === state.frame)) state.frame = options[0][0];
    const frameRow = h("div", { class: "framebar light" });
    const drawFrames = () => { frameRow.replaceChildren(...options.map(([k, label]) => frameThumb(k, label, state.frame === k, () => { state.frame = k; drawFrames(); draw(); }))); reveal(frameRow); };
    drawFrames();
    // several pictures: choose how they are arranged (the strip layouts for exactly this many photos)
    const layoutRow = h("div", {});
    const drawLayouts = () => { layoutRow.replaceChildren(layoutPicker(state.photos.length, state.stripLayout, (id) => { state.stripLayout = id; drawLayouts(); draw(); })); };
    if (many) drawLayouts();
    const lookRow = feature(event, "filters") ? h("div", { class: "chips" }, looks().map(([k, label]) =>
      h("button", { class: state.look === k ? "on" : "", onclick: (e) => { state.look = k; [...e.currentTarget.parentNode.children].forEach((b) => b.classList.remove("on")); e.currentTarget.classList.add("on"); draw(); } }, label))) : null;
    const stickerRow = feature(event, "stickers") ? h("div", { class: "chips" }, stickerOptions(event).map(([k, text]) =>
      h("button", { class: state.stickers.includes(k) ? "on" : "", onclick: (e) => {
        state.stickers = state.stickers.includes(k) ? state.stickers.filter((x) => x !== k) : [...state.stickers, k];
        e.currentTarget.classList.toggle("on"); draw();
      } }, text))) : null;
    const nameInput = h("input", { type: "text", class: "inline-name", maxlength: 40, placeholder: t("Nama anda"), value: state.name, hidden: !state.onPhoto, "aria-label": t("Nama anda") });
    nameInput.addEventListener("change", () => { state.name = nameInput.value; draw(); });
    const nameField = feature(event, "nameOnPhoto") ? h("label", { class: "consent slim" },
      h("input", { type: "checkbox", checked: state.onPhoto, onchange: (e) => { state.onPhoto = e.target.checked; nameInput.hidden = !state.onPhoto; draw(); } }),
      h("span", {}, t("Letak nama saya pada gambar"))) : null;
    set(
      header(t("Pilih bingkai"), choose, step(1, 2)),
      preview,
      h("div", { class: "optgroup" },
        h("p", { class: "eyebrow" }, t("Bingkai")), frameRow,
        many && layoutsFor(state.photos.length).length > 1 ? h("p", { class: "eyebrow" }, t("Susun atur")) : null, many ? layoutRow : null,
        lookRow ? h("p", { class: "eyebrow" }, t("Rupa")) : null, lookRow,
        stickerRow ? h("p", { class: "eyebrow" }, t("Pelekat")) : null, stickerRow,
        nameField, nameInput),
      bottom(h("button", { class: "btn primary", onclick: () => { state.name = nameInput.value || state.name; state.type = state.photos.length > 1 || isStrip() ? "strip" : "photo"; compose(); } }, t("Seterusnya")))
    );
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

  /* ---------- 4. send ---------- */
  function compose() {
    // Made up once for this send screen. If the answer to a send is lost and the guest presses Hantar again, the same id goes with it
    // and the server hands back the memory it already stored instead of making a second one. A new screen (Tambah lagi) gets a new id.
    const clientId = crypto.randomUUID();
    const isCard = state.type === "message";
    const isVideo = state.type === "video";
    const isClip = isVideo || state.type === "boomerang";
    const isPhoto = state.type === "photo" || state.type === "strip";
    const auto = autoApproved(state.type);
    const name = h("input", { type: "text", maxlength: 60, placeholder: t("Nama anda"), autocomplete: "name", value: state.name });
    const maxMsg = 400;
    const counter = h("span", {}, `${state.message.length} / ${maxMsg}`);
    const msg = h("textarea", { maxlength: maxMsg, rows: isCard ? 4 : 3, placeholder: isCard ? (state.prompt || t("Tulis ucapan anda…")) : t("Tulis sesuatu untuk {names}", { names }) }, state.message);
    const captions = h("textarea", { maxlength: 600, rows: 3, placeholder: t("Taip sari kata supaya saudara yang kurang mendengar dapat mengikuti.") }, state.captions || "");
    const consent = h("input", { type: "checkbox", checked: state.consent });
    const HINT = t("Tandakan persetujuan untuk menghantar");
    const hint = h("span", { class: "hint" }, HINT);
    const send = h("button", { class: "btn primary", disabled: true }, isCard ? t("Hantar ucapan") : t("Hantar"));
    // `blocked` holds the reason when sending again cannot work (the wall is full, uploads are closed...): it stays on screen and the button stays off
    let blocked = "";
    const check = () => {
      const ok = consent.checked && name.value.trim() && (!isCard || msg.value.trim()) && !blocked;
      send.disabled = !ok;
      hint.textContent = blocked ? t(blocked) : HINT;
      hint.classList.toggle("bad", Boolean(blocked));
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

    [name, msg, consent].forEach((el) => el.addEventListener("input", check));
    [name, msg].forEach((el) => el.addEventListener("input", drawCard));
    msg.addEventListener("input", () => (counter.textContent = `${msg.value.length} / ${maxMsg}`));
    consent.addEventListener("change", check);
    send.addEventListener("click", async () => {
      send.disabled = true; send.textContent = t("Menghantar…");
      try {
        state.name = name.value.trim(); state.message = msg.value.trim(); state.captions = isVideo ? captions.value.trim() : "";
        try { localStorage.setItem("kenang-name", state.name); } catch { /* private mode */ }
        const frame = isPhoto ? state.frame : isCard ? state.tone : "";
        await getStore().addMemory(slug, { type: state.type, name: state.name, message: state.message, frame, prompt: state.prompt, captions: state.captions, clientId }, state.blob || null);
        state.doneNow = state.prompt ? markDone(slug, state.prompt) : null;
        state.lastBlob = isPhoto || isClip ? state.blob : null;
        state.approved = auto;
        sent();
      } catch (err) {
        console.error(err);
        const failure = uploadError(err);
        // A problem that sending again cannot fix stays on screen (under the button); a brief toast would only cover it.
        if (failure.final) blocked = failure.text; else toast(t(failure.text));
        send.textContent = isCard ? t("Hantar ucapan") : t("Hantar"); check();
      }
    });
    const back = isCard ? choose : state.type === "voice" ? voice : isClip ? clipPreview : frameStep;
    const consentText = auto
      ? t("Kenangan ini boleh dipaparkan di dinding. Saya tidak memuat naik kandungan yang tidak sesuai.")
      : t("Kenangan ini akan muncul di dinding selepas diluluskan oleh pengantin. Saya tidak memuat naik kandungan yang tidak sesuai.");
    // thumbnail: the framed photo or the clip, tilted like a print on a table
    const frameLabel = FRAMES().find(([k]) => k === state.frame)?.[1] || "";
    const thumbUrl = state.blob && (isPhoto || isClip) ? URL.createObjectURL(state.blob) : "";
    const extras = [state.look !== "none" ? looks().find(([k]) => k === state.look)?.[1] : "", ...state.stickers.map((k) => stickerOptions(event).find(([x]) => x === k)?.[1])].filter(Boolean).join(" · ");
    const thumb = isPhoto && thumbUrl ? h("div", { class: "printrow" },
      h("div", { class: "print" }, h("img", { src: thumbUrl, alt: "" })),
      h("div", { class: "printinfo" }, h("p", { class: "eyebrow" }, t("Bingkai")), h("strong", { class: "serif" }, frameLabel), extras ? h("span", {}, extras) : null,
        h("a", { class: "link", href: "#", onclick: (e) => { e.preventDefault(); frameStep(); } }, t("Tukar bingkai"))))
      : isClip && thumbUrl ? h("div", { class: "printrow center" }, h("video", { class: "clipthumb", src: thumbUrl, muted: true, loop: true, autoplay: true, playsinline: true }))
      : null;
    set(
      header(isCard ? t("Tulis ucapan") : t("Hantar kenangan"), back, isCard ? null : step(2, 2)),
      isCard ? [card, tones] : thumb,
      state.prompt ? h("p", { class: "prompt-note" }, h("b", {}, t("Cabaran")), state.prompt) : null,
      h("label", { class: "field" }, t("Nama"), name),
      h("label", { class: "field" }, h("span", { class: "row" }, isCard ? h("span", {}, t("Ucapan")) : h("span", {}, t("Pesanan ringkas"), " ", h("em", {}, t("(pilihan)"))), counter), msg),
      isVideo ? h("label", { class: "field" }, t("Sari kata (boleh diedit)"), captions) : null,
      h("label", { class: "consent" }, consent, h("span", {}, consentText)),
      marketingOn ? h("p", { class: "legal-link" }, h("a", { href: "/privasi", target: "_blank", rel: "noopener" }, t("Notis privasi"))) : null,
      bottom(send, hint)
    );
    drawCard();
    check();
  }

  /* ---------- 5. sent ---------- */
  function sent() {
    stop();
    const mine = state.lastBlob;
    const type = state.type;
    const isClip = type === "video" || type === "boomerang";
    const isCard = type === "message";
    const card = isCard ? { event, name: state.name, message: state.message, tone: state.tone } : null;
    const clipStory = mine && isClip ? { clip: mine, type, captions: state.captions } : null;
    const thanks = getStore().getSettings?.(slug).thanks;
    const live = state.approved;
    const progress = state.doneNow && event.prompts?.length ? { done: state.doneNow.filter((p) => event.prompts.includes(p)).length, n: event.prompts.length } : null;
    const from = state.name;
    const share = feature(event, "share");
    const heroUrl = mine ? URL.createObjectURL(mine) : "";
    const hero = isCard ? h("div", { class: `wishprev tilt tone-${state.tone}` }, h("div", { class: "wishin" }, h("span", { class: "orn", "aria-hidden": "true" }, "“"), h("p", {}, state.message), h("i", { class: "wr" }), h("b", {}, from || t("Tetamu"))))
      : isClip ? h("div", { class: "print dark tilt" }, h("video", { src: heroUrl, muted: true, loop: true, autoplay: true, playsinline: true }))
      : type === "voice" ? h("div", { class: "print dark tilt voicecard" }, icon("mic"))
      : heroUrl ? h("div", { class: "print tilt" }, h("img", { src: heroUrl, alt: "" })) : null;
    state.blob = null; state.message = ""; state.consent = false; state.prompt = ""; state.stickers = []; state.captions = ""; state.doneNow = null;
    const saveRaw = async () => {
      if (card) return shareOrSave(await messageCard(card), "ucapan.jpg", hashtagLine);
      if (mine) return shareOrSave(mine, isClip ? `kenangan.${clipExt(mine)}` : "kenangan.jpg", hashtagLine);
    };
    set(
      h("div", { class: "sent" },
        h("div", { class: "herowrap" }, hero, h("img", { class: "stamp", src: "/brand/seal-w.png", alt: "" })),
        h("div", { class: "sent-text" }, h("h1", {}, from ? t("Terima kasih, {name}", { name: from }) : t("Terima kasih!")), h("p", {}, live ? t("Kenangan anda kini di dinding.") : t("Kenangan anda telah dihantar. Ia akan muncul di dinding selepas diluluskan oleh pengantin."))),
        progress ? h("p", { class: `badge${progress.done === progress.n ? " seal" : ""}` }, h("b", {}, `${progress.done} / ${progress.n}`), progress.done === progress.n ? t("Juara Cabaran · lencana anda sudah dimeterai") : t("Cabaran selesai")) : null,
        thanks ? h("p", { class: "thanks" }, `“${thanks}”`, h("span", {}, ` · ${names}`)) : null),
      h("div", { class: "sent-actions" },
        share && (card || (mine && !isClip) || clipStory) ? h("button", { class: "btn primary", onclick: async (e) => {
          const btn = e.currentTarget; btn.disabled = true;
          try {
            if (clipStory) {
              if (!canStoryVideo()) await shareOrSave(clipStory.clip, `kenangan.${clipExt(clipStory.clip)}`, hashtagLine);
              else {
                const out = await storyVideo({ event, clip: clipStory.clip, type: clipStory.type, from, captions: clipStory.captions, onProgress: ({ at, total }) => (btn.lastChild.textContent = t("Menyediakan video Story… {at}/{total} saat", { at: Math.floor(at), total: Math.ceil(total) })) });
                await shareOrSave(out.blob, `story.${out.ext}`, hashtagLine);
              }
            } else await shareOrSave(await storyCard({ event, image: card ? await messageCard(card) : mine, from }), "story.jpg", hashtagLine);
          } catch (err) { console.error(err); toast(t("Kad Story tidak dapat disediakan.")); }
          btn.disabled = false; btn.lastChild.textContent = t("Kongsi ke Story");
        } }, icon("share"), t("Kongsi ke Story")) : null,
        h("div", { class: "pair" },
          share && (card || mine) ? h("button", { class: "btn light", onclick: saveRaw }, icon("download"), t("Simpan")) : null,
          h("button", { class: "btn light", onclick: choose }, icon("plus"), t("Tambah lagi"))),
        h("a", { class: "link center", href: `/${slug}/wall`, onclick: (e) => { e.preventDefault(); go(`/${slug}/wall`); } }, t("Lihat dinding kenangan")))
    );
  }

  choose();
  return root;
}
