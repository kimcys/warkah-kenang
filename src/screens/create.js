import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { polaroid, strip, themed, shrink, decorate, looks, stickerOptions, messageCard, storyCard, cardToneOptions } from "../lib/frames.js";
import { feature } from "../lib/events.js";
import { shareOrSave } from "../lib/share.js";
import { startRecording, captureBoomerang, supportsRecording, clipExt } from "../lib/media.js";
import { runCountdown } from "../lib/countdown.js";
import { t, langSwitch } from "../lib/i18n.js";
import { doneHere, markDone } from "../lib/challenges.js";
import { listen } from "../lib/captions.js";
import { storyVideo, canStoryVideo } from "../lib/story-video.js";

// Create flow:  1 choose (camera / upload / message / voice)  2 shoot or pick  3 frame  4 message + consent  5 sent
export function create({ event, slug, go, mount, rerender }) {
  const root = h("main", { class: "page flow" });
  const rememberedName = (() => { try { return localStorage.getItem("kenang-name") || ""; } catch { return ""; } })();
  const state = { photos: [], frame: "polaroid", name: rememberedName, message: "", consent: false, voice: null, facing: "user", timer: 0, group: false, tone: "cream", look: "none", stickers: [], onPhoto: false, prompt: "" };
  // does a memory go straight to the wall? (the couple's setting; the rules enforce it again)
  const autoApproved = (type) => { const mode = getStore().getSettings?.(slug).autoApprove; return mode === "all" || (mode === "text" && type === "message"); };
  const LOOK_CSS = { none: "none", warm: "sepia(0.25) saturate(1.2) brightness(1.04)", bw: "grayscale(1) contrast(1.1)", film: "contrast(0.92) sepia(0.18) saturate(0.9)" };
  const toggleOn = (e) => { [...e.currentTarget.parentNode.children].forEach((b) => b.classList.remove("on")); e.currentTarget.classList.add("on"); };
  let stream = null;
  let recorder = null;
  const stop = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; };
  mount(() => { stop(); recorder?.state === "recording" && recorder.stop(); });

  const header = (title, back) => h("header", { class: "bar" },
    h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: back }, icon("back")),
    h("h1", { class: "serif" }, title));
  const set = (...nodes) => root.replaceChildren(...nodes.filter(Boolean));

  /* ---------- 1. choose ---------- */
  function choose() {
    stop(); state.photos = []; state.voice = null; state.captions = "";
    const tile = (ico, title, sub, fn) => h("button", { class: "tile", onclick: fn }, icon(ico), h("strong", {}, title), h("span", {}, sub));
    const done = doneHere(slug);
    const prompts = feature(event, "prompts") && event.prompts?.length
      ? h("section", { class: "prompts" },
          h("p", { class: "muted" }, `${t("Cabaran (pilihan)")}${done.length ? ` · ${t("{done}/{n} cabaran", { done: done.length, n: event.prompts.length })}` : ""}`),
          h("div", { class: "chips left" }, event.prompts.map((text) =>
            h("button", { class: state.prompt === text ? "on" : "", onclick: (e) => { const on = state.prompt !== text; state.prompt = on ? text : ""; [...e.currentTarget.parentNode.children].forEach((b) => b.classList.remove("on")); on && e.currentTarget.classList.add("on"); } }, `${done.includes(text) ? "✓ " : ""}${text}`))))
      : null;
    set(
      header(t("Cipta Kenangan"), () => go(`/${slug}`)),
      h("div", { class: "lang-row" }, langSwitch(rerender)),
      prompts,
      h("div", { class: "tiles" },
        tile("camera", t("Swafoto"), t("Ambil gambar dengan kamera"), () => camera()),
        tile("images", t("Muat naik"), t("Pilih dari galeri telefon"), () => pick()),
        tile("chat", t("Ucapan"), t("Tulis ucapan untuk pengantin"), () => { state.type = "message"; compose(); }),
        tile("mic", t("Nota suara"), t("Rakam suara (maks {n} saat)", { n: event.voiceMaxSeconds }), () => voice()),
        ...(feature(event, "video") ? [
          tile("video", t("Video"), t("Mesej video (maks {n} saat)", { n: event.videoMaxSeconds || 15 }), () => clipCamera("video")),
          tile("loop", t("Boomerang"), t("Klip pendek ulang-alik"), () => clipCamera("boomerang"))
        ] : [])
      )
    );
  }

  /* ---------- 2a. camera ---------- */
  // The frame is picked here, before the shot, and drawn over the live view (matte, border, caption) so the guest sees
  // what they will get. Group mode: longer timer, a beep and a spoken count, and a "make room" hint.
  async function camera() {
    state.type = state.frame.startsWith("strip") ? "strip" : "photo";
    state.stripCount = state.type === "strip" ? (state.stripCount === 3 && feature(event, "strip3") ? 3 : 2) : 1;
    state.photos = [];
    const video = h("video", { class: "cam", autoplay: true, playsinline: true, muted: true });
    const count = h("div", { class: "countdown", hidden: true });
    const overlay = h("div", { class: "frame-ov" });
    const hint = h("div", { class: "cam-hint", hidden: true });
    const info = h("p", { class: "muted center" }, "");
    const shots = h("p", { class: "muted center" }, "");
    let busy = false;
    const start = async () => {
      stop();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: state.facing, width: { ideal: 1600 } }, audio: false });
        video.srcObject = stream;
        video.style.transform = state.facing === "user" ? "scaleX(-1)" : "none";
        info.textContent = "";
      } catch {
        info.textContent = t("Kamera tidak dapat dibuka. Sila benarkan akses kamera, atau guna Muat naik.");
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
    const lookChips = feature(event, "filters")
      ? h("div", { class: "chips" }, looks().map(([k, label]) =>
          h("button", { class: state.look === k ? "on" : "", onclick: (e) => { state.look = k; video.style.filter = LOOK_CSS[k]; toggleOn(e); } }, label)))
      : null;

    const names = `${event.couple.first} & ${event.couple.second}`;
    const drawOverlay = () => {
      const f = state.frame;
      overlay.className = `frame-ov ${f}`;
      if (f === "polaroid") overlay.replaceChildren(h("span", {}, names));
      else if (f === "themed") overlay.replaceChildren(h("span", {}, `${names} · ${event.dateLabel}`));
      else overlay.replaceChildren(h("span", {}, t("Gambar {i} / {n}", { i: Math.min(state.photos.length + 1, state.stripCount), n: state.stripCount })));
    };
    const FRAMES = [["polaroid", "Polaroid"], ["themed", t("Tema majlis")], ["strip-cream", t("Strip krim")], ["strip-sage", t("Strip hijau")]];
    const countChips = h("div", { class: "chips" });
    const drawCountChips = () => {
      const isStrip = state.frame.startsWith("strip");
      countChips.hidden = !isStrip;
      countChips.replaceChildren(...[2, ...(feature(event, "strip3") ? [3] : [])].map((n) =>
        h("button", { class: state.stripCount === n ? "on" : "", onclick: () => { state.stripCount = n; state.photos = []; shots.textContent = ""; drawCountChips(); drawOverlay(); } }, t("{n} gambar", { n }))));
    };
    const frameChips = h("div", { class: "chips" }, FRAMES.map(([k, label]) =>
      h("button", { class: state.frame === k ? "on" : "", onclick: (e) => {
        state.frame = k; state.photos = []; shots.textContent = "";
        state.type = k.startsWith("strip") ? "strip" : "photo";
        state.stripCount = state.type === "strip" ? Math.max(2, state.stripCount) : 1;
        toggleOn(e); drawCountChips(); drawOverlay();
      } }, label)));

    const timerChips = h("div", { class: "chips" });
    const drawTimers = () => timerChips.replaceChildren(...[["Off", 0], ["3s", 3], ["5s", 5], ["10s", 10]].map(([label, v]) =>
      h("button", { class: state.timer === v ? "on" : "", onclick: () => { state.timer = v; drawTimers(); } }, label)));
    const showGroupHint = () => { hint.hidden = !state.group; hint.textContent = t("Beri ruang — rapatkan semua dalam bingkai"); };
    const groupBtn = h("button", { class: `chip-toggle${state.group ? " on" : ""}`, "aria-pressed": String(state.group), onclick: () => {
      state.group = !state.group;
      if (state.group && state.timer < 5) state.timer = 10;
      groupBtn.classList.toggle("on", state.group); groupBtn.setAttribute("aria-pressed", String(state.group));
      drawTimers(); showGroupHint();
    } }, t("Mod kumpulan"));

    const shoot = async () => {
      if (!stream || busy) return;
      busy = true;
      try {
        if (state.timer) {
          await runCountdown(state.timer, count, {
            loud: state.group,
            onTick: (s) => { if (state.group) { hint.hidden = false; hint.textContent = s === 0 ? "" : s <= 3 ? t("Senyum! 📸") : t("Beri ruang — rapatkan semua dalam bingkai"); } }
          });
        }
        state.photos.push(grab());
        const need = state.type === "strip" ? state.stripCount : 1;
        if (state.photos.length >= need) { stop(); frameStep(); return; }
        shots.textContent = t("Gambar {i} / {n} diambil", { i: state.photos.length, n: need });
        drawOverlay();
      } finally { busy = false; showGroupHint(); }
    };
    set(
      header(t("Swafoto"), choose),
      h("div", { class: "camwrap" }, video, overlay, hint, count),
      info, shots,
      h("div", { class: "camtools" },
        h("button", { class: "iconbtn", "aria-label": t("Tukar kamera"), onclick: () => { state.facing = state.facing === "user" ? "environment" : "user"; start(); } }, icon("flip")),
        h("button", { class: "shutter", "aria-label": t("Ambil gambar"), onclick: shoot }),
        h("span", {}, groupBtn)
      ),
      timerChips,
      h("p", { class: "muted center small-label" }, t("Bingkai")),
      frameChips, countChips,
      lookChips
    );
    drawTimers(); drawOverlay(); drawCountChips(); showGroupHint();
    start();
  }

  /* ---------- 2b. upload ---------- */
  function pick() {
    const input = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
    input.addEventListener("change", async () => {
      const files = [...input.files].slice(0, feature(event, "strip3") ? 3 : 2);
      if (!files.length) return;
      state.photos = await Promise.all(files.map((f) => shrink(URL.createObjectURL(f)).then((r) => r.url)));
      state.type = state.photos.length > 1 ? "strip" : "photo";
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
    const draw = () => (drawing = drawing.then(async () => {
      const from = state.onPhoto ? state.name.trim() : "";
      const looked = await Promise.all(state.photos.map((p) => decorate(p, { look: state.look, stickers: state.stickers, event })));
      const tone = state.frame === "strip-sage" ? "sage" : "cream";
      const blob = state.photos.length > 1 || state.frame.startsWith("strip")
        ? await strip({ photos: looked, event, tone, from })
        : state.frame === "themed"
          ? await themed({ photo: looked[0], event, from })
          : await polaroid({ photo: looked[0], event, caption: state.message, from });
      state.blob = blob;
      preview.replaceChildren(h("img", { src: URL.createObjectURL(blob), alt: t("Pratonton bingkai") }));
    }));
    const frames = state.photos.length > 1
      ? [["strip-cream", t("Strip krim")], ["strip-sage", t("Strip hijau")]]
      : [["polaroid", "Polaroid"], ["themed", t("Tema majlis")], ["strip-cream", t("Strip krim")]];
    if (!frames.some(([k]) => k === state.frame)) state.frame = frames[0][0];
    const chips = h("div", { class: "chips" }, frames.map(([k, label]) =>
      h("button", { class: k === state.frame ? "on" : "", onclick: (e) => { state.frame = k; toggleOn(e); draw(); } }, label)));
    const lookChips = feature(event, "filters")
      ? h("div", { class: "chips" }, looks().map(([k, label]) =>
          h("button", { class: state.look === k ? "on" : "", onclick: (e) => { state.look = k; toggleOn(e); draw(); } }, label)))
      : null;
    const stickers = feature(event, "stickers")
      ? h("div", { class: "chips" }, stickerOptions(event).map(([k, text]) =>
          h("button", { class: state.stickers.includes(k) ? "on" : "", onclick: (e) => {
            state.stickers = state.stickers.includes(k) ? state.stickers.filter((x) => x !== k) : [...state.stickers, k];
            e.currentTarget.classList.toggle("on"); draw();
          } }, text)))
      : null;
    const nameField = feature(event, "nameOnPhoto")
      ? h("label", { class: "consent" },
          h("input", { type: "checkbox", checked: state.onPhoto, onchange: (e) => { state.onPhoto = e.target.checked; nameInput.hidden = !state.onPhoto; draw(); } }),
          h("span", {}, t("Letak nama saya pada gambar")))
      : null;
    const nameInput = h("input", { type: "text", class: "inline-name", maxlength: 40, placeholder: t("Nama anda"), value: state.name, hidden: !state.onPhoto });
    nameInput.addEventListener("change", () => { state.name = nameInput.value; draw(); });
    set(
      header(t("Pilih bingkai"), choose), preview, chips, lookChips, stickers, nameField, nameInput,
      h("button", { class: "btn primary", onclick: () => { state.name = nameInput.value || state.name; state.type = state.photos.length > 1 || state.frame.startsWith("strip") ? "strip" : "photo"; compose(); } }, t("Seterusnya"))
    );
    await draw();
  }

  /* ---------- video message + boomerang ---------- */
  async function clipCamera(kind) {
    state.type = kind;
    const max = event.videoMaxSeconds || 15;
    const video = h("video", { class: "cam", autoplay: true, playsinline: true, muted: true });
    const count = h("div", { class: "countdown", hidden: true });
    const info = h("p", { class: "muted center" }, supportsRecording() ? "" : t("Pelayar ini tidak menyokong rakaman video. Cuba Chrome atau Safari terkini."));
    const clock = h("p", { class: "timer small" }, kind === "video" ? `0:00 / 0:${String(max).padStart(2, "0")}` : t("Tekan untuk rakam ±1.5 saat"));
    let rec = null;
    const shutter = h("button", { class: "shutter", "aria-label": kind === "video" ? t("Mula rakam") : t("Ambil boomerang") });
    const start = async () => {
      stop();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: state.facing, width: { ideal: 1280 } }, audio: kind === "video" });
        video.srcObject = stream;
        video.style.transform = state.facing === "user" ? "scaleX(-1)" : "none";
      } catch { info.textContent = t("Kamera tidak dapat dibuka. Sila benarkan akses kamera dan mikrofon."); }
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
        } catch (err) { console.error(err); info.textContent = t("Boomerang tidak dapat disediakan pada pelayar ini."); shutter.disabled = false; clock.textContent = ""; }
      }
    });
    const timers = h("div", { class: "chips" }, [["Off", 0], ["3s", 3], ["5s", 5]].map(([label, v]) =>
      h("button", { class: state.timer === v ? "on" : "", onclick: (e) => { state.timer = v; toggleOn(e); } }, label)));
    set(
      header(kind === "video" ? t("Video") : t("Boomerang"), () => { rec?.stop(); choose(); }),
      h("div", { class: "camwrap" }, video, count),
      info, clock,
      h("div", { class: "camtools" },
        h("button", { class: "iconbtn", "aria-label": t("Tukar kamera"), onclick: () => { state.facing = state.facing === "user" ? "environment" : "user"; start(); } }, icon("flip")),
        shutter, timers)
    );
    start();
  }

  function clipPreview() {
    const url = URL.createObjectURL(state.blob);
    const player = state.type === "boomerang"
      ? h("video", { class: "clip", src: url, autoplay: true, loop: true, muted: true, playsinline: true })
      : h("video", { class: "clip", src: url, controls: true, playsinline: true });
    const size = (state.blob.size / 1048576).toFixed(1);
    set(
      header(state.type === "video" ? t("Pratonton video") : t("Pratonton boomerang"), () => clipCamera(state.type)),
      h("div", { class: "preview" }, player),
      h("p", { class: "muted center" }, `${size} MB`),
      h("button", { class: "btn light", onclick: () => clipCamera(state.type) }, t("Rakam semula")),
      h("button", { class: "btn primary", onclick: compose }, t("Seterusnya"))
    );
    player.play?.().catch(() => {});
  }

  /* ---------- voice ---------- */
  function voice() {
    state.type = "voice";
    const max = event.voiceMaxSeconds;
    const timer = h("p", { class: "timer" }, `0:00 / ${Math.floor(max / 60)}:${String(max % 60).padStart(2, "0")}`);
    const player = h("audio", { controls: true, hidden: true });
    const btn = h("button", { class: "btn primary" }, icon("mic"), t("Mula rakam"));
    let started = 0;
    let tick;
    btn.addEventListener("click", async () => {
      if (recorder?.state === "recording") { recorder.stop(); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch { toast(t("Mikrofon tidak dapat dibuka. Sila benarkan akses.")); return; }
      const chunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.onstop = () => {
        clearInterval(tick); stop();
        state.blob = new Blob(chunks, { type: recorder.mimeType || "audio/mp4" });
        state.voiceSeconds = Math.round((Date.now() - started) / 1000);
        player.src = URL.createObjectURL(state.blob); player.hidden = false;
        btn.replaceChildren(icon("mic"), t("Rakam semula")); next.hidden = false;
      };
      recorder.start();
      started = Date.now();
      btn.replaceChildren(icon("stop"), t("Berhenti"));
      tick = setInterval(() => {
        const s = Math.round((Date.now() - started) / 1000);
        timer.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} / ${Math.floor(max / 60)}:${String(max % 60).padStart(2, "0")}`;
        if (s >= max) recorder.stop();
      }, 250);
    });
    const next = h("button", { class: "btn primary", hidden: true, onclick: compose }, t("Seterusnya"));
    set(header(t("Nota suara"), choose), h("div", { class: "voice" }, timer, btn, player), next);
  }

  /* ---------- 4. message + consent ---------- */
  function compose() {
    const isCard = state.type === "message";
    const name = h("input", { type: "text", maxlength: 60, placeholder: t("Nama anda"), autocomplete: "name", value: state.name });
    const msg = h("textarea", { maxlength: 400, rows: 4, placeholder: isCard ? (state.prompt || t("Tulis ucapan anda…")) : t("Ucapan (pilihan)") }, state.message);
    const isVideo = state.type === "video";
    const captions = h("textarea", { maxlength: 600, rows: 3, placeholder: t("Taip sari kata supaya saudara yang kurang mendengar dapat mengikuti.") }, state.captions || "");
    const consent = h("input", { type: "checkbox", checked: state.consent });
    const send = h("button", { class: "btn primary", disabled: true }, t("Hantar"));
    const check = () => { send.disabled = !(consent.checked && name.value.trim() && (!isCard || msg.value.trim())); };

    // a written wish is shown as a card: the guest picks the colour and sees it as it will look on the wall
    const cardText = h("p", { class: "msg serif" });
    const cardFrom = h("p", { class: "from" });
    const card = h("article", { class: "memory message card-preview" }, h("span", { class: "orn", "aria-hidden": "true" }, "❝"), cardText, cardFrom);
    const drawCard = () => {
      card.className = `memory message card-preview tone-${state.tone}`;
      cardText.textContent = `“${msg.value.trim() || t("Ucapan anda akan kelihatan di sini")}”`;
      cardFrom.textContent = `— ${name.value.trim() || t("Tetamu")}`;
    };
    const tones = h("div", { class: "chips" }, cardToneOptions().map(([k, label]) =>
      h("button", { class: state.tone === k ? "on" : "", onclick: (e) => { state.tone = k; toggleOn(e); drawCard(); } }, label)));

    [name, msg, consent].forEach((el) => el.addEventListener("input", check));
    [name, msg].forEach((el) => el.addEventListener("input", drawCard));
    consent.addEventListener("change", check);
    send.addEventListener("click", async () => {
      send.disabled = true; send.textContent = t("Menghantar…");
      try {
        state.name = name.value.trim(); state.message = msg.value.trim(); state.captions = isVideo ? captions.value.trim() : "";
        try { localStorage.setItem("kenang-name", state.name); } catch { /* private mode */ }
        const frame = state.type === "photo" || state.type === "strip" ? state.frame : isCard ? state.tone : "";
        await getStore().addMemory(slug, { type: state.type, name: state.name, message: state.message, frame, prompt: state.prompt, captions: state.captions }, state.blob || null);
        state.doneNow = state.prompt ? markDone(slug, state.prompt) : null;
        state.lastBlob = state.type === "photo" || state.type === "strip" || state.type === "video" || state.type === "boomerang" ? state.blob : null;
        state.approved = autoApproved(state.type);
        sent();
      } catch (err) {
        console.error(err); toast(err.status === 429 ? t("Terlalu ramai menghantar serentak. Sila cuba lagi selepas seminit.") : t("Maaf, tidak dapat menghantar. Cuba lagi.")); send.disabled = false; send.textContent = t("Hantar");
      }
    });
    const back = isCard ? choose : state.type === "voice" ? voice : state.type === "video" || state.type === "boomerang" ? clipPreview : frameStep;
    set(
      header(t("Hantar kenangan"), back),
      isCard ? card : null,
      isCard ? h("p", { class: "muted center small-label" }, t("Gaya kad")) : null,
      isCard ? tones : null,
      state.blob && (state.type === "video" || state.type === "boomerang")
        ? h("video", { class: "thumb", src: URL.createObjectURL(state.blob), muted: true, loop: true, autoplay: true, playsinline: true })
        : state.blob && !isCard && state.type !== "voice" ? h("img", { class: "thumb", src: URL.createObjectURL(state.blob), alt: "" }) : null,
      state.prompt ? h("p", { class: "prompt-note" }, t("Cabaran: {prompt}", { prompt: state.prompt })) : null,
      h("label", { class: "field" }, t("Nama"), name),
      h("label", { class: "field" }, isCard ? t("Ucapan") : t("Ucapan (pilihan)"), msg),
      isVideo ? h("label", { class: "field" }, t("Sari kata (boleh diedit)"), captions) : null,
      h("label", { class: "consent" }, consent, h("span", {}, autoApproved(state.type)
        ? t("Saya bersetuju kenangan ini dipaparkan di dinding kenangan. Saya tidak akan memuat naik gambar yang tidak sesuai.")
        : t("Saya bersetuju kenangan ini dipaparkan di dinding kenangan selepas diluluskan oleh pasangan. Saya tidak akan memuat naik gambar yang tidak sesuai."))),
      send
    );
    drawCard();
    check();
  }

  /* ---------- 5. sent ---------- */
  function sent() {
    stop();
    const mine = state.lastBlob;
    const wasCard = state.type === "message";
    const card = wasCard ? { event, name: state.name, message: state.message, tone: state.tone } : null;
    const thanks = getStore().getSettings?.(slug).thanks;
    const live = state.approved;
    const clipStory = mine && (state.type === "video" || state.type === "boomerang") ? { clip: mine, type: state.type, captions: state.captions } : null;
    const progress = state.doneNow && event.prompts?.length ? { done: state.doneNow.filter((p) => event.prompts.includes(p)).length, n: event.prompts.length } : null;
    const from = state.name;
    state.blob = null; state.message = ""; state.consent = false; state.prompt = ""; state.stickers = []; state.captions = ""; state.doneNow = null;
    set(
      h("div", { class: "sent" }, h("span", { class: "tick" }, icon("check")),
        h("h1", { class: "serif" }, t("Terima kasih!")),
        h("p", {}, live ? t("Kenangan anda telah dihantar dan kini ada di dinding.") : t("Kenangan anda telah dihantar. Ia akan muncul di dinding selepas diluluskan oleh pasangan.")),
        thanks ? h("p", { class: "thanks serif" }, `“${thanks}”`) : null,
        progress ? h("p", { class: `badge${progress.done === progress.n ? " gold" : ""}` }, progress.done === progress.n ? `🏅 ${t("Tahniah! Anda dapat lencana Juara Cabaran.")}` : t("Cabaran selesai: {done}/{n}", progress)) : null,
        clipStory && feature(event, "share") ? storyVideoButton({ event, from, ...clipStory }) : null,
        mine && !mine.type.startsWith("video/") && feature(event, "share") ? h("button", { class: "btn light", onclick: async () => shareOrSave(await storyCard({ event, image: mine, from }), "story.jpg", event.hashtag || "") }, icon("download"), t("Kongsi ke Story")) : null,
        card && feature(event, "share") ? h("button", { class: "btn light", onclick: async () => shareOrSave(await storyCard({ event, image: await messageCard(card), from }), "story.jpg", event.hashtag || "") }, icon("download"), t("Kongsi ke Story")) : null,
        mine && feature(event, "share") ? h("button", { class: "btn light", onclick: () => shareOrSave(mine, mine.type.startsWith("video/") ? `kenangan.${clipExt(mine)}` : "kenangan.jpg", `${event.couple.first} & ${event.couple.second} ${event.hashtag || ""}`.trim()) }, icon("download"), mine.type.startsWith("video/") ? t("Simpan / kongsi klip") : t("Simpan / kongsi gambar")) : null,
        card && feature(event, "share") ? h("button", { class: "btn light", onclick: async () => shareOrSave(await messageCard(card), "ucapan.jpg", `${event.couple.first} & ${event.couple.second} ${event.hashtag || ""}`.trim()) }, icon("download"), t("Simpan kad ucapan")) : null,
        h("button", { class: "btn primary", onclick: choose }, t("Tambah lagi")),
        h("button", { class: "btn light", onclick: () => go(`/${slug}/wall`) }, t("Lihat dinding")))
    );
  }

  choose();
  return root;

  // "Kongsi ke Story" for a clip: renders the 9:16 version (about as long as the clip) and opens the share sheet; if the
  // browser cannot record, the plain clip is shared instead.
  function storyVideoButton({ event, from, clip, type, captions }) {
    const label = t("Kongsi ke Story");
    const btn = h("button", { class: "btn light", onclick: async () => {
      btn.disabled = true;
      try {
        if (!canStoryVideo()) { await shareOrSave(clip, `kenangan.${clipExt(clip)}`, event.hashtag || ""); }
        else {
          const out = await storyVideo({ event, clip, type, from, captions, onProgress: ({ at, total }) => (btn.lastChild.textContent = t("Menyediakan video Story… {at}/{total} saat", { at: Math.floor(at), total: Math.ceil(total) })) });
          await shareOrSave(out.blob, `story.${out.ext}`, event.hashtag || "");
        }
      } catch (err) { console.error(err); toast(t("Kad Story tidak dapat disediakan.")); }
      btn.disabled = false; btn.lastChild.textContent = label;
    } }, icon("download"), label);
    return btn;
  }
}
