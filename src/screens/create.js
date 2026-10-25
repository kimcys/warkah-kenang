import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { polaroid, strip, themed, shrink, decorate, LOOKS, stickerOptions } from "../lib/frames.js";
import { feature } from "../lib/events.js";
import { shareOrSave } from "../lib/share.js";
import { startRecording, captureBoomerang, supportsRecording, clipExt } from "../lib/media.js";

// Create flow:  1 choose (camera / upload / message / voice)  2 shoot or pick  3 frame  4 message + consent  5 sent
export function create({ event, slug, go, mount }) {
  const root = h("main", { class: "page flow" });
  const state = { photos: [], frame: "polaroid", name: "", message: "", consent: false, voice: null, facing: "user", timer: 0, look: "none", stickers: [], onPhoto: false, prompt: "" };
  const LOOK_CSS = { none: "none", warm: "sepia(0.25) saturate(1.2) brightness(1.04)", bw: "grayscale(1) contrast(1.1)", film: "contrast(0.92) sepia(0.18) saturate(0.9)" };
  const toggleOn = (e) => { [...e.currentTarget.parentNode.children].forEach((b) => b.classList.remove("on")); e.currentTarget.classList.add("on"); };
  let stream = null;
  let recorder = null;
  const stop = () => { stream?.getTracks().forEach((t) => t.stop()); stream = null; };
  mount(() => { stop(); recorder?.state === "recording" && recorder.stop(); });

  const header = (title, back) => h("header", { class: "bar" },
    h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: back }, icon("back")),
    h("h1", { class: "serif" }, title));
  const set = (...nodes) => root.replaceChildren(...nodes.filter(Boolean));

  /* ---------- 1. choose ---------- */
  function choose() {
    stop(); state.photos = []; state.voice = null;
    const tile = (ico, title, sub, fn) => h("button", { class: "tile", onclick: fn }, icon(ico), h("strong", {}, title), h("span", {}, sub));
    const prompts = feature(event, "prompts") && event.prompts?.length
      ? h("section", { class: "prompts" },
          h("p", { class: "muted" }, "Cabaran (pilihan)"),
          h("div", { class: "chips left" }, event.prompts.map((text) =>
            h("button", { class: state.prompt === text ? "on" : "", onclick: (e) => { const on = state.prompt !== text; state.prompt = on ? text : ""; [...e.currentTarget.parentNode.children].forEach((b) => b.classList.remove("on")); on && e.currentTarget.classList.add("on"); } }, text))))
      : null;
    set(
      header("Cipta Kenangan", () => go(`/${slug}`)),
      prompts,
      h("div", { class: "tiles" },
        tile("camera", "Swafoto", "Ambil gambar dengan kamera", () => camera()),
        tile("images", "Muat naik", "Pilih dari galeri telefon", () => pick()),
        tile("chat", "Ucapan", "Tulis ucapan untuk pengantin", () => { state.type = "message"; compose(); }),
        tile("mic", "Nota suara", `Rakam suara (maks ${event.voiceMaxSeconds} saat)`, () => voice()),
        ...(feature(event, "video") ? [
          tile("video", "Video", `Mesej video (maks ${event.videoMaxSeconds || 15} saat)`, () => clipCamera("video")),
          tile("loop", "Boomerang", "Klip pendek ulang-alik", () => clipCamera("boomerang"))
        ] : [])
      )
    );
  }

  /* ---------- 2a. camera ---------- */
  async function camera() {
    state.type = state.type === "strip" ? "strip" : "photo";
    const video = h("video", { class: "cam", autoplay: true, playsinline: true, muted: true });
    const count = h("div", { class: "countdown", hidden: true });
    const info = h("p", { class: "muted center" }, "");
    const shots = h("p", { class: "muted center" }, "");
    const start = async () => {
      stop();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: state.facing, width: { ideal: 1600 } }, audio: false });
        video.srcObject = stream;
        video.style.transform = state.facing === "user" ? "scaleX(-1)" : "none";
        info.textContent = "";
      } catch {
        info.textContent = "Kamera tidak dapat dibuka. Sila benarkan akses kamera, atau guna Muat naik.";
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
    const looks = feature(event, "filters")
      ? h("div", { class: "chips" }, LOOKS.map(([k, label]) =>
          h("button", { class: state.look === k ? "on" : "", onclick: (e) => { state.look = k; video.style.filter = LOOK_CSS[k]; toggleOn(e); } }, label)))
      : null;
    const shoot = async () => {
      if (!stream) return;
      if (state.timer) {
        count.hidden = false;
        for (let s = state.timer; s > 0; s--) { count.textContent = s; await new Promise((r) => setTimeout(r, 1000)); }
        count.hidden = true;
      }
      state.photos.push(grab());
      const need = state.type === "strip" ? state.stripCount : 1;
      if (state.photos.length >= need) { stop(); frameStep(); } else { shots.textContent = `Gambar ${state.photos.length} / ${need} diambil`; }
    };
    const timers = h("div", { class: "chips" }, [["Off", 0], ["3s", 3], ["5s", 5]].map(([label, v]) =>
      h("button", { class: state.timer === v ? "on" : "", onclick: (e) => { state.timer = v; [...e.currentTarget.parentNode.children].forEach((b) => b.classList.remove("on")); e.currentTarget.classList.add("on"); } }, label)));
    state.stripCount = state.type === "strip" ? (state.stripCount === 3 && feature(event, "strip3") ? 3 : 2) : 1;
    const modeList = [["1 gambar", "photo", 1], ["Strip 2", "strip", 2], ...(feature(event, "strip3") ? [["Strip 3", "strip", 3]] : [])];
    const modes = h("div", { class: "chips" }, modeList.map(([label, type, n]) =>
      h("button", { class: (type === "strip" ? state.type === "strip" && state.stripCount === n : state.type !== "strip") ? "on" : "", onclick: (e) => { state.type = type; state.stripCount = n; state.photos = []; shots.textContent = ""; [...e.currentTarget.parentNode.children].forEach((b) => b.classList.remove("on")); e.currentTarget.classList.add("on"); } }, label)));
    set(
      header("Swafoto", choose),
      h("div", { class: "camwrap" }, video, count),
      info, shots,
      h("div", { class: "camtools" },
        h("button", { class: "iconbtn", "aria-label": "Tukar kamera", onclick: () => { state.facing = state.facing === "user" ? "environment" : "user"; start(); } }, icon("flip")),
        h("button", { class: "shutter", "aria-label": "Ambil gambar", onclick: shoot }),
        timers
      ),
      modes,
      looks
    );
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
      preview.replaceChildren(h("img", { src: URL.createObjectURL(blob), alt: "Pratonton bingkai" }));
    }));
    const frames = state.photos.length > 1
      ? [["strip-cream", "Strip krim"], ["strip-sage", "Strip hijau"]]
      : [["polaroid", "Polaroid"], ["themed", "Tema majlis"], ["strip-cream", "Strip krim"]];
    if (!frames.some(([k]) => k === state.frame)) state.frame = frames[0][0];
    const chips = h("div", { class: "chips" }, frames.map(([k, label]) =>
      h("button", { class: k === state.frame ? "on" : "", onclick: (e) => { state.frame = k; toggleOn(e); draw(); } }, label)));
    const looks = feature(event, "filters")
      ? h("div", { class: "chips" }, LOOKS.map(([k, label]) =>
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
          h("span", {}, "Letak nama saya pada gambar"))
      : null;
    const nameInput = h("input", { type: "text", class: "inline-name", maxlength: 40, placeholder: "Nama anda", value: state.name, hidden: !state.onPhoto });
    nameInput.addEventListener("change", () => { state.name = nameInput.value; draw(); });
    set(
      header("Pilih bingkai", choose), preview, chips, looks, stickers, nameField, nameInput,
      h("button", { class: "btn primary", onclick: () => { state.name = nameInput.value || state.name; state.type = state.photos.length > 1 || state.frame.startsWith("strip") ? "strip" : "photo"; compose(); } }, "Seterusnya")
    );
    await draw();
  }

  /* ---------- video message + boomerang ---------- */
  async function clipCamera(kind) {
    state.type = kind;
    const max = event.videoMaxSeconds || 15;
    const video = h("video", { class: "cam", autoplay: true, playsinline: true, muted: true });
    const count = h("div", { class: "countdown", hidden: true });
    const info = h("p", { class: "muted center" }, supportsRecording() ? "" : "Pelayar ini tidak menyokong rakaman video. Cuba Chrome atau Safari terkini.");
    const clock = h("p", { class: "timer small" }, kind === "video" ? `0:00 / 0:${String(max).padStart(2, "0")}` : "Tekan untuk rakam ±1.5 saat");
    let rec = null;
    const shutter = h("button", { class: "shutter", "aria-label": kind === "video" ? "Mula rakam" : "Ambil boomerang" });
    const start = async () => {
      stop();
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: state.facing, width: { ideal: 1280 } }, audio: kind === "video" });
        video.srcObject = stream;
        video.style.transform = state.facing === "user" ? "scaleX(-1)" : "none";
      } catch { info.textContent = "Kamera tidak dapat dibuka. Sila benarkan akses kamera dan mikrofon."; }
    };
    const countdown = async () => {
      if (!state.timer) return;
      count.hidden = false;
      for (let s = state.timer; s > 0; s--) { count.textContent = s; await new Promise((r) => setTimeout(r, 1000)); }
      count.hidden = true;
    };
    shutter.addEventListener("click", async () => {
      if (!stream) return;
      if (kind === "video") {
        if (rec) { rec.stop(); return; }
        await countdown();
        rec = startRecording(stream, { maxSeconds: max, onTick: (s) => (clock.textContent = `0:${String(Math.floor(s)).padStart(2, "0")} / 0:${String(max).padStart(2, "0")}`) });
        shutter.classList.add("recording");
        const { blob } = await rec.done;
        rec = null; stop();
        state.blob = blob;
        clipPreview();
      } else {
        shutter.disabled = true;
        await countdown();
        clock.textContent = "Merakam…";
        try {
          state.blob = await captureBoomerang(video, { mirror: state.facing === "user", onStage: (s) => (clock.textContent = s === "capture" ? "Merakam…" : "Menyediakan klip…") });
          stop();
          clipPreview();
        } catch (err) { console.error(err); info.textContent = "Boomerang tidak dapat disediakan pada pelayar ini."; shutter.disabled = false; clock.textContent = ""; }
      }
    });
    const timers = h("div", { class: "chips" }, [["Off", 0], ["3s", 3], ["5s", 5]].map(([label, v]) =>
      h("button", { class: state.timer === v ? "on" : "", onclick: (e) => { state.timer = v; toggleOn(e); } }, label)));
    set(
      header(kind === "video" ? "Video" : "Boomerang", () => { rec?.stop(); choose(); }),
      h("div", { class: "camwrap" }, video, count),
      info, clock,
      h("div", { class: "camtools" },
        h("button", { class: "iconbtn", "aria-label": "Tukar kamera", onclick: () => { state.facing = state.facing === "user" ? "environment" : "user"; start(); } }, icon("flip")),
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
      header(state.type === "video" ? "Pratonton video" : "Pratonton boomerang", () => clipCamera(state.type)),
      h("div", { class: "preview" }, player),
      h("p", { class: "muted center" }, `${size} MB`),
      h("button", { class: "btn light", onclick: () => clipCamera(state.type) }, "Rakam semula"),
      h("button", { class: "btn primary", onclick: compose }, "Seterusnya")
    );
    player.play?.().catch(() => {});
  }

  /* ---------- voice ---------- */
  function voice() {
    state.type = "voice";
    const max = event.voiceMaxSeconds;
    const timer = h("p", { class: "timer" }, `0:00 / ${Math.floor(max / 60)}:${String(max % 60).padStart(2, "0")}`);
    const player = h("audio", { controls: true, hidden: true });
    const btn = h("button", { class: "btn primary" }, icon("mic"), "Mula rakam");
    let started = 0;
    let tick;
    btn.addEventListener("click", async () => {
      if (recorder?.state === "recording") { recorder.stop(); return; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch { toast("Mikrofon tidak dapat dibuka. Sila benarkan akses."); return; }
      const chunks = [];
      recorder = new MediaRecorder(stream);
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.onstop = () => {
        clearInterval(tick); stop();
        state.blob = new Blob(chunks, { type: recorder.mimeType || "audio/mp4" });
        state.voiceSeconds = Math.round((Date.now() - started) / 1000);
        player.src = URL.createObjectURL(state.blob); player.hidden = false;
        btn.replaceChildren(icon("mic"), "Rakam semula"); next.hidden = false;
      };
      recorder.start();
      started = Date.now();
      btn.replaceChildren(icon("stop"), "Berhenti");
      tick = setInterval(() => {
        const s = Math.round((Date.now() - started) / 1000);
        timer.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} / ${Math.floor(max / 60)}:${String(max % 60).padStart(2, "0")}`;
        if (s >= max) recorder.stop();
      }, 250);
    });
    const next = h("button", { class: "btn primary", hidden: true, onclick: compose }, "Seterusnya");
    set(header("Nota suara", choose), h("div", { class: "voice" }, timer, btn, player), next);
  }

  /* ---------- 4. message + consent ---------- */
  function compose() {
    const name = h("input", { type: "text", maxlength: 60, placeholder: "Nama anda", autocomplete: "name", value: state.name });
    const msg = h("textarea", { maxlength: 400, rows: 4, placeholder: state.type === "message" ? (state.prompt || "Tulis ucapan anda…") : "Ucapan (pilihan)" }, state.message);
    const consent = h("input", { type: "checkbox", checked: state.consent });
    const send = h("button", { class: "btn primary", disabled: true }, "Hantar");
    const check = () => { send.disabled = !(consent.checked && name.value.trim() && (state.type !== "message" || msg.value.trim())); };
    [name, msg, consent].forEach((el) => el.addEventListener("input", check));
    consent.addEventListener("change", check);
    send.addEventListener("click", async () => {
      send.disabled = true; send.textContent = "Menghantar…";
      try {
        await getStore().addMemory(slug, { type: state.type, name: name.value.trim(), message: msg.value.trim(), frame: state.type === "photo" || state.type === "strip" ? state.frame : "", prompt: state.prompt }, state.blob || null);
        state.lastBlob = state.type === "photo" || state.type === "strip" || state.type === "video" || state.type === "boomerang" ? state.blob : null;
        sent();
      } catch (err) {
        console.error(err); toast(err.status === 429 ? "Terlalu ramai menghantar serentak. Sila cuba lagi selepas seminit." : "Maaf, tidak dapat menghantar. Cuba lagi."); send.disabled = false; send.textContent = "Hantar";
      }
    });
    const back = state.type === "message" ? choose : state.type === "voice" ? voice : state.type === "video" || state.type === "boomerang" ? clipPreview : frameStep;
    set(
      header("Hantar kenangan", back),
      state.blob && (state.type === "video" || state.type === "boomerang")
        ? h("video", { class: "thumb", src: URL.createObjectURL(state.blob), muted: true, loop: true, autoplay: true, playsinline: true })
        : state.blob && state.type !== "message" && state.type !== "voice" ? h("img", { class: "thumb", src: URL.createObjectURL(state.blob), alt: "" }) : null,
      state.prompt ? h("p", { class: "prompt-note" }, `Cabaran: ${state.prompt}`) : null,
      h("label", { class: "field" }, "Nama", name),
      h("label", { class: "field" }, state.type === "message" ? "Ucapan" : "Ucapan (pilihan)", msg),
      h("label", { class: "consent" }, consent, h("span", {}, "Saya bersetuju kenangan ini dipaparkan di dinding kenangan selepas diluluskan oleh pasangan. Saya tidak akan memuat naik gambar yang tidak sesuai.")),
      send
    );
    check();
  }

  /* ---------- 5. sent ---------- */
  function sent() {
    stop();
    const mine = state.lastBlob;
    const thanks = getStore().getSettings?.(slug).thanks;
    state.blob = null; state.message = ""; state.consent = false; state.prompt = ""; state.stickers = [];
    set(
      h("div", { class: "sent" }, h("span", { class: "tick" }, icon("check")),
        h("h1", { class: "serif" }, "Terima kasih!"),
        h("p", {}, "Kenangan anda telah dihantar. Ia akan muncul di dinding selepas diluluskan oleh pasangan."),
        thanks ? h("p", { class: "thanks serif" }, `“${thanks}”`) : null,
        mine && feature(event, "share") ? h("button", { class: "btn light", onclick: () => shareOrSave(mine, mine.type.startsWith("video/") ? `kenangan.${clipExt(mine)}` : "kenangan.jpg", `${event.couple.first} & ${event.couple.second} ${event.hashtag || ""}`.trim()) }, icon("download"), mine.type.startsWith("video/") ? "Simpan / kongsi klip" : "Simpan / kongsi gambar") : null,
        h("button", { class: "btn primary", onclick: choose }, "Tambah lagi"),
        h("button", { class: "btn light", onclick: () => go(`/${slug}/wall`) }, "Lihat dinding"))
    );
  }

  choose();
  return root;
}
