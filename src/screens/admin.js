import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { shrink, polaroid } from "../lib/frames.js";
import { memoryCard } from "./wall.js";
import { expiresAt, daysLeft } from "../lib/expiry.js";
import { feature } from "../lib/events.js";
import { buildKeepsakeZip, saveBlob } from "../lib/export.js";
import { mergeVoiceNotes, clock } from "../lib/voice-merge.js";
import { buildReel } from "../lib/reel.js";
import { parseQuiz, quizToText } from "../lib/quiz.js";

// Couple's page: stats, approve / reject, settings, own "memory lane" photos, voice playlist, links to the print pages.
// Demo store: open to anyone on this phone. Firebase store: Google sign-in; Firestore rules only let the emails in
// events/<slug>.owners read pending items, so anyone else who signs in sees an empty / refused list.
export function admin(ctx) {
  const store = getStore();
  if (store.mode !== "firebase") return adminPage(ctx);
  const root = h("main", { class: "page center" }, h("p", { class: "muted" }, "Menyemak log masuk…"));
  store.whenAuth().then((user) => {
    root.replaceWith(user ? adminPage(ctx) : signInPage(ctx));
  });
  return root;
}

function signInPage({ go, slug }) {
  const err = h("p", { class: "muted center", role: "alert" }, "");
  return h("main", { class: "page center" },
    h("h1", { class: "serif" }, "Dashboard Pasangan"),
    h("p", { class: "muted" }, "Log masuk dengan e-mel yang didaftarkan untuk majlis ini."),
    h("button", { class: "btn primary", onclick: async () => {
      try { await getStore().signIn(); go(`/${slug}/admin`); } catch (e) { err.textContent = "Log masuk gagal. Cuba lagi."; console.error(e); }
    } }, "Log masuk dengan Google"),
    err);
}

