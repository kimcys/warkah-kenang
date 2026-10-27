import { h, toast } from "../lib/dom.js";
import { isSignedOut, todayMyt } from "../lib/account-form.js";
import { editError, validateEventEdit, validateWeddingEdit } from "../lib/edit-form.js";
import { DECORATIONS, DECORATION_LABELS, THEME_LABELS, THEME_PRESETS, deriveTheme, inkProblem } from "../lib/themes.js";
import { cropCover } from "./cover-crop.js";
import { confirmDialog } from "../lib/confirm.js";
import { t } from "../lib/i18n.js";

// The couple changes their details after creating the wedding (/app/edit/<weddingId>): who and when, each event's name, date,
// hashtag and welcome greeting, the colours, and removing an event. The guest link (slug) is never editable: it is on printed QR codes.
// Runs inside the account page (account.js), which passes its helpers in `ctx`.
export async function editView(ctx, weddingId) {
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
  /** Runs one save: disables the button, shows the error under it, and says t("Disimpan") on success. */
  const saver = (btn, label, errEl, work) => async () => {
    errEl.textContent = "";
    btn.disabled = true; btn.textContent = t("Menyimpan…");
    try { await work(); toast(t("Disimpan")); reloadPreview(); } catch (e) {
      if (isSignedOut(e)) return signIn();
      console.error(e); errEl.textContent = editError(e);
    }
    btn.disabled = false; btn.textContent = label;
  };
  const showErrors = (f, errors) => { for (const [k, v] of Object.entries(f)) v.err.textContent = errors[k] || ""; };
  const values = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.input.value]));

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
  const wSave = h("button", { class: "btn primary" }, t("Simpan butiran"));
  wSave.addEventListener("click", () => {
    const r = validateWeddingEdit(values(wf), wedding, today);
    showErrors(wf, r.errors);
    if (!r.ok) { wErr.textContent = t("Sila semak maklumat yang ditandakan."); return; }
    return saver(wSave, t("Simpan butiran"), wErr, async () => { wedding = { ...wedding, ...(await api.updateWedding(wedding.id, r.payload)), events: wedding.events }; })();
  });

  /* ---------- colours ---------- */
  let chosen = wedding.theme?.name || "royal-gold";
  let custom = { ink: wedding.theme?.name === "custom" ? wedding.theme.ink : "#1F3A5F", accent: wedding.theme?.name === "custom" ? wedding.theme.accent : "#C9A227" };
  const swatches = h("div", { class: "swatches", role: "radiogroup", "aria-label": t("Warna") });
  const customBox = h("div", { class: "custom-colours", hidden: chosen !== "custom" });
  const inkProblemEl = h("p", { class: "err", role: "alert" });
  const colourInput = (key, label) => {
    const el = h("input", { type: "color", value: custom[key] });
    el.addEventListener("input", () => { custom = { ...custom, [key]: el.value.toUpperCase() }; inkProblemEl.textContent = inkProblem(custom.ink); drawSwatches(); });
    return h("label", { class: "colour-pick" }, el, h("span", {}, label));
  };
  customBox.append(colourInput("ink", t("Warna utama (latar gelap)")), colourInput("accent", t("Warna emas / aksen")), inkProblemEl);
  const drawSwatches = () => {
    const themes = Object.entries(THEME_PRESETS).map(([name, th]) => [name, th]);
    const customTheme = deriveTheme({ ...custom });
    swatches.replaceChildren(...[...themes, ["custom", customTheme]].map(([name, th]) =>
      h("button", { class: `swatch${chosen === name ? " on" : ""}`, role: "radio", "aria-checked": String(chosen === name), onclick: () => { chosen = name; customBox.hidden = chosen !== "custom"; inkProblemEl.textContent = chosen === "custom" ? inkProblem(custom.ink) : ""; drawSwatches(); } },
        h("span", { class: "chips", "aria-hidden": "true", style: `background:linear-gradient(90deg,${th.ink} 0 34%,${th.accent} 34% 67%,${th.paper} 67%)` }),
        h("strong", {}, t(THEME_LABELS[name])))));
  };
  drawSwatches();
  let deco = wedding.theme?.decoration || "minimal";
  const decoBox = h("div", { class: "swatches", role: "radiogroup", "aria-label": t("Hiasan") });
  const drawDeco = () => decoBox.replaceChildren(...DECORATIONS.map((name) =>
    h("button", { class: `swatch${deco === name ? " on" : ""}`, role: "radio", "aria-checked": String(deco === name), onclick: () => { deco = name; drawDeco(); } },
      h("span", { class: `deco-sample deco-${name}`, "aria-hidden": "true" }),
      h("strong", {}, t(DECORATION_LABELS[name])))));
  drawDeco();
  const tErr = h("p", { class: "err center", role: "alert" });
  const tSave = h("button", { class: "btn light" }, t("Simpan warna dan hiasan"));
  tSave.addEventListener("click", () => {
    if (chosen === "custom" && inkProblem(custom.ink)) { tErr.textContent = inkProblem(custom.ink); return; }
    const theme = chosen === "custom" ? deriveTheme({ ...custom, decoration: deco }) : { ...THEME_PRESETS[chosen], decoration: deco };
    return saver(tSave, t("Simpan warna dan hiasan"), tErr, async () => {
      wedding = { ...wedding, ...(await api.updateWedding(wedding.id, { theme })), events: wedding.events };
    })();
  });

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
    ? h("section", { class: "panel" }, h("h2", { class: "serif" }, t("Pratonton")), h("p", { class: "muted" }, t("Halaman tetamu sebenar. Ia dikemas kini selepas anda menyimpan.")), pvTabs, h("div", { class: "pv-phone" }, frame))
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
    const save = h("button", { class: "btn light" }, t("Simpan majlis"));
    save.addEventListener("click", () => {
      const r = validateEventEdit({ ...values(ef), welcomeScreen: welcomeScreen.checked }, e, today);
      showErrors(ef, r.errors);
      if (!r.ok) { err.textContent = t("Sila semak maklumat yang ditandakan."); return; }
      return saver(save, t("Simpan majlis"), err, async () => {
        e = await api.updateEvent(e.id, { ...r.payload, settings: r.settings });
      })();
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
      err,
      h("div", { class: "btnrow" }, save, h("button", { class: "btn light slim", onclick: () => window.open(`/${e.slug}`, "_blank", "noopener") }, t("Lihat halaman tetamu")), del));
  };

  show(wide(page(
    header(t("Ubah butiran"), back),
    hubPanel,
    h("section", { class: "panel" }, h("h2", { class: "serif" }, t("Pasangan")),
      h("div", { class: "two" }, wf.partner1.node, wf.partner2.node),
      h("div", { class: "two" }, wf.partner1Full.node, wf.partner2Full.node),
      wf.weddingDate.node, wf.venue.node, wf.address.node, wErr, wSave),
    h("section", { class: "panel" }, h("h2", { class: "serif" }, t("Warna halaman tetamu")), swatches, customBox,
      h("h2", { class: "serif sub-h" }, t("Hiasan halaman")), decoBox, tErr, tSave),
    previewPanel,
    ...(wedding.events || []).map(eventCard)), true));
  reloadPreview();
}
