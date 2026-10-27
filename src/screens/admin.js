import { h, icon, toast } from "../lib/dom.js";
import { getStore, isSecured } from "../lib/store.js";
import { shrink, polaroid, toneOf, frameSample, frameGuide } from "../lib/frames.js";
import { FRAME_BLURBS, FRAME_IDS, FRAME_NAMES, effectiveFrames, isStripFrame } from "../lib/frame-list.js";
import { openMemorySheet } from "./wall.js";
import { expiresAt, daysLeft } from "../lib/expiry.js";
import { feature } from "../lib/events.js";
import { packageName } from "../lib/packages.js";
import { buildKeepsakeZip, saveBlob } from "../lib/export.js";
import { mergeVoiceNotes, clock } from "../lib/voice-merge.js";
import { buildReel } from "../lib/reel.js";
import { quizFor } from "../lib/quiz.js";
import { WALL_LAYOUTS, WALL_SECONDS, normalizeWall, parseYouTube } from "../lib/wall.js";
import { signInView } from "./signin.js";

// The couple's page. Demo store: open to anyone on this phone. Firebase store: Google sign-in; the Firestore rules
// only let the emails in events/<slug>.owners read pending items, so anyone else who signs in is told so.
// Five tabs instead of one long page: Ringkasan, Semakan, Kuiz, Muat turun, Tetapan.
export function admin(ctx) {
  const store = getStore();
  if (!isSecured(ctx.slug)) return adminPage(ctx);
  const root = h("main", { class: "page loading", "aria-label": "Menyemak log masuk…" }, h("img", { class: "seal", src: "/brand/seal.png", alt: "" }));
  store.whenAuth(ctx.slug).then((user) => { root.replaceWith(user ? adminPage(ctx) : signInPage(ctx)); });
  return root;
}

function signInPage({ go, slug, event }, notOwner = "") {
  return signInView({
    eyebrow: "Dashboard Pasangan", title: event ? `${event.couple.first} & ${event.couple.second}` : "Dashboard Pasangan", error: notOwner,
    emailCode: getStore().emailCode?.(slug), onDone: () => go(`/${slug}/admin`),
    onSignIn: async () => { if (getStore().user) await getStore().signOut(); await getStore().signIn(); go(`/${slug}/admin`); }
  });
}

const TYPE_LABEL = { photo: "Foto", strip: "Foto", message: "Ucapan", voice: "Nota suara", video: "Video", boomerang: "Boomerang" };

