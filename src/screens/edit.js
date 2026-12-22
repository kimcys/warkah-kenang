import { kindInfo } from "../../shared/event-kinds.ts";
import { managementTrail } from "../lib/management-trail.js";
import { managementReturnPath, dashboardPath, eventToolPath, accountEventPath } from "../lib/dashboard-navigation.js";
import { h, icon, toast } from "../lib/dom.js";
import { isSignedOut, todayMyt } from "../lib/account-form.js";
import { editError, validateEventEdit, validateWeddingEdit } from "../lib/edit-form.js";
import { PALETTE_REFERENCES, REFERENCE_PALETTE_IDS, THEME_LABELS, THEME_PAPER, THEME_PRESETS, deriveTheme, inkProblem } from "../lib/themes.js";
import { cropCover } from "./cover-crop.js";
import { confirmDialog } from "../lib/confirm.js";
import { greetingPicker } from "../../vendor/warkah-ui/index.js";
import { t, getLang, setEventKind } from "../lib/i18n.js";
import { uiSaveIndicator } from "../lib/ui.js";
import { editorSaves } from "../lib/editor-saves.js";

// The couple changes their details after creating the wedding (/app/edit/<weddingId>): who and when, each event's name, date,
// hashtag and welcome greeting, the colours, and removing an event. The guest link (slug) is never editable: it is on printed QR codes.
// Runs inside the account page (account.js), which passes its helpers in `ctx`.
export async function editView(ctx, weddingId, { tab: startTab = "details", eventSlug, returnTab = "ringkasan", returnTo = "dashboard", draft } = {}) {
  if (ctx.isActive?.() === false) return;
  const { api, go, show, page, header, waiting, signIn, input, wide } = ctx;
  // Same labelled input as the account page, in the flat style (no side padding) because it sits inside a panel.
  const field = (label, el, hint) => ctx.field(label, el, hint, { flat: true });
  const back = () => go(eventSlug ? managementReturnPath(eventSlug, { returnTo, returnTab }) : "/app");
  show(waiting(t("Ubah butiran")));
  let wedding;
  try { wedding = (await api.listWeddings()).find((w) => w.id === weddingId); } catch (e) {
    if (isSignedOut(e)) return signIn();
    console.error(e);
    show(page(header(t("Ubah butiran"), back), h("p", { class: "err center pad2" }, t("Tidak dapat memuatkan butiran.")),
      h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => editView(ctx, weddingId, { tab: startTab, eventSlug, returnTab, returnTo }) }, t("Cuba lagi")))));
    return;
  }
  if (ctx.isActive?.() === false) return;
  if (!wedding) { show(page(header(t("Ubah butiran"), back), h("p", { class: "err center pad2" }, t("Majlis itu tidak dijumpai.")))); return; }
  // The words on this page follow the kind of event ("Butiran pasangan" for a wedding, the host for anything else).
  setEventKind(wedding.kind);
  const twoNames = kindInfo(wedding.kind).twoNames;
  if (!(wedding.events || []).some((e) => e.slug === eventSlug)) eventSlug = wedding.events?.[0]?.slug;
  ctx.ownerContext?.({ weddings: [wedding], slug: eventSlug, section: "editor", returnTab, editTab: startTab });

  const today = todayMyt();
  const scope = new AbortController();
  // The editor saves on its own, and every change can be undone: a quiet status in the header, and for six seconds a bar with "Buat asal".
  let draftDirty = false, retryDrafts = () => {};
  const saveIndicator = uiSaveIndicator({ state: "saved", onRetry: () => draftDirty ? retryDrafts() : saves.retry() });
  const status = saveIndicator.el;
  const invalid = new Set();
  const setStatus = (kind, text) => { saveIndicator.update(kind === "error" ? "error" : kind, text); status.querySelector("button").hidden = kind !== "error" || (!saves.state().failures.length && !draftDirty); };
  const saves = editorSaves(({ state, failures }) => setStatus(state === "saved" && invalid.size ? "error" : state, state === "saved" && invalid.size ? t("Semak maklumat yang ditandakan") : state === "error" ? t("{n} perubahan belum disimpan", { n: failures.length }) : t(state === "saving" ? "Menyimpan…" : "Semua disimpan")));
  const undoBar = h("div", { class: "ed-undo", hidden: true, role: "status" });
  let undoTimer = 0;
  const offerUndo = (label, run) => {
    clearTimeout(undoTimer);
    undoBar.replaceChildren(h("span", {}, label), h("button", { type: "button", onclick: async () => {
      undoBar.hidden = true;
      try { await run(); toast(t("Dibuat asal")); editView(ctx, weddingId, { tab: activeTab, eventSlug, returnTab, returnTo }); } catch (e) { if (isSignedOut(e)) return signIn(); console.error(e); toast(editError(e)); }
    } }, t("Buat asal")));
    undoBar.hidden = false;
    undoTimer = setTimeout(() => { undoBar.hidden = true; }, 6000);
  };
  /** One change at a time, in order. `undo` puts back what was there; the error, if any, is shown under the field that caused it. */
  const commit = (label, errEl, work, undo, key = errEl) => saves.enqueue({ key, run: work,
    onSuccess: () => { errEl.textContent = ""; ctx.ownerContext?.({ weddings: [wedding], slug: eventSlug, section: "editor", returnTab, editTab: activeTab }); reloadPreview(); if (undo) offerUndo(label, undo); },
    onFailure: (e) => { if (isSignedOut(e)) return signIn(); errEl.textContent = e instanceof TypeError ? t("Tiada sambungan internet. Perubahan ini belum disimpan.") : e.code === "too_large" ? t("Gambar terlalu besar.") : e.code === "unsupported_media" ? t("Gunakan gambar JPG, PNG atau WebP.") : editError(e); },
  });
  const showErrors = (f, errors) => {
    Object.keys(errors).length ? invalid.add(f) : invalid.delete(f);
    for (const [k, v] of Object.entries(f)) {
      v.err.textContent = errors[k] || "";
      v.input.setAttribute("aria-invalid", String(!!errors[k]));
      // A validation error must remain discoverable when its optional section is collapsed.
      if (errors[k]) for (let section = v.node.closest("details"); section; section = section.parentElement?.closest("details")) section.open = true;
    }
  };
  const values = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.input.value]));
  let activeTab = ["details", "look", "events", "preview"].includes(startTab) ? startTab : "details";
  const intro = (title, description) => h("div", { class: "ed-intro" }, h("h2", { class: "serif" }, title), h("p", { class: "muted" }, description));
  const disclosure = (title, description, ...children) => h("details", { class: "ed-disclosure" },
    h("summary", {}, h("span", {}, h("strong", {}, title), description ? h("span", { class: "ed-summary-hint muted" }, description) : null)),
    h("div", { class: "ed-disclosure-body" }, ...children));

  /* ---------- the couple ---------- */
  const wf = {
    partner1: field(twoNames ? t("Panggilan pengantin 1") : kindInfo(wedding.kind).nameLabel[getLang() === "en" ? "en" : "ms"], input({ type: "text", maxlength: 60, value: wedding.partner1 })),
    partner2: field(t("Panggilan pengantin 2"), input({ type: "text", maxlength: 60, value: wedding.partner2 })),
    partner1Full: field(t("Nama penuh 1 (pilihan)"), input({ type: "text", maxlength: 100, value: wedding.partner1Full || "" })),
    partner2Full: field(t("Nama penuh 2 (pilihan)"), input({ type: "text", maxlength: 100, value: wedding.partner2Full || "" })),
    weddingDate: field(t("Tarikh perkahwinan"), input({ type: "date", value: wedding.weddingDate || "" }), t("Tarikh ini digunakan oleh majlis yang tidak mempunyai tarikh sendiri.")),
    venue: field(t("Tempat (pilihan)"), input({ type: "text", maxlength: 120, value: wedding.venue || "" })),
    address: field(t("Alamat (pilihan)"), input({ type: "text", maxlength: 200, value: wedding.address || "" }))
  };
  if (draft?.wedding) for (const [key, value] of Object.entries(draft.wedding)) if (wf[key]) wf[key].input.value = value;
  const wErr = h("p", { class: "err center", role: "alert" });
  const weddingValues = (w) => ({ partner1: w.partner1, partner2: w.partner2, partner1Full: w.partner1Full || "", partner2Full: w.partner2Full || "", weddingDate: w.weddingDate || "", venue: w.venue || "", address: w.address || "" });
  const saveWedding = () => {
    const r = validateWeddingEdit(values(wf), wedding, today);
    showErrors(wf, r.errors);
    if (!r.ok) { wErr.textContent = ""; setStatus("error", t("Semak maklumat yang ditandakan")); return; }
    if (JSON.stringify(validateWeddingEdit(weddingValues(wedding), wedding, today).payload) === JSON.stringify(r.payload)) return;
    let before;
    return commit(t("Butiran disimpan"), wErr, async () => { before = validateWeddingEdit(weddingValues(wedding), wedding, today).payload; wedding = { ...wedding, ...(await api.updateWedding(wedding.id, r.payload)) }; }, async () => { await api.updateWedding(wedding.id, before); });
  };
  for (const v of Object.values(wf)) v.input.addEventListener("change", saveWedding);

  /* ---------- colours ---------- */
  let chosen = draft?.chosen || wedding.theme?.name || "royal-gold";
  let custom = draft?.custom || { ink: wedding.theme?.name === "custom" ? wedding.theme.ink : "#1F3A5F", accent: wedding.theme?.name === "custom" ? wedding.theme.accent : "#C9A227" };
  const swatches = h("div", { class: "ed-palettes", role: "radiogroup", "aria-label": t("Warna") });
  const customBox = h("div", { class: "custom-colours ed-custom", hidden: chosen !== "custom" });
  const inkProblemEl = h("p", { class: "err", role: "alert" });
  const paletteRows = new Map();
  const colourInput = (key, label) => {
    const el = h("input", { type: "color", value: custom[key] });
    el.addEventListener("input", () => { custom = { ...custom, [key]: el.value.toUpperCase() }; inkProblemEl.textContent = inkProblem(custom.ink); updateSwatches(); });
    el.addEventListener("change", () => { if (chosen === "custom") saveTheme(); });
    return h("label", { class: "colour-pick" }, el, h("span", {}, label));
  };
  customBox.append(colourInput("ink", t("Warna utama (latar gelap)")), colourInput("accent", t("Warna aksen")), inkProblemEl);
  const paletteStrip = (name, th) => {
    const colours = PALETTE_REFERENCES[name]?.swatches || [th.ink, th.accent, th.soft, THEME_PAPER];
    return h("span", { class: "ed-palette-strip", "aria-hidden": "true" }, ...colours.map(colour => h("span", { style: `background:${colour}` })));
  };
  const paletteRow = (name) => {
    const theme = name === "custom" ? deriveTheme(custom) : THEME_PRESETS[name];
    const radio = h("input", { type: "radio", name: "guest-palette", value: name, checked: chosen === name });
    const strip = paletteStrip(name, theme);
    const row = h("label", { class: `ed-palette${chosen === name ? " on" : ""}` }, radio,
      h("span", { class: "ed-palette-content" }, h("strong", {}, t(THEME_LABELS[name])), strip));
    paletteRows.set(name, { row, radio, strip });
    radio.addEventListener("change", () => {
      if (!radio.checked) return;
      chosen = name; customBox.hidden = chosen !== "custom";
      inkProblemEl.textContent = chosen === "custom" ? inkProblem(custom.ink) : "";
      updateSwatches(); saveTheme();
    });
    return row;
  };
  const updateSwatches = () => {
    if (legacyNote) legacyNote.hidden = true;
    for (const [name, { row, radio, strip }] of paletteRows) {
      row.classList.toggle("on", chosen === name); radio.checked = chosen === name;
      if (name === "custom") strip.replaceChildren(...paletteStrip(name, deriveTheme(custom)).childNodes);
    }
  };
  const legacyNote = !THEME_PRESETS[chosen] && chosen !== "custom"
    ? h("div", { class: "ed-saved-palette" }, h("strong", {}, t("Warna tersimpan")),
      paletteStrip(chosen, wedding.theme), h("p", { class: "muted" }, t("Warna sedia ada dikekalkan. Pilih palet baharu hanya jika anda mahu menukarnya."))) : null;
  if (legacyNote) swatches.append(legacyNote);
  const allPalettes = ["royal-gold", ...REFERENCE_PALETTE_IDS];
  swatches.append(h("div", { class: "ed-palette-grid" }, ...allPalettes.map(paletteRow)), paletteRow("custom"), customBox,
    h("p", { class: "wk-owner-hint" }, t("Semua palet mengekalkan kertas krim putih pada halaman tetamu.")));
  // Save these as custom colours so existing guest pages, exports and clients understand them.
  const pilotColours = [
    ["B7 · Renda Bunga Raya", "#403956", "#B54958"],
    ["F1 · Taman Kelopak", "#524133", "#BF7481"],
    ["C6 · Jalur Reben", "#224784", "#689CC5"]
  ];
  const matchKad = h("details",{class:"wk-owner-disclosure"},
    h("summary",{},getLang()==="en"?"Match Warkah Kad colours":"Padankan warna Warkah Kad"),
    h("div",{class:"ed-palette-grid"},...pilotColours.map(([name,ink,accent]) =>
      h("button",{type:"button",class:"ed-palette",onclick:()=>{
        chosen="custom";
        custom={ink,accent};
        customBox.hidden=false;
        const inputs=customBox.querySelectorAll("input");
        inputs[0].value=ink;
        inputs[1].value=accent;
        inkProblemEl.textContent=inkProblem(ink);
        updateSwatches();
        saveTheme();
      }},h("span",{class:"ed-palette-content"},name,paletteStrip("custom",deriveTheme({ink,accent})))))));
  const tErr = h("p", { class: "err center", role: "alert" });
  const saveTheme = () => {
    if (chosen === "custom" && inkProblem(custom.ink)) { invalid.add(tErr); tErr.textContent = inkProblem(custom.ink); setStatus("error", t("Semak warna")); return; }
    invalid.delete(tErr);
    tErr.textContent = "";
    const decoration = wedding.theme?.decoration || "minimal";
    const theme = chosen === "custom" ? deriveTheme({ ...custom, decoration }) : { ...THEME_PRESETS[chosen], decoration };
    let before;
    return commit(t("Rupa disimpan"), tErr, async () => {
      before = wedding.theme;
      wedding = { ...wedding, ...(await api.updateWedding(wedding.id, { theme })), events: wedding.events };
    }, async () => { await api.updateWedding(wedding.id, { theme: before }); });
  };

  /* ---------- one link for every event of this wedding ---------- */
  const hubUrl = `${location.origin}/w/${wedding.slug}`;
  const hubPanel = disclosure(t("Satu pautan untuk semua majlis"),
    t("Berguna bila ada lebih daripada satu majlis (cth. akad dan resepsi): tetamu memilih majlis mereka di satu halaman."),
    h("code", { class: "hub-url" }, hubUrl),
    h("div", { class: "btnrow" },
      h("button", { class: "btn light slim", onclick: async () => { try { await navigator.clipboard.writeText(hubUrl); toast(t("Pautan disalin")); } catch { toast(t("Tidak dapat menyalin pautan.")); } } }, t("Salin pautan")),
      h("a", { class: "btn light slim", href: `/w/${wedding.slug}`, target: "_blank", rel: "noopener" }, t("Buka"))));

  /* ---------- live preview: the real guest pages, in a phone frame ---------- */
  let previewView = ["welcome", "page", "wall"].includes(draft?.previewView) ? draft.previewView : "welcome";
  const selectedEvent = (wedding.events || []).find((e) => e.slug === eventSlug);
  const firstSlug = selectedEvent?.slug || (wedding.events || [])[0]?.slug;
  const frame = h("iframe", { class: "pv-frame", title: t("Pratonton halaman tetamu"), loading: "lazy" });
  const previewScreen = h("div", { class: "pv-screen", "aria-busy": "true" }, frame);
  const previewPhone = h("div", { class: "pv-phone" }, previewScreen);
  // One actual 390px guest viewport, scaled to the measured screen rather than a fixed multiplier.
  // Measuring the inner screen avoids bezel, border-box and hidden-tab sizing differences.
  let previewDisposed = false;
  const fitPreview = () => { const width = previewScreen.getBoundingClientRect().width; if (!previewDisposed && width > 0) frame.style.transform = `scale(${width / 390})`; };
  const previewObserver = typeof ResizeObserver === "function" ? new ResizeObserver(fitPreview) : null;
  previewObserver?.observe(previewScreen);
  window.addEventListener("resize", fitPreview, { signal: scope.signal });
  frame.addEventListener("load", () => { if (!previewDisposed) { previewScreen.setAttribute("aria-busy", "false"); fitPreview(); } }, { signal: scope.signal });
  const previewUrl = () => {
    const q = `?preview=1${previewView === "welcome" ? "&welcome=1" : ""}&t=${Date.now()}`;
    return `/${firstSlug}${previewView === "wall" ? "/wall" : ""}${q}`;
  };
  const pvTabs = h("div", { class: "chips pv-views", role: "group", "aria-label": t("Pratonton halaman tetamu") });
  const drawPvTabs = () => pvTabs.replaceChildren(...[["welcome", t("Sambutan")], ["page", t("Halaman")], ["wall", t("Dinding")]].map(([id, label]) =>
    h("button", { type: "button", "data-preview-view": id, class: previewView === id ? "on" : "", "aria-pressed": String(previewView === id), onclick: () => { if (previewView === id) return; previewView = id; drawPvTabs(); pvTabs.querySelector(`[data-preview-view="${id}"]`)?.focus({ preventScroll: true }); reloadPreview(); } }, label)));
  function reloadPreview() { if (firstSlug && !previewDisposed) { previewScreen.setAttribute("aria-busy", "true"); frame.src = previewUrl(); externalPreview.href = frame.src; fitPreview(); } }
  const externalPreview = h("a", { class: "link", href: firstSlug ? previewUrl() : "#", target: "_blank", rel: "noopener" }, t("Buka pratonton dalam tab baharu"));
  const previewPanel = firstSlug
    ? h("section", { class: "panel pv-panel" }, h("h2", { class: "serif" }, t("Pratonton")), h("p", { class: "muted" }, t("Halaman tetamu sebenar. Ia dikemas kini sebaik perubahan disimpan.")), pvTabs, h("div", { class: "pv-tools" }, externalPreview, h("button", { type: "button", class: "pv-reload", onclick: reloadPreview }, icon("flip"), t("Muat semula"))), h("div", { class: "pv-stage" }, previewPhone))
    : null;
  drawPvTabs();

  /* ---------- each event ---------- */
  const eventDrafts = new Map(), eventSavers = [];
  const eventCard = (e) => {
    const keepEvent = (next) => { e = next; wedding.events = wedding.events.map((saved) => saved.id === e.id ? e : saved); };
    const ef = {
      name: field(t("Nama majlis"), input({ type: "text", maxlength: 80, value: e.name })),
      date: field(t("Tarikh majlis"), input({ type: "date", value: e.date || "" }), t("Dinding aktif beberapa hari selepas tarikh ini.")),
      hashtag: field(t("Hashtag (pilihan)"), input({ type: "text", maxlength: 31, value: e.hashtag || "", placeholder: "#AimanAlyana", autocapitalize: "none", spellcheck: "false" })),
      time: field(t("Masa mula (pilihan)"), input({ type: "time", value: e.settings?.time || "" }), t("Dipaparkan di halaman tetamu.")),
      location: field(t("Tempat majlis ini (pilihan)"), input({ type: "text", maxlength: 120, value: e.settings?.location || "", placeholder: wedding.venue || "Dewan Seri Endon" }), t("Biarkan kosong untuk guna tempat perkahwinan di atas.")),
      welcome: field(t("Ucapan sambutan (pilihan)"), h("textarea", { rows: 3, maxlength: 280, placeholder: t("Contoh: Terima kasih kerana meraikan hari bahagia kami.") }, e.settings?.welcome || ""), t("Dipaparkan di halaman tetamu, di bawah nama anda."))
    };
    const savedDraft = draft?.events?.[e.id];
    if (savedDraft) for (const [key, value] of Object.entries(savedDraft)) if (ef[key]) ef[key].input.value = value;
    const err = h("p", { class: "err center", role: "alert" });
    const welcomeScreen = h("input", { type: "checkbox", checked: savedDraft?.welcomeScreen ?? e.settings?.welcomeScreen === true });
    eventDrafts.set(e.id, () => ({ ...values(ef), welcomeScreen: welcomeScreen.checked, acceptingUploads: uploads.checked }));
    // the cover photo saves by itself as soon as it is cropped: it does not wait for t("Simpan majlis")
    const coverBox = h("div", { class: "cover-box" });
    const coverFile = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", hidden: true });
    const drawCover = () => {
      const remove = h("button", { class: "btn light slim danger", onclick: async () => {
        commit(t("Gambar dibuang"), err, async () => { keepEvent(await api.removeCover(e.id)); drawCover(); }, null, `${e.id}:cover`);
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
      const cropped = await cropCover(file, { signal: scope.signal });
      if (!cropped) return;
      commit(t("Gambar disimpan"), err, async () => { keepEvent(await api.setCover(e.id, cropped)); drawCover(); }, null, `${e.id}:cover`);
    });
    drawCover();
    const eventValues = (x) => ({ name: x.name, date: x.date || "", hashtag: x.hashtag || "", time: x.settings?.time || "", location: x.settings?.location || "", welcome: x.settings?.welcome || "", welcomeScreen: x.settings?.welcomeScreen === true });
    const saveEvent = () => {
      const r = validateEventEdit({ ...values(ef), welcomeScreen: welcomeScreen.checked }, e, today);
      showErrors(ef, r.errors);
      if (!r.ok) { err.textContent = ""; setStatus("error", t("Semak maklumat yang ditandakan")); return; }
      let b = validateEventEdit(eventValues(e), e, today);
      if (JSON.stringify({ p: b.payload, s: b.settings }) === JSON.stringify({ p: r.payload, s: r.settings })) return; // nothing changed
      const id = e.id;
      return commit(t("Majlis disimpan"), err, async () => { b = validateEventEdit(eventValues(e), e, today); keepEvent(await api.updateEvent(id, { ...r.payload, settings: r.settings })); },
        async () => { await api.updateEvent(id, { ...b.payload, settings: b.settings }); }, `${id}:details`);
    };
    for (const v of Object.values(ef)) v.input.addEventListener("change", saveEvent);
    eventSavers.push(saveEvent);
    welcomeScreen.addEventListener("change", saveEvent);
    // Guests can send memories while this is on. Switching it off closes uploads (the wall can still be viewed); it can be undone at once.
    const uploads = h("input", { type: "checkbox", checked: savedDraft?.acceptingUploads ?? e.acceptingUploads !== false });
    const saveUploads = () => {
      const next = uploads.checked, id = e.id;
      if (next === (e.acceptingUploads !== false)) return;
      commit(next ? t("Muat naik dibuka") : t("Muat naik ditutup"), err, async () => { keepEvent(await api.updateEvent(id, { acceptingUploads: next })); }, async () => { await api.updateEvent(id, { acceptingUploads: !next }); }, `${id}:uploads`);
    };
    uploads.addEventListener("change", saveUploads); eventSavers.push(saveUploads);
    const del = h("button", { class: "btn light slim danger" }, t("Padam majlis ini"));
    del.addEventListener("click", async () => {
      if (!(await confirmDialog({ title: t('Padam "{name}"?', { name: e.name }), text: t("Pautan dan kod QR majlis ini akan berhenti berfungsi dan kenangannya akan dipadam. Tempat majlis ini tidak dikembalikan kepada pakej anda. Ini tidak boleh dibatalkan."), confirmLabel: t("Padam majlis"), danger: true }))) return;
      err.textContent = ""; del.disabled = true;
      try { await api.deleteEvent(e.id); toast(t("Majlis dipadam")); editView(ctx, weddingId); } catch (x) {
        if (isSignedOut(x)) return signIn();
        console.error(x); err.textContent = editError(x); del.disabled = false;
      }
    });
    const content = [
      h("div", { class: "ed-fields" }, ef.name.node, h("div", { class: "ed-field-pair" }, ef.date.node, ef.time.node), ef.location.node),
      disclosure(t("Gambar & sambutan"), t("Sesuaikan apa yang tetamu lihat semasa membuka pautan."),
        h("p", { class: "muted" }, t("Gambar muka depan (dipaparkan di halaman tetamu)")), coverBox, coverFile, greetingPicker(h, ef.welcome.input, getLang() === "en"), ef.welcome.node, ef.hashtag.node),
      disclosure(t("Pautan & pilihan majlis"), t("Pautan tetamu, penerimaan kenangan dan pemadaman."),
        h("p", { class: "muted" }, t("Pautan:"), " ", h("code", {}, `/${e.slug}`), " ", t("(tidak boleh ditukar kerana ia ada pada kod QR)")),
        e.eventCode ? h("p", { class: "wk-owner-hint" }, t("Kod majlis"), ": ", h("code", {}, e.eventCode)) : null,
        h("button", { type: "button", class: "wk-link", onclick: async () => { try { await navigator.clipboard.writeText(`${location.origin}/${e.slug}`); toast(t("Pautan disalin")); } catch { toast(t("Tidak dapat menyalin pautan.")); } } }, t("Salin pautan")),
        h("a", { class: "link", href: `/${e.slug}`, target: "_blank", rel: "noopener" }, t("Lihat halaman tetamu")),
        h("label", { class: "consent slim" }, uploads, h("span", {}, t("Tetamu boleh menghantar kenangan. Matikan untuk berhenti menerima kenangan baharu; dinding masih boleh dilihat."))),
        h("div", { class: "ed-delete" }, h("p", { class: "muted" }, t("Pemadaman kekal membuang pautan dan kenangan majlis ini.")), del)),
      err
    ];
    const isSelected = e.slug === (eventSlug || wedding.events?.[0]?.slug);
    if (isSelected) return h("section", { class: "panel ed-event", "data-event-slug": e.slug }, intro(e.name, t("Butiran khusus untuk majlis ini. Perubahan disimpan secara automatik.")), ...content);
    const other = disclosure(e.name, e.date || "", ...content);
    other.classList.add("ed-event"); other.dataset.eventSlug = e.slug;
    return other;
  };

  const TABS = [["details", t("Butiran")], ["look", t("Rupa")], ["events", t("Acara")], ["preview", t("Pratonton")]];
  const panes = {
    details: [h("section", { class: "panel" }, intro(t("Butiran pasangan"), t("Mulakan dengan nama, tarikh dan tempat. Perubahan disimpan secara automatik.")),
      h("div", { class: "ed-fields" }, twoNames ? h("div", { class: "ed-field-pair" }, wf.partner1.node, wf.partner2.node) : wf.partner1.node, wf.weddingDate.node, wf.venue.node),
      wErr)],
    look: [h("section", { class: "panel" }, intro(t("Warna halaman tetamu"), t("Pilih satu palet atau gunakan warna sendiri. Lihat hasilnya di pratonton.")), swatches, matchKad, tErr),
      eventSlug ? disclosure(t("Lagi kawalan rupa"), t("Bingkai, skrin majlis, ucapan terima kasih dan kod QR mempunyai kawalan sendiri."),
        ...[["frames", "Bingkai kamera"], ["frames", "Bingkai PNG sendiri"], ["screen", "Skrin majlis"], ["thanks", "Ucapan terima kasih"]].map(([anchor, label]) => h("a", { class: "wk-link", href: `${dashboardPath(eventSlug, "tetapan")}#settings-${anchor}`, onclick: (e) => { e.preventDefault(); go(`${dashboardPath(eventSlug, "tetapan")}#settings-${anchor}`); } }, t(label))),
        h("a", { class: "wk-link", href: eventToolPath(eventSlug, "standee", returnTab), onclick: (e) => { e.preventDefault(); go(eventToolPath(eventSlug, "standee", returnTab)); } }, t("Reka kod QR"))) : null],
    events: [...(wedding.events || [])].sort((a, b) => Number(b.slug === eventSlug) - Number(a.slug === eventSlug)).map(eventCard),
    preview: []
  };
  if (wedding.events?.length) panes.events.push(h("section", { class: "panel ed-hub" }, hubPanel));
  else panes.events.push(h("section", { class: "panel" }, intro(t("Belum ada majlis"), t("Kembali ke Majlis saya untuk mencipta majlis anda.")), h("a", { class: "link", href: "/app" }, t("Majlis saya"))));
  const tabBar = h("div", { class: "ed-tabs", role: "tablist", "aria-label": t("Ubah butiran") });
  if (wedding.entitlement) panes.events.unshift(h("div", { class: "wk-owner-row" }, h("button", { type: "button", class: "wk-btn", disabled: wedding.events.length >= wedding.entitlement.eventSlots, onclick: () => go(`/app?addEvent=${encodeURIComponent(wedding.id)}`) }, t("Tambah majlis")),
    h("a", { class: "wk-link", href: `/app/upgrade/${wedding.id}?event=${eventSlug}`, onclick: (e) => { e.preventDefault(); go(`/app/upgrade/${wedding.id}?event=${eventSlug}`); } }, t("Pakej anda"))));
  const body = h("div", { class: "ed-main", id: "editor-pane", role: "tabpanel" });
  const aside = h("aside", { class: "ed-aside" }, previewPanel);
  const tabButtons = TABS.map(([k, label]) => h("button", { type: "button", role: "tab", id: `editor-tab-${k}`, "aria-controls": k === "preview" ? "editor-preview" : "editor-pane", class: k === "preview" ? "ed-ptab" : "", onclick: () => { activeTab = k; drawTab(); } }, label));
  aside.id = "editor-preview";
  tabBar.append(...tabButtons);
  tabBar.addEventListener("keydown", event => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const visible = tabButtons.filter(button => button.getClientRects().length);
    const index = visible.indexOf(document.activeElement);
    if (index < 0) return;
    event.preventDefault();
    const next = event.key === "Home" ? 0 : event.key === "End" ? visible.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + visible.length) % visible.length;
    visible[next].click(); visible[next].focus();
  });
  const drawTab = () => {
    const url = new URL(location.href); url.searchParams.set("editTab", activeTab); history.replaceState(history.state, "", url);
    tabButtons.forEach((button, i) => { const selected = activeTab === TABS[i][0]; button.classList.toggle("on", selected); button.setAttribute("aria-selected", String(selected)); button.tabIndex = selected ? 0 : -1; });
    body.setAttribute("aria-labelledby", `editor-tab-${activeTab}`);
    body.replaceChildren(...(panes[activeTab] || []).filter(Boolean));
    aside.classList.toggle("show", activeTab === "preview");
    body.hidden = activeTab === "preview" && matchMedia("(max-width: 979px)").matches;
    fitPreview();
  };
  drawTab();
  if (draft) {
    const savedWedding = weddingValues(wedding);
    draftDirty = Object.entries(values(wf)).some(([key, value]) => value !== savedWedding[key]) || chosen !== wedding.theme?.name ||
      [...eventDrafts].some(([id, read]) => {
        const saved = wedding.events.find((e) => e.id === id), current = read();
        return Object.entries(current).some(([key, value]) => value !== ({ name: saved.name, date: saved.date || "", hashtag: saved.hashtag || "", ...saved.settings, welcomeScreen: saved.settings?.welcomeScreen === true, acceptingUploads: saved.acceptingUploads !== false })[key]);
      });
  }
  retryDrafts = () => { draftDirty = false; saveWedding(); eventSavers.forEach((save) => save()); if (chosen !== wedding.theme?.name || chosen === "custom") saveTheme(); };
  setStatus(draftDirty ? "error" : "saved", t(draftDirty ? "Perubahan anda dikekalkan. Cuba simpan semula." : "Semua disimpan"));
  const editor = wide(page(
    header(t("Ubah butiran"), eventSlug ? null : back, status),
    tabBar,
    h("div", { class: "ed-grid" }, body, aside),
    undoBar));
  const main = editor.querySelector(".wk-account-page"); main?.classList.add("wk-editor");
  const disposePage = editor.cleanup;
  editor.cleanup = () => { previewDisposed = true; previewObserver?.disconnect(); scope.abort(); saves.dispose(); clearTimeout(undoTimer); frame.src = "about:blank"; disposePage?.(); };
  ctx.languageRefresh?.(async () => {
    await saves.idle();
    const snapshot = { wedding: values(wf), events: Object.fromEntries([...eventDrafts].map(([id, read]) => [id, read()])), chosen, custom, previewView };
    editView(ctx, weddingId, { tab: activeTab, eventSlug, returnTab, returnTo, draft: snapshot });
  });
  show(editor);
  reloadPreview();
}