function adminPage({ event, slug, go, mount }) {
  const store = getStore();
  const list = h("div", { class: "wall" });
  const stats = h("div", { class: "stats" });
  const bulk = h("div", { class: "bulk" });
  const playlist = h("section", { class: "panel" });
  const zipPanel = h("section", { class: "panel" });
  const reelPanel = h("section", { class: "panel" });
  const mergeStatus = h("div", { class: "merge-status" });
  let all = [];
  const settings = store.getSettings(slug);
  let player;
  mount(() => player?.pause());

  const stat = (n, label) => h("div", {}, h("strong", {}, String(n)), h("span", {}, label));

  const load = async () => {
    try { all = await store.listMemories(slug); } catch (err) {
      console.error(err);
      list.replaceChildren(h("p", { class: "muted" }, `E-mel ${store.user?.email || ""} tiada kebenaran untuk majlis ini. Minta Warkah tambahkannya sebagai pemilik.`));
      return;
    }
    const pending = all.filter((m) => m.status === "pending");
    const approved = all.filter((m) => m.status === "approved");
    const guests = new Set(all.filter((m) => m.source !== "couple").map((m) => (m.name || "").trim().toLowerCase()).filter(Boolean));
    const count = (type) => approved.filter((m) => m.type === type).length;
    stats.replaceChildren(
      stat(guests.size, "tetamu"), stat(pending.length, "menunggu"), stat(approved.length, "diluluskan"),
      stat(count("photo") + count("strip"), "gambar"), stat(count("message"), "ucapan"), stat(count("voice"), "suara"), stat(count("video") + count("boomerang"), "video"),
      stat(approved.reduce((n, m) => n + (m.hearts || 0), 0), "♥")
    );
    bulk.replaceChildren(...(pending.length ? [h("button", { class: "btn primary slim", onclick: async () => {
      await store.setStatusMany(slug, pending.map((m) => m.id), "approved"); toast(`${pending.length} diluluskan`); load();
    } }, `Luluskan semua (${pending.length})`)] : []));

    drawZip(approved.length);
    drawReel(approved);
    const voices = approved.filter((m) => m.type === "voice");
    playlist.replaceChildren(
      h("h2", { class: "serif" }, "Nota suara"),
      voices.length ? h("div", {},
        h("div", { class: "quick left" },
          h("button", { class: "btn light slim", onclick: () => playAll(voices) }, icon("play"), `Mainkan semua (${voices.length})`),
          feature(event, "zip") ? mergeControls(voices) : null),
        mergeStatus,
        h("ul", { class: "plain" }, voices.map((m) => h("li", {}, m.name || "Tetamu", " ", h("a", { class: "link", href: m.mediaUrl, download: `suara-${(m.name || "tetamu").replace(/\W+/g, "-")}.webm` }, "Muat turun")))))
        : h("p", { class: "muted" }, "Belum ada nota suara yang diluluskan.")
    );

    const act = (m, status, label) => h("button", { class: `btn slim ${status === "approved" ? "primary" : "light"}`, onclick: async () => { await store.setStatus(slug, m.id, status); toast(status === "approved" ? "Diluluskan" : "Ditolak"); load(); } }, label);
    list.replaceChildren(
      ...(pending.length
        ? pending.map((m) => memoryCard(m, { actions: [act(m, "approved", "Luluskan"), act(m, "rejected", "Tolak")] }))
        : [h("p", { class: "muted" }, store.getSettings(slug).autoApprove === "all" ? "Tiada kenangan menunggu. Semuanya terus ke dinding." : "Tiada kenangan menunggu kelulusan.")]),
      ...(approved.length ? [h("h2", { class: "serif full" }, "Diluluskan"), ...approved.map((m) => memoryCard(m, { moderate: true, actions: [
        m.mediaUrl && m.type !== "voice" ? h("a", { class: "btn light slim", href: m.mediaUrl, download: `kenangan-${m.id.slice(0, 6)}.${/\.(webm|mp4)$/.exec(m.mediaUrl)?.[1] || (m.type === "video" || m.type === "boomerang" ? "mp4" : "jpg")}` }, icon("download"), "Muat turun") : null,
        act(m, "rejected", "Sembunyi")].filter(Boolean) }))] : [])
    );
  };

  function drawZip(count) {
    if (!feature(event, "zip")) {
      zipPanel.replaceChildren(h("h2", { class: "serif" }, "Muat turun semua"), h("p", { class: "muted" }, "Satu ZIP berisi semua gambar, video, nota suara dan ucapan (setiap ucapan juga sebagai kad gambar) tersedia dalam pakej Kenang Penuh. Dalam pakej Foto, muat turun gambar satu demi satu di bawah."));
      return;
    }
    const status = h("p", { class: "muted" }, count ? `${count} kenangan diluluskan akan dimasukkan.` : "Belum ada kenangan yang diluluskan.");
    const btn = h("button", { class: "btn primary slim", disabled: !count, onclick: async () => {
      btn.disabled = true;
      try {
        const { blob, counts } = await buildKeepsakeZip({ event, memories: all, onProgress: (i, n) => (status.textContent = `Menyediakan ZIP… ${i}/${n}`) });
        saveBlob(blob, `kenangan-${slug}.zip`);
        status.textContent = `Siap: ${counts.gambar} gambar, ${counts.video} video, ${counts.suara} nota suara, ${counts.ucapan} ucapan (${counts.kad} kad) (${(blob.size / 1048576).toFixed(1)} MB).`;
      } catch (err) { console.error(err); status.textContent = "ZIP tidak dapat disediakan. Cuba lagi."; }
      btn.disabled = false;
    } }, icon("download"), "Muat turun semua (ZIP)");
    zipPanel.replaceChildren(h("h2", { class: "serif" }, "Muat turun semua"), status, btn);
  }

  // one highlight video from the approved clips (recorded in this browser, in real time; keep the tab open)
  function drawReel(approved) {
    if (!feature(event, "reel")) {
      reelPanel.replaceChildren(h("h2", { class: "serif" }, "Video sorotan"), h("p", { class: "muted" }, "Satu video yang menggabungkan semua video dan boomerang tetamu tersedia dalam pakej Kenang Penuh."));
      return;
    }
    const clips = approved.filter((m) => (m.type === "video" || m.type === "boomerang") && m.mediaUrl).sort((a, b) => a.createdAt - b.createdAt);
    const photos = approved.filter((m) => (m.type === "photo" || m.type === "strip") && m.source !== "couple" && m.mediaUrl).sort((a, b) => a.createdAt - b.createdAt);
    if (reelPanel.dataset.busy) return;   // do not redraw over a render in progress
    const status = h("p", { class: "muted" }, clips.length ? `${clips.length} video dan boomerang akan digabungkan, mengikut masa.` : "Belum ada video atau boomerang yang diluluskan.");
    const result = h("div", { class: "reel-result" });
    const withPhotos = h("input", { type: "checkbox" });
    const length = h("select", {}, [["60", "Maksimum 1 minit"], ["120", "Maksimum 2 minit"], ["180", "Maksimum 3 minit"], ["300", "Maksimum 5 minit"]].map(([v, label]) => h("option", { value: v }, label)));
    length.value = "120";
    let abort = null;
    const btn = h("button", { class: "btn primary slim", disabled: !clips.length, onclick: async () => {
      if (abort) { abort.abort(); return; }
      abort = new AbortController();
      reelPanel.dataset.busy = "1";
      btn.replaceChildren("Batal");
      result.replaceChildren();
      try {
        const { blob, seconds, used, ext } = await buildReel({
          event, clips, photos: withPhotos.checked ? photos : [], maxSeconds: Number(length.value), signal: abort.signal,
          onProgress: ({ i, n, at, total }) => (status.textContent = `Merakam klip ${i}/${n} · ${clock(at)} / ${clock(total)}. Jangan tutup tab ini.`)
        });
        saveBlob(blob, `sorotan-${slug}.${ext}`);
        status.textContent = `Siap: ${clock(seconds)} · ${used} klip · ${(blob.size / 1048576).toFixed(1)} MB${ext === "webm" ? " · format WebM (tidak dimainkan oleh iPhone lama)" : ""}`;
        result.replaceChildren(h("video", { class: "clip", src: URL.createObjectURL(blob), controls: true, playsinline: true }));
      } catch (err) {
        status.textContent = err?.name === "AbortError" ? "Dibatalkan." : "Video sorotan tidak dapat disediakan pada pelayar ini. Cuba Chrome di komputer.";
        if (err?.name !== "AbortError") console.error(err);
      }
      abort = null; delete reelPanel.dataset.busy;
      btn.replaceChildren(icon("play"), "Sediakan video sorotan");
    } }, icon("play"), "Sediakan video sorotan");
    reelPanel.replaceChildren(
      h("h2", { class: "serif" }, "Video sorotan"),
      h("p", { class: "muted" }, "Gabungan video dan boomerang tetamu dalam satu video menegak, dengan kad tajuk dan nama tetamu. Ia dirakam di pelayar ini mengikut masa sebenar (video 2 minit mengambil 2 minit), jadi biarkan tab ini terbuka."),
      h("label", { class: "field" }, "Panjang", length),
      h("label", { class: "consent" }, withPhotos, h("span", {}, `Sertakan gambar tetamu (${photos.length}, 3 saat setiap satu)`)),
      status, btn, result);
  }

  // one mp3 of all voice notes, oldest first, with a chapter list (who starts when)
  function mergeControls(voices) {
    const btn = h("button", { class: "btn primary slim", onclick: async () => {
      btn.disabled = true;
      mergeStatus.replaceChildren(h("p", { class: "muted" }, "Menggabungkan…"));
      try {
        const ordered = [...voices].sort((a, b) => a.createdAt - b.createdAt);
        const { blob, chapters, seconds, skipped } = await mergeVoiceNotes(ordered, { onProgress: (i, n) => (mergeStatus.firstChild.textContent = `Menggabungkan nota suara… ${i}/${n}`) });
        saveBlob(blob, `nota-suara-${slug}.mp3`);
        mergeStatus.replaceChildren(
          h("p", { class: "muted" }, `Siap: ${clock(seconds)} · ${(blob.size / 1048576).toFixed(1)} MB${skipped ? ` · ${skipped} nota tidak dapat dibaca` : ""}`),
          h("ul", { class: "plain" }, chapters.map((c) => h("li", {}, `${clock(c.start)}  ${c.name}`))));
      } catch (err) { console.error(err); mergeStatus.replaceChildren(h("p", { class: "muted" }, "Tidak dapat menggabungkan nota suara pada pelayar ini.")); }
      btn.disabled = false;
    } }, icon("download"), "Gabung jadi satu fail (MP3)");
    return btn;
  }

  function playAll(voices) {
    player?.pause();
    let i = 0;
    const playNext = () => {
      if (i >= voices.length) return;
      player = new Audio(voices[i].mediaUrl);
      toast(`Memainkan: ${voices[i].name || "Tetamu"}`);
      i += 1;
      player.onended = playNext;
      player.play().catch(() => toast("Tekan sekali lagi untuk main"));
    };
    playNext();
  }

  /* ---------- settings ---------- */
  const auto = h("select", {},
    h("option", { value: "all" }, "Semua kenangan (gambar, video, suara, ucapan)"),
    h("option", { value: "text" }, "Ucapan bertulis sahaja"),
    h("option", { value: "off" }, "Tiada: saya luluskan sendiri"));
  auto.value = settings.autoApprove;
  auto.addEventListener("change", () => { store.setSettings(slug, { autoApprove: auto.value }); toast("Disimpan"); });
  const thanks = h("textarea", { rows: 3, maxlength: 240, placeholder: "Contoh: Terima kasih kerana hadir dan meraikan hari bahagia kami." }, settings.thanks);
  const saveThanks = h("button", { class: "btn light slim", onclick: () => { store.setSettings(slug, { thanks: thanks.value.trim() }); toast("Mesej terima kasih disimpan"); } }, "Simpan mesej");

  /* ---------- quiz "Teka pengantin" ---------- */
  const quizBox = h("textarea", { rows: 6, placeholder: "Di mana kami berjumpa? | Kolej | Pejabat* | Kenduri\nMakanan kegemaran kami? | Nasi lemak* | Pizza" }, quizToText(settings.quiz));
  const quizNote = h("p", { class: "muted" }, settings.quiz?.length ? `${settings.quiz.length} soalan disimpan.` : "Belum ada soalan.");
  const saveQuiz = h("button", { class: "btn light slim", onclick: () => {
    const parsed = parseQuiz(quizBox.value);
    store.setSettings(slug, { quiz: parsed });
    quizNote.textContent = parsed.length ? `${parsed.length} soalan disimpan. Butang "Teka Pengantin" muncul di halaman tetamu.` : "Tiada soalan sah. Tetamu tidak akan nampak kuiz.";
    toast("Kuiz disimpan");
  } }, "Simpan kuiz");

  /* ---------- memory lane: the couple's own throwback photos, approved straight away ---------- */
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

  load();

  return h("main", { class: "page wallpage adminpage" },
    h("header", { class: "bar" },
      h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: () => go(`/${slug}`) }, icon("back")),
      h("h1", { class: "serif" }, "Dashboard Pasangan")
    ),
    store.mode === "firebase"
      ? h("p", { class: "muted center" }, `Log masuk sebagai ${store.user?.email || ""} · `, h("a", { class: "link", href: "#", onclick: async (e) => { e.preventDefault(); await store.signOut(); go(`/${slug}`); } }, "Log keluar"))
      : h("p", { class: "muted center" }, "Mod demo: tanpa log masuk. Versi sebenar memerlukan log masuk pasangan."),
    expiryNote(event),
    stats,
    h("nav", { class: "quick" },
      h("button", { class: "btn light slim", onclick: () => go(`/${slug}/slideshow`) }, icon("play"), "Persembahan"),
      h("button", { class: "btn light slim", onclick: () => go(`/${slug}/standee`) }, icon("images"), "Standee QR"),
      h("button", { class: "btn light slim", onclick: () => go(`/${slug}/keepsake`) }, icon("download"), "Album"),
      h("button", { class: "btn light slim", onclick: () => go(`/${slug}/report`) }, icon("images"), "Laporan")),
    h("section", { class: "panel" },
      h("h2", { class: "serif" }, "Tetapan"),
      h("label", { class: "field" }, "Kelulusan automatik", auto),
      h("p", { class: "muted" }, "Pilihan \"Semua\" memaparkan kenangan di dinding sebaik sahaja dihantar, jadi anda tidak perlu menjaga telefon pada hari majlis. Anda masih boleh menyembunyikan apa-apa kemudian di bawah (\"Diluluskan\" › Sembunyi)."),
      h("label", { class: "field" }, "Mesej terima kasih untuk tetamu", thanks), saveThanks),
    h("section", { class: "panel" },
      h("h2", { class: "serif" }, "Teka pengantin (kuiz)"),
      h("p", { class: "muted" }, "Satu soalan setiap baris: Soalan | Pilihan A | Pilihan B* | Pilihan C. Tanda * menandakan jawapan betul (2 hingga 4 pilihan, maksimum 10 soalan)."),
      quizBox, quizNote, saveQuiz),
    h("section", { class: "panel" },
      h("h2", { class: "serif" }, "Imbas kembali"),
      h("p", { class: "muted" }, "Tambah gambar lama anda berdua sebelum majlis. Terus muncul di dinding."),
      h("label", { class: "field" }, "Kapsyen", laneCaption),
      h("button", { class: "btn light slim", onclick: () => laneFile.click() }, icon("images"), "Pilih gambar"), laneFile),
    zipPanel,
    reelPanel,
    playlist,
    bulk,
    list
  );
}

// Reminder of the access window: after it the wall, pictures and messages are deleted for good.
function expiryNote(event) {
  const at = expiresAt(event);
  if (at === null) return h("p", { class: "muted center" }, "Majlis demo: tidak tamat tempoh.");
  const left = daysLeft(event);
  const date = new Date(at).toLocaleDateString("ms-MY", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });
  return h("p", { class: `note${left <= 3 ? " warn" : ""}` }, `Akses tamat pada ${date} (${left} hari lagi). Muat turun gambar kegemaran anda sebelum itu: selepas tarikh ini semuanya dipadam.`);
}