function adminPage({ event, slug, go, mount }) {
  const store = getStore();
  const root = h("main", { class: "page adminpage" });
  const body = h("div", { class: "tabbody" });
  const tabsEl = h("nav", { class: "atabs", "aria-label": "Bahagian" });
  const modal = h("div", { class: "bar-host" });
  let all = [];
  let tab = "ringkasan";
  let pendView = "pending";
  let selected = new Set();
  let player;
  let loaded = false;
  let quizDraft = null;
  let quizOpen = 0;
  mount(() => player?.pause());

  const settings = () => store.getSettings(slug);
  const approved = () => all.filter((m) => m.status === "approved");
  const pending = () => all.filter((m) => m.status === "pending");

  const load = async () => {
    try { all = await store.listMemories(slug); loaded = true; } catch (err) {
      console.error(err);
      root.replaceWith(signInPage({ go, slug, event }, `${store.user?.email || "E-mel ini"} bukan pemilik majlis ini. Cuba e-mel lain atau hubungi Warkah di WhatsApp.`));
      return;
    }
    if (pendView === "pending" && !pending().length && approved().length) pendView = "approved";
    selected = new Set([...selected].filter((id) => pending().some((m) => m.id === id)));
    if (!selected.size) selected = new Set(pending().map((m) => m.id));
    render();
  };

  /* ---------- tabs ---------- */
  const TABS = () => [["ringkasan", "Ringkasan"], ["semakan", pending().length ? `Semakan · ${pending().length}` : "Semakan"], ["kuiz", "Kuiz"], ["muat", "Muat turun"], ["tetapan", "Tetapan"]];
  const render = () => {
    tabsEl.replaceChildren(...TABS().map(([k, label]) => h("button", { class: k === tab ? "on" : "", "aria-current": k === tab ? "page" : null, onclick: () => { tab = k; render(); window.scrollTo(0, 0); } }, label)));
    body.dataset.tab = tab; // lets the desktop layout lay each tab out in its own way
    body.replaceChildren(...({ ringkasan: summary, semakan: review, kuiz: quizEditor, muat: downloads, tetapan: settingsTab }[tab])().filter(Boolean));
    modal.replaceChildren(...(tab === "semakan" && pendView === "pending" && pending().length ? [reviewBar()] : []));
  };

  const stat = (n, label, big) => h("div", { class: big ? "stat big" : "stat" }, h("strong", {}, String(n)), h("span", {}, label));
  const section = (title, ...nodes) => h("section", { class: "panel" }, title ? h("h2", {}, title) : null, ...nodes);
  const eyebrow = (text) => h("p", { class: "eyebrow section-label" }, text);

  /* ---------- Ringkasan ---------- */
  function summary() {
    const ok = approved();
    const guests = new Set(all.filter((m) => m.source !== "couple").map((m) => (m.name || "").trim().toLowerCase()).filter(Boolean));
    const count = (...types) => ok.filter((m) => types.includes(m.type)).length;
    const left = daysLeft(event);
    const at = expiresAt(event);
    const date = at ? new Date(at).toLocaleDateString("ms-MY", { day: "numeric", month: "short", timeZone: "Asia/Kuala_Lumpur" }) : "";
    return [
      h("div", { class: `banner${left !== null && left <= 3 ? " warn" : ""}` }, h("span", {}, at === null ? "Majlis demo: tidak tamat tempoh" : `Dinding aktif sehingga ${date}`), at === null ? null : h("b", {}, `${left} hari lagi`)),
      event.uploadsOpen === false && at !== null && Date.now() <= at
        ? h("div", { class: "banner warn" }, h("span", {}, "Muat naik ditutup. Tetamu tidak boleh menghantar kenangan baharu."), h("a", { class: "link", href: "#", onclick: (e) => { e.preventDefault(); tab = "tetapan"; render(); window.scrollTo(0, 0); } }, "Buka semula"))
        : null,
      at !== null ? h("p", { class: "muted pad20" }, "Muat turun kenangan kegemaran anda sebelum tarikh itu: selepas itu semuanya dipadam.") : null,
      h("div", { class: "stats" },
        h("div", { class: "hero-stat" }, h("div", {}, h("p", { class: "gold-eyebrow" }, "Kenangan"), h("strong", {}, String(ok.length))), h("div", { class: "side" }, `dari ${guests.size} tetamu`, h("br"), h("b", {}, `${pending().length} menunggu semakan`))),
        stat(count("photo", "strip"), "Gambar"), stat(count("message"), "Ucapan"), stat(count("voice"), "Nota suara"), stat(count("video", "boomerang"), "Video")),
      eyebrow("Alat majlis"),
      h("div", { class: "tools" },
        tool("play", "Live Wall", () => go(`/${slug}/slideshow`)), tool("grid", "Reka kod QR", () => go(`/${slug}/standee`)),
        tool("book", "Album", () => go(`/${slug}/keepsake`)), tool("chart", "Laporan", () => go(`/${slug}/report`)))
    ];
  }
  const tool = (ico, label, fn) => h("button", { class: "toolbtn", onclick: fn }, icon(ico), label);

  /* ---------- Semakan ---------- */
  const thumbOf = (m) => {
    if (m.mediaUrl && (m.type === "photo" || m.type === "strip")) return h("div", { class: "thumb" }, h("img", { src: m.mediaUrl, alt: "" }));
    if (m.type === "video" || m.type === "boomerang") return h("div", { class: "thumb dark" }, icon("play"));
    if (m.type === "voice") return h("div", { class: "thumb ink" }, icon("mic"));
    return h("div", { class: `thumb tone-${toneOf(m)} wish` }, icon("pen"));
  };
  function review() {
    const seg = h("div", { class: "seg" },
      h("button", { class: pendView === "pending" ? "on" : "", onclick: () => { pendView = "pending"; render(); } }, `Menunggu · ${pending().length}`),
      h("button", { class: pendView === "approved" ? "on" : "", onclick: () => { pendView = "approved"; render(); } }, `Diluluskan · ${approved().length}`));
    if (pendView === "pending") {
      const list = pending();
      const allOn = list.length > 0 && list.every((m) => selected.has(m.id));
      return [seg,
        list.length ? h("div", { class: "selrow" }, h("span", {}, `${list.length} menunggu · terbaru dahulu`), h("button", { class: "linkbtn", onclick: () => { selected = allOn ? new Set() : new Set(list.map((m) => m.id)); render(); } }, allOn ? "Nyahpilih semua" : "Pilih semua")) : null,
        h("div", { class: "rowlist" }, list.length ? list.map((m) => {
          const on = selected.has(m.id);
          return h("div", { class: "rrow-item" },
            h("button", { class: `check${on ? " on" : ""}`, role: "checkbox", "aria-checked": String(on), "aria-label": `Pilih ${m.name || "tetamu"}`, onclick: () => { on ? selected.delete(m.id) : selected.add(m.id); render(); } }, on ? icon("check") : null),
            h("button", { class: "rowmain", onclick: () => openMemorySheet(m, { slug, event, moderate: true }) }, thumbOf(m), h("div", { class: "rtext" }, h("strong", {}, m.name || "Tetamu", h("span", {}, ` · ${TYPE_LABEL[m.type] || m.type}`)), h("em", {}, m.message || m.captions || (m.prompt ? m.prompt : "")))));
        }) : [h("p", { class: "muted emptyp" }, settings().autoApprove === "all" ? "Tiada kenangan menunggu. Semuanya terus ke dinding." : "Tiada kenangan menunggu kelulusan.")])];
    }
    return [seg, h("div", { class: "rowlist" }, approved().length ? approved().map((m) => h("div", { class: "rrow-item" },
      h("button", { class: "rowmain", onclick: () => openMemorySheet(m, { slug, event, moderate: true }) }, thumbOf(m), h("div", { class: "rtext" }, h("strong", {}, m.name || "Tetamu", h("span", {}, ` · ${TYPE_LABEL[m.type] || m.type}`)), h("em", {}, m.message || m.captions || ""))),
      h("button", { class: "btn light slim", onclick: async () => { await store.setStatus(slug, m.id, "rejected"); toast("Disembunyikan"); load(); } }, "Sembunyi"))) : [h("p", { class: "muted emptyp" }, "Belum ada kenangan yang diluluskan.")])];
  }
  function reviewBar() {
    const n = selected.size;
    const act = (status, msg) => async () => { await store.setStatusMany(slug, [...selected], status); toast(msg); load(); };
    return h("div", { class: "actionbar" },
      h("button", { class: "btn light", disabled: !n, onclick: act("rejected", "Ditolak") }, "Tolak"),
      h("button", { class: "btn primary", disabled: !n, onclick: act("approved", "Diluluskan") }, n ? `Luluskan ${n}` : "Luluskan"));
  }

  /* ---------- Kuiz: visual editor ---------- */
  function quizEditor() {
    if (!quizDraft) quizDraft = structuredClone(quizFor(event, settings()));
    const qs = quizDraft;
    const blank = () => ({ q: "", options: ["", ""], answer: 0, note: "" });
    const note = h("p", { class: "muted pad20" }, qs.length ? `${qs.length} soalan.` : "Belum ada soalan. Butang \"Teka Pengantin\" tidak muncul untuk tetamu selagi tiada soalan.");
    const cards = qs.map((q, qi) => {
      if (qi !== quizOpen) {
        return h("button", { class: "qcard closed", onclick: () => { quizOpen = qi; render(); } },
          h("div", {}, h("p", { class: "eyebrow" }, `Soalan ${qi + 1}`), h("strong", { class: "serif" }, q.q || "Soalan baharu")), h("span", {}, `${q.options.length} pilihan`));
      }
      const qInput = h("input", { type: "text", maxlength: 140, value: q.q, placeholder: "Tulis soalan anda", "aria-label": `Soalan ${qi + 1}`, class: "qin", oninput: (e) => { q.q = e.target.value; } });
      const noteInput = h("input", { type: "text", maxlength: 160, value: q.note || "", placeholder: "Catatan selepas jawab (pilihan)", "aria-label": "Catatan", class: "oin", oninput: (e) => { q.note = e.target.value; } });
      return h("section", { class: "qcard open" },
        h("div", { class: "qtop" }, h("p", { class: "eyebrow" }, `Soalan ${qi + 1}`), h("button", { class: "linkbtn bad", onclick: () => { qs.splice(qi, 1); quizOpen = Math.max(0, Math.min(quizOpen, qs.length - 1)); render(); } }, "Padam")),
        qInput,
        ...q.options.map((o, oi) => h("div", { class: "oprow" },
          h("button", { class: `radio${q.answer === oi ? " on" : ""}`, role: "radio", "aria-checked": String(q.answer === oi), "aria-label": `Jawapan betul: pilihan ${oi + 1}`, onclick: () => { q.answer = oi; render(); } }, q.answer === oi ? icon("check") : null),
          h("input", { type: "text", maxlength: 60, value: o, class: "oin", placeholder: `Pilihan ${oi + 1}`, "aria-label": `Pilihan ${oi + 1}`, oninput: (e) => { q.options[oi] = e.target.value; } }),
          q.options.length > 2 ? h("button", { class: "linkbtn bad", "aria-label": "Buang pilihan", onclick: () => { q.options.splice(oi, 1); if (q.answer >= q.options.length) q.answer = 0; else if (q.answer > oi) q.answer -= 1; render(); } }, icon("close")) : null)),
        q.options.length < 4 ? h("button", { class: "linkbtn pl", onclick: () => { q.options.push(""); render(); } }, "+ Tambah pilihan") : null,
        noteInput);
    });
    return [
      h("p", { class: "muted pad20" }, "Tetamu teka jawapan tentang anda berdua. Ketik bulatan untuk tandakan jawapan betul."),
      h("div", { class: "qlist" }, ...cards,
        qs.length < 10 ? h("button", { class: "btn light dashed", onclick: () => { qs.push(blank()); quizOpen = qs.length - 1; render(); } }, "+ Tambah soalan") : null,
        h("button", { class: "btn primary", onclick: () => {
          const clean = qs.map((q) => ({ q: q.q.trim(), options: q.options.map((o) => o.trim()), answer: q.answer, note: (q.note || "").trim() }))
            .filter((q) => q.q && q.options.filter(Boolean).length >= 2 && q.options[q.answer]);
          const fixed = clean.map((q) => { const keep = q.options.map((o, i) => [o, i]).filter(([o]) => o); return { q: q.q, options: keep.map(([o]) => o), answer: keep.findIndex(([, i]) => i === q.answer), ...(q.note ? { note: q.note } : {}) }; });
          store.setSettings(slug, { quiz: fixed });
          quizDraft = structuredClone(fixed); quizOpen = 0;
          toast(fixed.length ? "Kuiz disimpan" : "Tiada soalan sah. Tetamu tidak akan nampak kuiz.");
          render();
        } }, "Simpan kuiz")),
      note];
  }

  /* ---------- Muat turun: zip, highlight reel, voice notes ---------- */
  function downloads() {
    const ok = approved();
    return [zipPanel(ok), reelPanel(ok), voicePanel(ok)];
  }
  function zipPanel(ok) {
    if (!feature(event, "zip")) return section("Muat turun semua", h("p", { class: "muted" }, "Satu ZIP berisi semua gambar, video, nota suara dan ucapan (setiap ucapan juga sebagai kad gambar) tersedia dalam pakej Kenang Warkah Penuh. Dalam pakej Foto, muat turun gambar satu demi satu dalam tab Semakan."));
    const status = h("p", { class: "muted" }, ok.length ? `${ok.length} kenangan diluluskan akan dimasukkan.` : "Belum ada kenangan yang diluluskan.");
    const btn = h("button", { class: "btn primary slim", disabled: !ok.length, onclick: async () => {
      btn.disabled = true;
      try {
        const { blob, counts } = await buildKeepsakeZip({ event, memories: all, onProgress: (i, n) => (status.textContent = `Menyediakan ZIP… ${i}/${n}`) });
        saveBlob(blob, `kenangan-${slug}.zip`);
        status.textContent = `Siap: ${counts.gambar} gambar, ${counts.video} video, ${counts.suara} nota suara, ${counts.ucapan} ucapan (${counts.kad} kad) · ${(blob.size / 1048576).toFixed(1)} MB.`;
      } catch (err) { console.error(err); status.textContent = "ZIP tidak dapat disediakan. Cuba lagi."; }
      btn.disabled = false;
    } }, icon("download"), "Muat turun semua (ZIP)");
    return section("Muat turun semua", status, btn);
  }
  let reelBusy = false;
  function reelPanel(ok) {
    if (!feature(event, "reel")) return section("Video sorotan", h("p", { class: "muted" }, "Satu video yang menggabungkan semua video dan boomerang tetamu tersedia dalam pakej Kenang Warkah Penuh."));
    const clips = ok.filter((m) => (m.type === "video" || m.type === "boomerang") && m.mediaUrl).sort((a, b) => a.createdAt - b.createdAt);
    const photos = ok.filter((m) => (m.type === "photo" || m.type === "strip") && m.source !== "couple" && m.mediaUrl).sort((a, b) => a.createdAt - b.createdAt);
    const status = h("p", { class: "muted" }, clips.length ? `${clips.length} video dan boomerang akan digabungkan, mengikut masa.` : "Belum ada video atau boomerang yang diluluskan.");
    const result = h("div", { class: "reel-result" });
    const withPhotos = h("input", { type: "checkbox" });
    const length = h("select", {}, [["60", "Maksimum 1 minit"], ["120", "Maksimum 2 minit"], ["180", "Maksimum 3 minit"], ["300", "Maksimum 5 minit"]].map(([v, label]) => h("option", { value: v }, label)));
    length.value = "120";
    let abort = null;
    const btn = h("button", { class: "btn primary slim", disabled: !clips.length, onclick: async () => {
      if (abort) { abort.abort(); return; }
      abort = new AbortController(); reelBusy = true;
      btn.replaceChildren("Batal"); result.replaceChildren();
      try {
        const { blob, seconds, used, ext } = await buildReel({ event, clips, photos: withPhotos.checked ? photos : [], maxSeconds: Number(length.value), signal: abort.signal,
          onProgress: ({ i, n, at, total }) => (status.textContent = `Merakam klip ${i}/${n} · ${clock(at)} / ${clock(total)}. Jangan tutup tab ini.`) });
        saveBlob(blob, `sorotan-${slug}.${ext}`);
        status.textContent = `Siap: ${clock(seconds)} · ${used} klip · ${(blob.size / 1048576).toFixed(1)} MB${ext === "webm" ? " · format WebM (tidak dimainkan oleh iPhone lama)" : ""}`;
        result.replaceChildren(h("video", { class: "clip", src: URL.createObjectURL(blob), controls: true, playsinline: true }));
      } catch (err) {
        status.textContent = err?.name === "AbortError" ? "Dibatalkan." : "Video sorotan tidak dapat disediakan pada pelayar ini. Cuba Chrome di komputer.";
        if (err?.name !== "AbortError") console.error(err);
      }
      abort = null; reelBusy = false;
      btn.replaceChildren(icon("play"), "Sediakan video sorotan");
    } }, icon("play"), "Sediakan video sorotan");
    return section("Video sorotan",
      h("p", { class: "muted" }, "Gabungan video dan boomerang tetamu dalam satu video menegak, dengan kad tajuk dan nama tetamu. Ia dirakam di pelayar ini mengikut masa sebenar (video 2 minit mengambil 2 minit), jadi biarkan tab ini terbuka."),
      h("label", { class: "field flat" }, "Panjang", length),
      h("label", { class: "consent slim" }, withPhotos, h("span", {}, `Sertakan gambar tetamu (${photos.length}, 3 saat setiap satu)`)),
      status, btn, result);
  }
  function voicePanel(ok) {
    const voices = ok.filter((m) => m.type === "voice");
    const mergeStatus = h("div", { class: "merge-status" });
    const playAll = () => {
      player?.pause();
      let i = 0;
      const next = () => {
        if (i >= voices.length) return;
        player = new Audio(voices[i].mediaUrl);
        toast(`Memainkan: ${voices[i].name || "Tetamu"}`);
        i += 1; player.onended = next; player.play().catch(() => toast("Tekan sekali lagi untuk main"));
      };
      next();
    };
    const mergeBtn = feature(event, "zip") ? h("button", { class: "btn primary slim", onclick: async (e) => {
      const btn = e.currentTarget; btn.disabled = true;
      mergeStatus.replaceChildren(h("p", { class: "muted" }, "Menggabungkan…"));
      try {
        const ordered = [...voices].sort((a, b) => a.createdAt - b.createdAt);
        const { blob, chapters, seconds, skipped } = await mergeVoiceNotes(ordered, { onProgress: (i, n) => (mergeStatus.firstChild.textContent = `Menggabungkan nota suara… ${i}/${n}`) });
        saveBlob(blob, `nota-suara-${slug}.mp3`);
        mergeStatus.replaceChildren(h("p", { class: "muted" }, `Siap: ${clock(seconds)} · ${(blob.size / 1048576).toFixed(1)} MB${skipped ? ` · ${skipped} nota tidak dapat dibaca` : ""}`),
          h("ul", { class: "plain" }, chapters.map((c) => h("li", {}, `${clock(c.start)}  ${c.name}`))));
      } catch (err) { console.error(err); mergeStatus.replaceChildren(h("p", { class: "muted" }, "Tidak dapat menggabungkan nota suara pada pelayar ini.")); }
      btn.disabled = false;
    } }, icon("download"), "Gabung jadi satu fail (MP3)") : null;
    return section("Nota suara", voices.length ? h("div", {},
      h("div", { class: "btnrow" }, h("button", { class: "btn light slim", onclick: playAll }, icon("play"), `Mainkan semua (${voices.length})`), mergeBtn),
      mergeStatus,
      h("ul", { class: "plain" }, voices.map((m) => h("li", {}, m.name || "Tetamu", " ", h("a", { class: "link", href: m.mediaUrl, download: `suara-${(m.name || "tetamu").replace(/\W+/g, "-")}.webm` }, "Muat turun")))))
      : h("p", { class: "muted" }, "Belum ada nota suara yang diluluskan."));
  }

  /* ---------- Tetapan ---------- */
  /* ---------- live wall: how the screen at the event looks and plays ---------- */
  let wallDraft = null;
  function wallSection() {
    wallDraft ||= normalizeWall(event.wall);
    const body = h("div", { class: "wall-set" });
    const err = h("p", { class: "err center", role: "alert" });
    const save = h("button", { class: "btn light slim" }, "Simpan paparan");
    const set = (patch) => { wallDraft = { ...wallDraft, ...patch }; draw(); };
    const musicInput = h("input", { type: "url", inputmode: "url", maxlength: 200, placeholder: "https://www.youtube.com/playlist?list=…", value: wallDraft.musicUrl, autocomplete: "off", spellcheck: "false" });
    const musicNote = h("span", { class: "muted" });
    const checkMusic = () => {
      const v = musicInput.value.trim();
      if (!v) { musicNote.textContent = "Tiada muzik."; musicNote.className = "muted"; return true; }
      const p = parseYouTube(v);
      musicNote.textContent = p ? (p.kind === "playlist" ? "Senarai main YouTube dikesan." : "Video YouTube dikesan (diulang).") : "Alamat ini bukan pautan YouTube yang sah.";
      musicNote.className = p ? "muted" : "err";
      return Boolean(p);
    };
    musicInput.addEventListener("input", () => { checkMusic(); wallDraft = { ...wallDraft, musicUrl: musicInput.value.trim() }; });
    const toggle = (key, label) => h("label", { class: "consent slim" },
      h("input", { type: "checkbox", checked: wallDraft[key], onchange: (e) => { wallDraft = { ...wallDraft, [key]: e.target.checked }; } }), h("span", {}, label));
    function draw() {
      body.replaceChildren(
        h("p", { class: "eyebrow section-label" }, "Susun atur"),
        h("div", { class: "choices", role: "radiogroup" }, WALL_LAYOUTS.map(([id, title, sub]) =>
          h("button", { class: `choice${wallDraft.layout === id ? " on" : ""}`, role: "radio", "aria-checked": String(wallDraft.layout === id), onclick: () => set({ layout: id }) },
            h("span", { class: "radio" + (wallDraft.layout === id ? " on" : "") }, wallDraft.layout === id ? icon("check") : null), h("div", {}, h("strong", {}, title), h("span", {}, sub))))),
        h("p", { class: "eyebrow section-label" }, "Kelajuan"),
        h("div", { class: "chips" }, WALL_SECONDS.map((n) => h("button", { class: wallDraft.seconds === n ? "on" : "", "aria-pressed": String(wallDraft.seconds === n), onclick: () => set({ seconds: n }) }, `${n} saat`))),
        h("div", { class: "qrs-toggles" }, toggle("showWishes", "Papar ucapan bertulis"), toggle("showQr", "Papar kod QR di bucu"), toggle("showTicker", "Papar baris \"siapa baru menambah\"")),
        h("label", { class: "field flat" }, "Muzik latar (pilihan)", musicInput, musicNote));
      checkMusic();
    }
    draw();
    save.addEventListener("click", async () => {
      err.textContent = "";
      if (!checkMusic()) { err.textContent = "Betulkan alamat muzik, atau kosongkannya."; return; }
      save.disabled = true; save.textContent = "Menyimpan…";
      try {
        await store.setSettings(slug, { wall: normalizeWall(wallDraft) });
        event.wall = normalizeWall(wallDraft);
        toast("Paparan disimpan");
      } catch (e) { console.error(e); err.textContent = "Tidak dapat menyimpan. Cuba lagi."; }
      save.disabled = false; save.textContent = "Simpan paparan";
    });
    const url = `${location.origin}/${slug}/slideshow`;
    return section("Live Wall (skrin di majlis)",
      h("p", { class: "muted" }, "Buka halaman ini pada TV, projektor atau komputer riba yang disambung ke skrin. Tekan Mula sekali: ia terus skrin penuh, kekal hidup dan memainkan muzik."),
      body, err,
      h("div", { class: "btnrow" }, save,
        h("button", { class: "btn light slim", onclick: () => window.open(`/${slug}/slideshow`, "_blank", "noopener") }, "Buka paparan"),
        h("button", { class: "btn light slim", onclick: async () => { try { await navigator.clipboard.writeText(url); toast("Pautan disalin"); } catch { toast("Tidak dapat menyalin pautan."); } } }, "Salin pautan")),
      h("p", { class: "muted" }, "Perubahan sampai ke skrin selepas halaman dimuat semula. Tekan F untuk skrin penuh."));
  }

  /* ---------- camera frames: which ones guests can use, and in what order ---------- */
  // Each frame is drawn on a stand-in photo so the couple sees it before any guest has sent one. The first enabled frame is where a guest starts.
  const frameSamples = new Map();
  let frameDraft = null;
  function framesSection() {
    const cap = event.framesCap ?? null;
    frameDraft ||= effectiveFrames(event.frameIds, null);
    const body = h("div", { class: "frame-grid" });
    const err = h("p", { class: "err center", role: "alert" });
    const save = h("button", { class: "btn light slim" }, "Simpan bingkai");
    const singles = () => frameDraft.filter((f) => !isStripFrame(f));
    const move = (id, by) => {
      const i = frameDraft.indexOf(id), j = i + by;
      if (j < 0 || j >= frameDraft.length) return;
      [frameDraft[i], frameDraft[j]] = [frameDraft[j], frameDraft[i]];
      draw();
    };
    const thumb = (id) => {
      const img = h("img", { class: "frame-thumb", alt: "", width: 120 });
      const url = frameSamples.get(id);
      if (url) img.src = url;
      else (id === "custom" && !event.frameOverlayUrl ? frameGuide() : frameSample(id, event)).then((blob) => { const u = URL.createObjectURL(blob); frameSamples.set(id, u); img.src = u; }).catch((e) => console.error("frame sample", e));
      return img;
    };
    // The couple's own frame: a transparent PNG (1000 x 1250) designed elsewhere, e.g. in Canva. Uploading saves it straight away.
    const overlayMsg = h("span", { class: "err", role: "alert" });
    const overlayFile = h("input", { type: "file", accept: "image/png", hidden: true });
    const sizeOk = (file) => new Promise((resolve) => {
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img.width >= 600 && img.width <= 2500 && Math.abs(img.width / img.height - 0.8) <= 0.02); };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(false); };
      img.src = url;
    });
    overlayFile.addEventListener("change", async () => {
      const file = overlayFile.files[0]; overlayFile.value = "";
      if (!file) return;
      overlayMsg.textContent = "";
      if (!(await sizeOk(file))) { overlayMsg.textContent = "Saiz mesti nisbah 4:5, lebar 600 hingga 2500 piksel (cth. 1000 × 1250)."; return; }
      try {
        const updated = await store.setFrameOverlay(slug, file);
        event.frameOverlayUrl = updated.frameOverlayUrl; frameSamples.delete("custom");
        toast("Bingkai dimuat naik"); draw();
      } catch (e) {
        console.error(e);
        overlayMsg.textContent = ({ needs_transparency: "PNG ini tiada bahagian lutsinar. Bahagian tengah mesti lutsinar supaya gambar tetamu kelihatan.", bad_dimensions: "Saiz mesti nisbah 4:5, lebar 600 hingga 2500 piksel (cth. 1000 × 1250).", too_large: "Fail terlalu besar (maksimum 1.5 MB).", unsupported_media: "Gunakan fail PNG." })[e.code] || "Tidak dapat memuat naik. Cuba lagi.";
      }
    });
    const overlayControls = () => h("div", { class: "overlay-ctl" },
      h("span", { class: "muted" }, event.frameOverlayUrl ? "Bingkai anda dimuat naik." : "Muat naik PNG lutsinar 1000 × 1250 piksel (nisbah 4:5), maksimum 1.5 MB. Bahagian tengah mesti lutsinar."),
      h("div", { class: "btnrow" },
        h("button", { class: "btn light slim", onclick: () => overlayFile.click() }, event.frameOverlayUrl ? "Tukar PNG" : "Muat naik PNG"),
        event.frameOverlayUrl ? h("button", { class: "btn light slim danger", onclick: async () => {
          try {
            await store.removeFrameOverlay(slug);
            const fresh = await store.loadEventConfig(slug, { fresh: true }); // the server also took it out of the chosen frames
            event.frameOverlayUrl = fresh?.frameOverlayUrl || null; event.frameIds = fresh?.frameIds || event.frameIds;
            frameDraft = effectiveFrames(event.frameIds, null); frameSamples.delete("custom");
            toast("Bingkai dibuang"); draw();
          } catch (e) { console.error(e); overlayMsg.textContent = "Tidak dapat membuang. Cuba lagi."; }
        } }, "Buang") : null,
        h("button", { class: "btn light slim", onclick: async () => { const blob = await frameGuide(); const a = h("a", { href: URL.createObjectURL(blob), download: "panduan-bingkai.png" }); document.body.append(a); a.click(); a.remove(); } }, "Muat turun panduan")),
      overlayFile, overlayMsg);
    const card = (id) => {
      const on = frameDraft.includes(id);
      const atCap = cap !== null && frameDraft.length >= cap;
      const lastSingle = on && !isStripFrame(id) && singles().length === 1;
      const noOverlay = id === "custom" && !event.frameOverlayUrl;
      const toggle = h("button", { class: `btn slim ${on ? "light" : "primary"}`, disabled: on ? lastSingle : (atCap || noOverlay), onclick: () => {
        frameDraft = on ? frameDraft.filter((f) => f !== id) : [...frameDraft, id];
        draw();
      } }, on ? "Berhenti guna" : "Guna");
      const pos = frameDraft.indexOf(id);
      return h("article", { class: `frame-card${on ? " on" : ""}` },
        thumb(id),
        h("div", { class: "frame-info" },
          h("strong", {}, FRAME_NAMES[id], pos === 0 ? h("span", { class: "frame-first" }, "Utama") : null),
          h("span", { class: "muted" }, FRAME_BLURBS[id]),
          id === "custom" ? overlayControls() : null),
        h("div", { class: "btnrow" }, toggle,
          on ? h("button", { class: "iconbtn", "aria-label": `Naikkan ${FRAME_NAMES[id]}`, disabled: pos === 0, onclick: () => move(id, -1) }, "↑") : null,
          on ? h("button", { class: "iconbtn", "aria-label": `Turunkan ${FRAME_NAMES[id]}`, disabled: pos === frameDraft.length - 1, onclick: () => move(id, 1) }, "↓") : null));
    };
    function draw() {
      body.replaceChildren(...[...frameDraft, ...FRAME_IDS.filter((f) => !frameDraft.includes(f))].map(card));
    }
    draw();
    save.addEventListener("click", async () => {
      err.textContent = ""; save.disabled = true; save.textContent = "Menyimpan…";
      try {
        await store.setSettings(slug, { frames: frameDraft });
        event.frameIds = [...frameDraft];
        toast("Bingkai disimpan");
      } catch (e) {
        console.error(e);
        err.textContent = e.code === "frame_limit" ? "Pakej anda membenarkan bilangan bingkai yang lebih sedikit." : "Tidak dapat menyimpan. Cuba lagi.";
      }
      save.disabled = false; save.textContent = "Simpan bingkai";
    });
    return section("Bingkai kamera",
      h("p", { class: "muted" }, cap === null ? "Pilih bingkai yang boleh digunakan tetamu. Yang pertama ialah pilihan awal mereka." : `Pakej anda membenarkan ${cap} bingkai. Naik taraf untuk semua bingkai.`),
      body, err,
      h("div", { class: "btnrow" }, save, h("button", { class: "btn light slim", onclick: () => window.open(`/${slug}/create`, "_blank", "noopener") }, "Cuba sebagai tetamu")),
      h("p", { class: "muted" }, "Perubahan sampai kepada tetamu dalam masa kira-kira 30 saat."));
  }

  function uploadsSection() {
    const open = event.uploadsOpen !== false;
    const flip = async () => {
      if (open && !confirm("Tutup muat naik? Tetamu tidak akan dapat menghantar kenangan baharu sehingga anda membukanya semula. Dinding kenangan masih boleh dilihat.")) return;
      try {
        await store.setUploadsOpen(slug, !open);
        event.uploadsOpen = !open;
        toast(open ? "Muat naik ditutup" : "Muat naik dibuka semula");
        render();
      } catch (err) { console.error(err); toast("Tidak dapat menukar. Cuba lagi."); }
    };
    return section("Muat naik tetamu",
      h("p", { class: "muted" }, open ? "Tetamu boleh menghantar kenangan. Tutup apabila anda mahu berhenti menerima kenangan baharu." : "Muat naik ditutup. Tetamu hanya boleh melihat dinding."),
      h("button", { class: open ? "btn light slim danger" : "btn light slim", onclick: flip }, open ? "Tutup muat naik" : "Buka semula muat naik"));
  }

  function settingsTab() {
    const s = settings();
    const choice = (value, title, sub) => h("button", { class: `choice${s.autoApprove === value ? " on" : ""}`, role: "radio", "aria-checked": String(s.autoApprove === value), onclick: () => { store.setSettings(slug, { autoApprove: value }); toast("Disimpan"); render(); } },
      h("span", { class: "radio" + (s.autoApprove === value ? " on" : "") }, s.autoApprove === value ? icon("check") : null), h("div", {}, h("strong", {}, title), h("span", {}, sub)));
    const thanks = h("textarea", { rows: 3, maxlength: 240, placeholder: "Contoh: Terima kasih kerana hadir dan meraikan hari bahagia kami." }, s.thanks);
    const laneCaption = h("input", { type: "text", maxlength: 80, placeholder: "Kapsyen (pilihan), cth. Kali pertama kami berjumpa" });
    const laneFile = h("input", { type: "file", accept: "image/*", hidden: true });
    laneFile.addEventListener("change", async () => {
      const file = laneFile.files[0];
      if (!file) return;
      try {
        const small = await shrink(URL.createObjectURL(file));
        const blob = await polaroid({ photo: small.url, event, caption: laneCaption.value.trim() });
        await store.addMemory(slug, { type: "photo", name: `${event.couple.first} & ${event.couple.second}`, message: laneCaption.value.trim(), frame: "polaroid", source: "couple" }, blob, { status: "approved" });
        laneCaption.value = ""; laneFile.value = ""; toast("Ditambah ke dinding"); load();
      } catch (err) { console.error(err); toast("Gambar tidak dapat ditambah"); }
    });
    return [
      section("Kelulusan kenangan tetamu",
        h("div", { class: "choices", role: "radiogroup" },
          choice("all", "Semua kenangan terus ke dinding", "Disyorkan: anda tidak perlu menjaga telefon pada hari majlis. Anda masih boleh menyembunyikan apa-apa kemudian."),
          choice("text", "Ucapan bertulis sahaja", "Gambar, suara dan video menunggu semakan anda."),
          choice("off", "Saya luluskan satu persatu", "Semua kenangan menunggu dalam tab Semakan."))),
      section("Mesej terima kasih", h("p", { class: "muted" }, "Dipaparkan kepada tetamu selepas mereka menghantar kenangan."), thanks,
        h("button", { class: "btn light slim", onclick: () => { store.setSettings(slug, { thanks: thanks.value.trim() }); toast("Mesej terima kasih disimpan"); } }, "Simpan mesej")),
      typeof store.setUploadsOpen === "function" ? uploadsSection() : null,
      typeof store.setSettings === "function" && "framesCap" in event ? wallSection() : null,
      typeof store.setSettings === "function" && "framesCap" in event ? framesSection() : null,
      section("Imbas kembali", h("p", { class: "muted" }, "Tambah gambar lama anda berdua sebelum majlis. Terus muncul di dinding."), h("label", { class: "field flat" }, "Kapsyen", laneCaption),
        h("button", { class: "btn light slim", onclick: () => laneFile.click() }, icon("images"), "Pilih gambar"), laneFile),
      section(null, isSecured(slug)
        ? h("p", { class: "muted" }, `Log masuk sebagai ${store.user?.email || ""} · `, h("a", { class: "link", href: "#", onclick: async (e) => { e.preventDefault(); await store.signOut(); go(`/${slug}`); } }, "Log keluar"))
        : h("p", { class: "muted" }, "Mod demo: tanpa log masuk. Versi sebenar memerlukan log masuk pasangan."))
    ];
  }

  load();
  root.append(
    h("header", { class: "bar adminhead" },
      h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: () => go(`/${slug}`) }, icon("back")),
      h("h1", {}, `${event.couple.first} & ${event.couple.second}`,
        h("span", { class: "sub" }, isSecured(slug) ? [store.user?.email || "", " · ", h("a", { class: "link", href: "#", onclick: async (e) => { e.preventDefault(); await store.signOut(); go(`/${slug}`); } }, "Log keluar")] : "Mod demo")),
      h("span", { class: "pkg" }, packageName(event.package))),
    tabsEl, body, modal);
  return root;
}
