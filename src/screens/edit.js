import { h, icon, toast } from "../lib/dom.js";
import { isSignedOut, todayMyt } from "../lib/account-form.js";
import { editError, validateEventEdit, validateWeddingEdit } from "../lib/edit-form.js";
import { DECORATIONS, DECORATION_LABELS, THEME_LABELS, THEME_PRESETS, deriveTheme, inkProblem } from "../lib/themes.js";
import { cropCover } from "./cover-crop.js";
import { confirmDialog } from "../lib/confirm.js";
import { t } from "../lib/i18n.js";

// The couple changes their details after creating the wedding (/app/edit/<weddingId>): who and when, each event's name, date,
// hashtag and welcome greeting, the colours, and removing an event. The guest link (slug) is never editable: it is on printed QR codes.
// Runs inside the account page (account.js), which passes its helpers in `ctx`.
export async function editView(ctx, weddingId, { tab: startTab = "details" } = {}) {
  const { api, go, show, page, header, waiting, signIn, input, wide } = ctx;
  // Same labelled input as the account page, in the flat style (no side padding) because it sits inside a panel.
  const field = (label, el, hint) => ctx.field(label, el, hint, { flat: true });
  const back = () => go("/app");
  show(waiting(t("Ubah butiran")));
  let wedding;
  try { wedding = (await api.listWeddings()).find((w) => w.id === weddingId); } catch (e) {
    if (isSignedOut(e)) return signIn();
    console.error(e);
    show(page(header(t("Ubah butiran"), back), h("p", { class: "err center pad2" }, t("Tidak dapat memuatkan butiran.")),
      h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => editView(ctx, weddingId) }, t("Cuba lagi")))));
    return;
  }
  if (!wedding) { show(page(header(t("Ubah butiran"), back), h("p", { class: "err center pad2" }, t("Majlis itu tidak dijumpai.")))); return; }

  const today = todayMyt();
  // The editor saves on its own, and every change can be undone: a quiet status in the header, and for six seconds a bar with "Buat asal".
  const status = h("span", { class: "ed-status", role: "status" });
  const setStatus = (kind, text) => { status.className = `ed-status ${kind}`; status.replaceChildren(icon(kind === "saved" ? "check" : kind === "saving" ? "timer" : "alert"), text); };
  const undoBar = h("div", { class: "ed-undo", hidden: true, role: "status" });
  let undoTimer = 0;
  const offerUndo = (label, run) => {
    clearTimeout(undoTimer);
    undoBar.replaceChildren(h("span", {}, label), h("button", { type: "button", onclick: async () => {
      undoBar.hidden = true;
      try { await run(); toast(t("Dibuat asal")); editView(ctx, weddingId, { tab: activeTab }); } catch (e) { if (isSignedOut(e)) return signIn(); console.error(e); toast(editError(e)); }
    } }, t("Buat asal")));
    undoBar.hidden = false;
    undoTimer = setTimeout(() => { undoBar.hidden = true; }, 6000);
  };
  let queue = Promise.resolve();
  /** One change at a time, in order. `undo` puts back what was there; the error, if any, is shown under the field that caused it. */
  const commit = (label, errEl, work, undo) => (queue = queue.then(async () => {
    errEl.textContent = "";
    setStatus("saving", t("Menyimpan…"));
    try { await work(); setStatus("saved", t("Disimpan")); reloadPreview(); if (undo) offerUndo(label, undo); } catch (e) {
      if (isSignedOut(e)) return signIn();
      console.error(e);
      setStatus("error", t("Belum disimpan"));
      errEl.textContent = e instanceof TypeError ? t("Tiada sambungan internet. Perubahan ini belum disimpan.") : editError(e);
    }
  }));
  const showErrors = (f, errors) => { for (const [k, v] of Object.entries(f)) v.err.textContent = errors[k] || ""; };
  const values = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.input.value]));
  let activeTab = startTab;

  /* ---------- the couple ---------- */
  const wf = {
    partner1: field(t("Panggilan pengantin 1"), input({ type: "text", maxlength: 60, value: wedding.partner1 })),
    partner2: field(t("Panggilan pengantin 2"), input({ type: "text", maxlength: 60, value: wedding.partner2 })),
    partner1Full: field(t("Nama penuh 1 (pilihan)"), input({ type: "text", maxlength: 100, value: wedding.partner1Full || "" })),
    partner2Full: field(t("Nama penuh 2 (pilihan)"), input({ type: "text", maxlength: 100, value: wedding.partner2Full || "" })),
    weddingDate: field(t("Tarikh perkahwinan"), input({ type: "date", value: wedding.weddingDate || "" }), t("Tempoh dinding dikira dari tarikh majlis. Menukar tarikh ini mengubah bila dinding tamat.")),
    venue: field(t("Tempat (pilihan)"), input({ type: "text", maxlength: 120, value: wedding.venue || "" })),
    address: field(t("Alamat (pilihan)"), input({ type: "text", maxlength: 200, value: wedding.address || "" }))
  };
  const wErr = h("p", { class: "err center", role: "alert" });
  const weddingValues = (w) => ({ partner1: w.partner1, partner2: w.partner2, partner1Full: w.partner1Full || "", partner2Full: w.partner2Full || "", weddingDate: w.weddingDate || "", venue: w.venue || "", address: w.address || "" });
  const saveWedding = () => {
    const r = validateWeddingEdit(values(wf), wedding, today);
    showErrors(wf, r.errors);
    if (!r.ok) { wErr.textContent = ""; setStatus("error", t("Semak maklumat yang ditandakan")); return; }
    const before = validateWeddingEdit(weddingValues(wedding), wedding, today).payload;
    if (JSON.stringify(before) === JSON.stringify(r.payload)) return; // nothing changed
    return commit(t("Butiran disimpan"), wErr, async () => { wedding = { ...wedding, ...(await api.updateWedding(wedding.id, r.payload)), events: wedding.events }; }, async () => { await api.updateWedding(wedding.id, before); });
  };
  for (const v of Object.values(wf)) v.input.addEventListener("change", saveWedding);

  /* ---------- colours ---------- */
  let chosen = wedding.theme?.name || "royal-gold";
  let custom = { ink: wedding.theme?.name === "custom" ? wedding.theme.ink : "#1F3A5F", accent: wedding.theme?.name === "custom" ? wedding.theme.accent : "#C9A227" };
  const swatches = h("div", { class: "swatches", role: "radiogroup", "aria-label": t("Warna") });
  const customBox = h("div", { class: "custom-colours", hidden: chosen !== "custom" });
  const inkProblemEl = h("p", { class: "err", role: "alert" });
  const colourInput = (key, label) => {
    const el = h("input", { type: "color", value: custom[key] });
    el.addEventListener("input", () => { custom = { ...custom, [key]: el.value.toUpperCase() }; inkProblemEl.textContent = inkProblem(custom.ink); drawSwatches(); });
    el.addEventListener("change", () => { if (chosen === "custom") saveTheme(); }); // saved when the colour picker is closed
    return h("label", { class: "colour-pick" }, el, h("span", {}, label));
  };
  customBox.append(colourInput("ink", t("Warna utama (latar gelap)")), colourInput("accent", t("Warna emas / aksen")), inkProblemEl);
  const drawSwatches = () => {
    const themes = Object.entries(THEME_PRESETS).map(([name, th]) => [name, th]);
    const customTheme = deriveTheme({ ...custom });
    swatches.replaceChildren(...[...themes, ["custom", customTheme]].map(([name, th]) =>
      h("button", { class: `swatch${chosen === name ? " on" : ""}`, role: "radio", "aria-checked": String(chosen === name), onclick: () => { chosen = name; customBox.hidden = chosen !== "custom"; inkProblemEl.textContent = chosen === "custom" ? inkProblem(custom.ink) : ""; drawSwatches(); saveTheme(); } },
        h("span", { class: "chips", "aria-hidden": "true", style: `background:linear-gradient(90deg,${th.ink} 0 34%,${th.accent} 34% 67%,${th.paper} 67%)` }),
        h("strong", {}, t(THEME_LABELS[name])))));
  };
  drawSwatches();
  let deco = wedding.theme?.decoration || "minimal";
  const decoBox = h("div", { class: "swatches", role: "radiogroup", "aria-label": t("Hiasan") });
  const drawDeco = () => decoBox.replaceChildren(...DECORATIONS.map((name) =>
    h("button", { class: `swatch${deco === name ? " on" : ""}`, role: "radio", "aria-checked": String(deco === name), onclick: () => { deco = name; drawDeco(); saveTheme(); } },
      h("span", { class: `deco-sample deco-${name}`, "aria-hidden": "true" }),
      h("strong", {}, t(DECORATION_LABELS[name])))));
  drawDeco();
  const tErr = h("p", { class: "err center", role: "alert" });
  const saveTheme = () => {
    if (chosen === "custom" && inkProblem(custom.ink)) { tErr.textContent = inkProblem(custom.ink); setStatus("error", t("Semak warna")); return; }
    tErr.textContent = "";
    const theme = chosen === "custom" ? deriveTheme({ ...custom, decoration: deco }) : { ...THEME_PRESETS[chosen], decoration: deco };
    const before = wedding.theme;
    return commit(t("Rupa disimpan"), tErr, async () => {
      wedding = { ...wedding, ...(await api.updateWedding(wedding.id, { theme })), events: wedding.events };
    }, async () => { await api.updateWedding(wedding.id, { theme: before }); });
  };

  /* ---------- one link for every event of this wedding ---------- */
  const hubUrl = `${location.origin}/w/${wedding.slug}`;
  const hubPanel = h("section", { class: "panel" },
    h("h2", { class: "serif" }, t("Satu pautan untuk semua majlis")),
    h("p", { class: "muted" }, t("Berguna bila ada lebih daripada satu majlis (cth. akad dan resepsi): tetamu memilih majlis mereka di satu halaman.")),
    h("code", { class: "hub-url" }, hubUrl),
    h("div", { class: "btnrow" },
      h("button", { class: "btn light slim", onclick: async () => { try { await navigator.clipboard.writeText(hubUrl); toast(t("Pautan disalin")); } catch { toast(t("Tidak dapat menyalin pautan.")); } } }, t("Salin pautan")),
      h("button", { class: "btn light slim", onclick: () => window.open(`/w/${wedding.slug}`, "_blank", "noopener") }, t("Buka"))));

  /* ---------- live preview: the real guest pages, in a phone frame ---------- */
  let previewView = "welcome";
  const firstSlug = (wedding.events || [])[0]?.slug;
  const frame = h("iframe", { class: "pv-frame", title: t("Pratonton halaman tetamu"), loading: "lazy" });
  const previewUrl = () => {
    const q = `?preview=1${previewView === "welcome" ? "&welcome=1" : ""}&t=${Date.now()}`;
    return `/${firstSlug}${previewView === "wall" ? "/wall" : ""}${q}`;
  };
  const pvTabs = h("div", { class: "chips" });
  const drawPvTabs = () => pvTabs.replaceChildren(...[["welcome", t("Sambutan")], ["page", t("Halaman")], ["wall", t("Dinding")]].map(([id, label]) =>
    h("button", { class: previewView === id ? "on" : "", "aria-pressed": String(previewView === id), onclick: () => { previewView = id; drawPvTabs(); reloadPreview(); } }, label)));
  function reloadPreview() { if (firstSlug) frame.src = previewUrl(); }
  const previewPanel = firstSlug
    ? h("section", { class: "panel" }, h("h2", { class: "serif" }, t("Pratonton")), h("p", { class: "muted" }, t("Halaman tetamu sebenar. Ia dikemas kini sebaik perubahan disimpan.")), pvTabs, h("div", { class: "pv-phone" }, frame))
    : null;
  drawPvTabs();

  /* ---------- each event ---------- */
  const eventCard = (e) => {
    const ef = {
      name: field(t("Nama majlis"), input({ type: "text", maxlength: 80, value: e.name })),
      date: field(t("Tarikh majlis"), input({ type: "date", value: e.date || "" }), t("Dinding aktif beberapa hari selepas tarikh ini.")),
      hashtag: field(t("Hashtag (pilihan)"), input({ type: "text", maxlength: 31, value: e.hashtag || "", placeholder: "#AimanAlyana", autocapitalize: "none", spellcheck: "false" })),
      time: field(t("Masa mula (pilihan)"), input({ type: "time", value: e.settings?.time || "" }), t("Dipaparkan di halaman tetamu.")),
      location: field(t("Tempat majlis ini (pilihan)"), input({ type: "text", maxlength: 120, value: e.settings?.location || "", placeholder: wedding.venue || "Dewan Seri Endon" }), t("Biarkan kosong untuk guna tempat perkahwinan di atas.")),
      welcome: field(t("Ucapan sambutan (pilihan)"), h("textarea", { rows: 3, maxlength: 280, placeholder: t("Contoh: Terima kasih kerana meraikan hari bahagia kami.") }, e.settings?.welcome || ""), t("Dipaparkan di halaman tetamu, di bawah nama anda."))
    };
    const err = h("p", { class: "err center", role: "alert" });
    const welcomeScreen = h("input", { type: "checkbox", checked: e.settings?.welcomeScreen === true });
    // the cover photo saves by itself as soon as it is cropped: it does not wait for t("Simpan majlis")
    const coverBox = h("div", { class: "cover-box" });
    const coverFile = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", hidden: true });
    const drawCover = () => {
      const remove = h("button", { class: "btn light slim danger", onclick: async () => {
        err.textContent = "";
        try { e = await api.removeCover(e.id); toast(t("Gambar dibuang")); drawCover(); reloadPreview(); } catch (x) {
          if (isSignedOut(x)) return signIn();
          console.error(x); err.textContent = editError(x);
        }
      } }, t("Buang gambar"));
      coverBox.replaceChildren(
        e.coverUrl ? h("img", { class: "cover-prev", src: e.coverUrl, alt: t("Gambar muka depan") }) : h("div", { class: "cover-prev empty" }, t("Belum ada gambar muka depan")),
        h("div", { class: "btnrow" }, h("button", { class: "btn light slim", onclick: () => coverFile.click() }, e.coverUrl ? t("Tukar gambar") : t("Pilih gambar")), e.coverUrl ? remove : null));
    };
    coverFile.addEventListener("change", async () => {
      const file = coverFile.files[0];
      coverFile.value = "";
      if (!file) return;
      err.textContent = "";
      const cropped = await cropCover(file);
      if (!cropped) return;
      try { e = await api.setCover(e.id, cropped); toast(t("Gambar disimpan")); drawCover(); reloadPreview(); } catch (x) {
        if (isSignedOut(x)) return signIn();
        console.error(x);
        err.textContent = x.code === "too_large" ? t("Gambar terlalu besar.") : x.code === "unsupported_media" ? t("Gunakan gambar JPG, PNG atau WebP.") : editError(x);
      }
    });
    drawCover();
    const eventValues = (x) => ({ name: x.name, date: x.date || "", hashtag: x.hashtag || "", time: x.settings?.time || "", location: x.settings?.location || "", welcome: x.settings?.welcome || "", welcomeScreen: x.settings?.welcomeScreen === true });
    const saveEvent = () => {
      const r = validateEventEdit({ ...values(ef), welcomeScreen: welcomeScreen.checked }, e, today);
      showErrors(ef, r.errors);
      if (!r.ok) { err.textContent = ""; setStatus("error", t("Semak maklumat yang ditandakan")); return; }
      const b = validateEventEdit(eventValues(e), e, today);
      if (JSON.stringify({ p: b.payload, s: b.settings }) === JSON.stringify({ p: r.payload, s: r.settings })) return; // nothing changed
      const id = e.id;
      return commit(t("Majlis disimpan"), err, async () => { e = await api.updateEvent(id, { ...r.payload, settings: r.settings }); },
        async () => { await api.updateEvent(id, { ...b.payload, settings: b.settings }); });
    };
    for (const v of Object.values(ef)) v.input.addEventListener("change", saveEvent);
    welcomeScreen.addEventListener("change", saveEvent);
    // Guests can send memories while this is on. Switching it off closes uploads (the wall can still be viewed); it can be undone at once.
    const uploads = h("input", { type: "checkbox", checked: e.acceptingUploads !== false });
    uploads.addEventListener("change", () => {
      const next = uploads.checked, id = e.id;
      commit(next ? t("Muat naik dibuka") : t("Muat naik ditutup"), err, async () => { e = await api.updateEvent(id, { acceptingUploads: next }); }, async () => { await api.updateEvent(id, { acceptingUploads: !next }); });
    });
    const del = h("button", { class: "btn light slim danger" }, t("Padam majlis ini"));
    del.addEventListener("click", async () => {
      if (!(await confirmDialog({ title: t('Padam "{name}"?', { name: e.name }), text: t("Pautan dan kod QR majlis ini akan berhenti berfungsi dan kenangannya akan dipadam. Tempat majlis ini tidak dikembalikan kepada pakej anda. Ini tidak boleh dibatalkan."), confirmLabel: t("Padam majlis"), danger: true }))) return;
      err.textContent = ""; del.disabled = true;
      try { await api.deleteEvent(e.id); toast(t("Majlis dipadam")); editView(ctx, weddingId); } catch (x) {
        if (isSignedOut(x)) return signIn();
        console.error(x); err.textContent = editError(x); del.disabled = false;
      }
    });
    return h("section", { class: "panel" },
      h("h2", { class: "serif" }, e.name),
      h("p", { class: "muted" }, t("Pautan:"), " ", h("code", {}, `/${e.slug}`), t("(tidak boleh ditukar kerana ia ada pada kod QR)")),
      h("p", { class: "muted" }, t("Gambar muka depan (dipaparkan di halaman tetamu)")), coverBox, coverFile,
      ef.name.node, ef.date.node, ef.time.node, ef.location.node, ef.hashtag.node, ef.welcome.node,
      h("label", { class: "consent slim" }, welcomeScreen, h("span", {}, t("Papar skrin sambutan dahulu (nama anda, ucapan dan butang Masuk) sebelum halaman tetamu"))),
      h("label", { class: "consent slim" }, uploads, h("span", {}, t("Tetamu boleh menghantar kenangan. Matikan untuk berhenti menerima kenangan baharu; dinding masih boleh dilihat."))),
      err,
      h("div", { class: "btnrow" }, h("button", { class: "hh-link", onclick: () => window.open(`/${e.slug}`, "_blank", "noopener") }, t("Lihat halaman tetamu")), del));
  };

  const TABS = [["details", t("Butiran")], ["look", t("Rupa")], ["events", t("Acara")], ["preview", t("Pratonton")]];
  const panes = {
    details: [h("section", { class: "panel" }, h("h2", { class: "serif" }, t("Pasangan")),
      h("div", { class: "two" }, wf.partner1.node, wf.partner2.node),
      h("div", { class: "two" }, wf.partner1Full.node, wf.partner2Full.node),
      wf.weddingDate.node, wf.venue.node, wf.address.node, wErr)],
    look: [h("section", { class: "panel" }, h("h2", { class: "serif" }, t("Warna halaman tetamu")), swatches, customBox,
      h("h2", { class: "serif sub-h" }, t("Hiasan halaman")), decoBox, tErr), hubPanel],
    events: (wedding.events || []).map(eventCard),
    preview: []
  };
  const tabBar = h("div", { class: "ed-tabs", role: "tablist" });
  const body = h("div", { class: "ed-main" });
  const aside = h("aside", { class: "ed-aside" }, previewPanel);
  const drawTab = () => {
    tabBar.replaceChildren(...TABS.map(([k, label]) => h("button", { type: "button", role: "tab", "aria-selected": String(activeTab === k), class: `${activeTab === k ? "on" : ""}${k === "preview" ? " ed-ptab" : ""}`, onclick: () => { activeTab = k; drawTab(); } }, label)));
    body.replaceChildren(...(panes[activeTab] || []));
    aside.classList.toggle("show", activeTab === "preview");
    body.hidden = activeTab === "preview" && matchMedia("(max-width: 979px)").matches;
  };
  drawTab();
  setStatus("saved", t("Semua disimpan"));
  show(wide(page(
    header(t("Ubah butiran"), back, status),
    tabBar,
    h("div", { class: "ed-grid" }, body, aside),
    undoBar)));
  reloadPreview();
}
