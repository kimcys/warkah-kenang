import { h, toast } from "../lib/dom.js";
import { isSignedOut, todayMyt } from "../lib/account-form.js";
import { editError, validateEventEdit, validateWeddingEdit } from "../lib/edit-form.js";
import { DECORATIONS, DECORATION_LABELS, THEME_LABELS, THEME_PRESETS } from "../lib/themes.js";
import { cropCover } from "./cover-crop.js";

// The couple changes their details after creating the wedding (/app/edit/<weddingId>): who and when, each event's name, date,
// hashtag and welcome greeting, the colours, and removing an event. The guest link (slug) is never editable: it is on printed QR codes.
// Runs inside the account page (account.js), which passes its helpers in `ctx`.
export async function editView(ctx, weddingId) {
  const { api, go, show, page, header, waiting, signIn, input } = ctx;
  // Same labelled input as the account page, in the flat style (no side padding) because it sits inside a panel.
  const field = (label, el, hint) => ctx.field(label, el, hint, { flat: true });
  const back = () => go("/app");
  show(waiting("Ubah butiran"));
  let wedding;
  try { wedding = (await api.listWeddings()).find((w) => w.id === weddingId); } catch (e) {
    if (isSignedOut(e)) return signIn();
    console.error(e);
    show(page(header("Ubah butiran", back), h("p", { class: "err center pad2" }, "Tidak dapat memuatkan butiran."),
      h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => editView(ctx, weddingId) }, "Cuba lagi"))));
    return;
  }
  if (!wedding) { show(page(header("Ubah butiran", back), h("p", { class: "err center pad2" }, "Majlis itu tidak dijumpai."))); return; }

  const today = todayMyt();
  /** Runs one save: disables the button, shows the error under it, and says "Disimpan" on success. */
  const saver = (btn, label, errEl, work) => async () => {
    errEl.textContent = "";
    btn.disabled = true; btn.textContent = "Menyimpan…";
    try { await work(); toast("Disimpan"); } catch (e) {
      if (isSignedOut(e)) return signIn();
      console.error(e); errEl.textContent = editError(e);
    }
    btn.disabled = false; btn.textContent = label;
  };
  const showErrors = (f, errors) => { for (const [k, v] of Object.entries(f)) v.err.textContent = errors[k] || ""; };
  const values = (f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.input.value]));

  /* ---------- the couple ---------- */
  const wf = {
    partner1: field("Panggilan pengantin 1", input({ type: "text", maxlength: 60, value: wedding.partner1 })),
    partner2: field("Panggilan pengantin 2", input({ type: "text", maxlength: 60, value: wedding.partner2 })),
    partner1Full: field("Nama penuh 1 (pilihan)", input({ type: "text", maxlength: 100, value: wedding.partner1Full || "" })),
    partner2Full: field("Nama penuh 2 (pilihan)", input({ type: "text", maxlength: 100, value: wedding.partner2Full || "" })),
    weddingDate: field("Tarikh perkahwinan", input({ type: "date", value: wedding.weddingDate || "" }), "Tempoh dinding dikira dari tarikh majlis. Menukar tarikh ini mengubah bila dinding tamat."),
    venue: field("Tempat (pilihan)", input({ type: "text", maxlength: 120, value: wedding.venue || "" })),
    address: field("Alamat (pilihan)", input({ type: "text", maxlength: 200, value: wedding.address || "" }))
  };
  const wErr = h("p", { class: "err center", role: "alert" });
  const wSave = h("button", { class: "btn primary" }, "Simpan butiran");
  wSave.addEventListener("click", () => {
    const r = validateWeddingEdit(values(wf), wedding, today);
    showErrors(wf, r.errors);
    if (!r.ok) { wErr.textContent = "Sila semak maklumat yang ditandakan."; return; }
    return saver(wSave, "Simpan butiran", wErr, async () => { wedding = { ...wedding, ...(await api.updateWedding(wedding.id, r.payload)), events: wedding.events }; })();
  });

  /* ---------- colours ---------- */
  let chosen = wedding.theme?.name || "royal-gold";
  const swatches = h("div", { class: "swatches", role: "radiogroup", "aria-label": "Warna" });
  const drawSwatches = () => swatches.replaceChildren(...Object.entries(THEME_PRESETS).map(([name, t]) =>
    h("button", { class: `swatch${chosen === name ? " on" : ""}`, role: "radio", "aria-checked": String(chosen === name), onclick: () => { chosen = name; drawSwatches(); } },
      h("span", { class: "chips", "aria-hidden": "true", style: `background:linear-gradient(90deg,${t.ink} 0 34%,${t.accent} 34% 67%,${t.paper} 67%)` }),
      h("strong", {}, THEME_LABELS[name]))));
  drawSwatches();
  let deco = wedding.theme?.decoration || "minimal";
  const decoBox = h("div", { class: "swatches", role: "radiogroup", "aria-label": "Hiasan" });
  const drawDeco = () => decoBox.replaceChildren(...DECORATIONS.map((name) =>
    h("button", { class: `swatch${deco === name ? " on" : ""}`, role: "radio", "aria-checked": String(deco === name), onclick: () => { deco = name; drawDeco(); } },
      h("span", { class: `deco-sample deco-${name}`, "aria-hidden": "true" }),
      h("strong", {}, DECORATION_LABELS[name]))));
  drawDeco();
  const tErr = h("p", { class: "err center", role: "alert" });
  const tSave = h("button", { class: "btn light" }, "Simpan warna dan hiasan");
  tSave.addEventListener("click", saver(tSave, "Simpan warna dan hiasan", tErr, async () => {
    wedding = { ...wedding, ...(await api.updateWedding(wedding.id, { theme: { ...THEME_PRESETS[chosen], decoration: deco } })), events: wedding.events };
  }));

  /* ---------- each event ---------- */
  const eventCard = (e) => {
    const ef = {
      name: field("Nama majlis", input({ type: "text", maxlength: 80, value: e.name })),
      date: field("Tarikh majlis", input({ type: "date", value: e.date || "" }), "Dinding aktif beberapa hari selepas tarikh ini."),
      hashtag: field("Hashtag (pilihan)", input({ type: "text", maxlength: 31, value: e.hashtag || "", placeholder: "#AimanAlyana", autocapitalize: "none", spellcheck: "false" })),
      welcome: field("Ucapan sambutan (pilihan)", h("textarea", { rows: 3, maxlength: 280, placeholder: "Contoh: Terima kasih kerana meraikan hari bahagia kami." }, e.settings?.welcome || ""), "Dipaparkan di halaman tetamu, di bawah nama anda.")
    };
    const err = h("p", { class: "err center", role: "alert" });
    // the cover photo saves by itself as soon as it is cropped: it does not wait for "Simpan majlis"
    const coverBox = h("div", { class: "cover-box" });
    const coverFile = h("input", { type: "file", accept: "image/jpeg,image/png,image/webp", hidden: true });
    const drawCover = () => {
      const remove = h("button", { class: "btn light slim danger", onclick: async () => {
        err.textContent = "";
        try { e = await api.removeCover(e.id); toast("Gambar dibuang"); drawCover(); } catch (x) {
          if (isSignedOut(x)) return signIn();
          console.error(x); err.textContent = editError(x);
        }
      } }, "Buang gambar");
      coverBox.replaceChildren(
        e.coverUrl ? h("img", { class: "cover-prev", src: e.coverUrl, alt: "Gambar muka depan" }) : h("div", { class: "cover-prev empty" }, "Belum ada gambar muka depan"),
        h("div", { class: "btnrow" }, h("button", { class: "btn light slim", onclick: () => coverFile.click() }, e.coverUrl ? "Tukar gambar" : "Pilih gambar"), e.coverUrl ? remove : null));
    };
    coverFile.addEventListener("change", async () => {
      const file = coverFile.files[0];
      coverFile.value = "";
      if (!file) return;
      err.textContent = "";
      const cropped = await cropCover(file);
      if (!cropped) return;
      try { e = await api.setCover(e.id, cropped); toast("Gambar disimpan"); drawCover(); } catch (x) {
        if (isSignedOut(x)) return signIn();
        console.error(x);
        err.textContent = x.code === "too_large" ? "Gambar terlalu besar." : x.code === "unsupported_media" ? "Gunakan gambar JPG, PNG atau WebP." : editError(x);
      }
    });
    drawCover();
    const save = h("button", { class: "btn light" }, "Simpan majlis");
    save.addEventListener("click", () => {
      const r = validateEventEdit(values(ef), e, today);
      showErrors(ef, r.errors);
      if (!r.ok) { err.textContent = "Sila semak maklumat yang ditandakan."; return; }
      return saver(save, "Simpan majlis", err, async () => {
        e = await api.updateEvent(e.id, { ...r.payload, settings: r.settings });
      })();
    });
    const del = h("button", { class: "btn light slim danger" }, "Padam majlis ini");
    del.addEventListener("click", async () => {
      if (!confirm(`Padam "${e.name}"? Pautan dan kod QR majlis ini akan berhenti berfungsi dan kenangannya akan dipadam. Tempat majlis ini tidak dikembalikan kepada pakej anda. Ini tidak boleh dibatalkan.`)) return;
      err.textContent = ""; del.disabled = true;
      try { await api.deleteEvent(e.id); toast("Majlis dipadam"); editView(ctx, weddingId); } catch (x) {
        if (isSignedOut(x)) return signIn();
        console.error(x); err.textContent = editError(x); del.disabled = false;
      }
    });
    return h("section", { class: "panel" },
      h("h2", { class: "serif" }, e.name),
      h("p", { class: "muted" }, "Pautan: ", h("code", {}, `/${e.slug}`), " (tidak boleh ditukar kerana ia ada pada kod QR)"),
      h("p", { class: "muted" }, "Gambar muka depan (dipaparkan di halaman tetamu)"), coverBox, coverFile,
      ef.name.node, ef.date.node, ef.hashtag.node, ef.welcome.node, err,
      h("div", { class: "btnrow" }, save, del));
  };

  show(page(
    header("Ubah butiran", back),
    h("section", { class: "panel" }, h("h2", { class: "serif" }, "Pasangan"),
      h("div", { class: "two" }, wf.partner1.node, wf.partner2.node),
      h("div", { class: "two" }, wf.partner1Full.node, wf.partner2Full.node),
      wf.weddingDate.node, wf.venue.node, wf.address.node, wErr, wSave),
    h("section", { class: "panel" }, h("h2", { class: "serif" }, "Warna halaman tetamu"), swatches,
      h("h2", { class: "serif sub-h" }, "Hiasan halaman"), decoBox, tErr, tSave),
    ...(wedding.events || []).map(eventCard)));
}
