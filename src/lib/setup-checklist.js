import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { openMemoryViewer } from "./memory-viewer.js";
import { browserSetupStorage, detailsFingerprint, readSetup, saveSetup, setupLinks, setupStatus, tvFingerprint } from "./setup-progress.js";

export function setupChecklist({ event, settings = {}, memories = null, go, edit, compact = false, storage = browserSetupStorage() }) {
  const root = h("section", { class: `setup-checklist${compact ? " compact" : ""}`, "aria-label": t("Sedia untuk majlis?") });
  const links = setupLinks(event.slug);
  let error = "";
  const link = (label, href, key) => {
    const preview = ["details-view", "tv-open", "test-send"].includes(key);
    return h("a", { href, "data-setup-focus": key, ...(preview ? { target: "_blank", rel: "noopener", "aria-label": t("{label} — dibuka dalam tab baharu", { label }) } : { onclick: (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); go(href); } }) }, label, icon("arrow"));
  };
  const persist = (patch, focus) => {
    error = saveSetup(storage, event.slug, patch) ? "" : t("Kemajuan belum disimpan. Storan pelayar tidak tersedia atau penuh. Cuba lagi selepas membenarkan storan.");
    draw(); root.querySelector(`[data-setup-focus="${focus}"]`)?.focus();
  };
  const check = (label, checked, disabled, key, patch) => h("label", { class: "setup-check" },
    h("input", { type: "checkbox", checked, disabled, "data-setup-focus": key, onchange: (e) => persist(patch(e.target.checked), key) }), h("span", {}, label));
  const modeLabel = (mode) => mode === "all" ? t("Paparkan secara automatik") : mode === "text" ? t("Ucapan teks sahaja dipaparkan automatik") : t("Semak sebelum dipaparkan");
  const note = (text) => h("p", { class: "setup-note" }, text);
  const row = (id, label, done, ...children) => h("li", { class: `setup-step${done ? " done" : ""}`, "data-step": id },
    h("div", { class: "setup-step-title" }, icon(done ? "check" : "timer"), h("h3", {}, label), h("span", {}, done ? t("Disahkan") : t("Belum disahkan"))), ...children);
  const draw = () => {
    const progress = readSetup(storage, event.slug);
    const status = setupStatus(event, settings, progress, memories);
    const fingerprint = detailsFingerprint(event);
    const title = h("div", { class: "setup-title" }, h("h2", {}, t("Sedia untuk majlis?")), h("span", { role: "status", "aria-live": "polite" }, t("{done} / {total} langkah disahkan", { done: status.done, total: status.total })));
    if (compact) {
      root.replaceChildren(title, note(t("Semak butiran, kelulusan, kiriman ujian dan kod QR. Paparan TV ialah pilihan.")), link(t("Buka senarai persediaan"), links.checklist, "open")); return;
    }
    const editButton = edit ? h("button", { type: "button", class: "setup-edit", onclick: async (e) => {
      e.currentTarget.disabled = true;
      try { await edit(); } catch { error = t("Butiran tidak dapat dibuka. Cuba lagi atau semak halaman tetamu."); draw(); }
    } }, t("Ubah butiran majlis")) : null;
    const testNote = progress.testId && !status.memoriesVerified ? t("Buka senarai persediaan di dashboard untuk mengesahkan kiriman ujian yang disimpan.")
      : status.test ? t("Kiriman ujian diterima. Buka gambar, baca kapsyen dan sahkan semakan anda.")
      : status.candidate ? t("Kiriman ini tiada kapsyen. Hantar gambar ujian dengan kapsyen; kiriman lama tidak dipadam secara automatik.")
      : t("Hantar satu gambar ujian dengan kapsyen melalui aliran tetamu biasa. Kandungan contoh tidak dikira.");
    const viewTest = status.test ? h("button", { type: "button", "data-setup-focus": "test-view", onclick: () => {
      if (!saveSetup(storage, event.slug, { testViewedFor: status.testFor })) { error = t("Kemajuan belum disimpan. Storan pelayar tidak tersedia atau penuh. Cuba lagi selepas membenarkan storan."); draw(); return; }
      openMemoryViewer({ list: [status.test], event, onClose: () => { draw(); root.querySelector('[data-setup-focus="test-view"]')?.focus(); } });
    } }, t("Lihat gambar dan kapsyen ujian")) : null;
    const television = tvFingerprint(event, settings);
    const tvUse = h("fieldset", { class: "setup-tv-choice" }, h("legend", {}, t("Adakah anda mahu menggunakan skrin majlis?")),
      ...[[true, t("Ya, saya mahu mengujinya")], [false, t("Tidak perlu untuk majlis ini")]].map(([value, label]) => h("label", {},
        h("input", { type: "radio", name: `setup-tv-${event.slug}`, checked: progress.tvUse === value, "data-setup-focus": value ? "tv-yes" : "tv-no", onchange: () => persist({ tvUse: value }, value ? "tv-yes" : "tv-no") }), label)));
    root.replaceChildren(...[
      title, note(t("Kemajuan ini disimpan dalam pelayar pada peranti ini sahaja dan tidak disegerakkan ke peranti lain. Membuka halaman tidak bermakna langkah sudah diuji.")),
      error ? h("p", { class: "setup-error", role: "alert" }, error) : null,
      h("ol", { class: "setup-steps" },
        row("details", t("Semak nama, tarikh dan tempat"), status.steps.details,
          h("dl", { class: "setup-details" }, [[t("Pasangan"), [event.couple?.first, event.couple?.second].filter(Boolean).join(" & ")], [t("Nama majlis"), event.name], [t("Tarikh"), event.date], [t("Tempat (pilihan)"), event.venue]].map(([label, value]) => h("div", {}, h("dt", {}, label), h("dd", {}, value || t("Belum diisi"))))),
          h("div", { class: "setup-actions" }, editButton, link(t("Semak halaman tetamu"), `${links.guest}?preview=1`, "details-view")),
          !status.requiredDetails ? note(t("Nama pasangan, nama majlis dan tarikh mesti ada sebelum butiran boleh disahkan. Tempat ialah pilihan; semak sama ada ia perlu diisi.")) : null,
          event.slug === "demo" ? note(t("Butiran demo ialah kandungan contoh. Butiran majlis sebenar boleh diubah dalam akaun pasangan.")) : null,
          check(t("Saya telah menyemak butiran ini, termasuk tempat jika berkenaan."), status.steps.details, !status.requiredDetails, "details-check", (on) => ({ detailsFor: on ? fingerprint : null }))),
        row("approval", t("Semak pilihan kelulusan"), status.steps.approval,
          h("p", {}, t("Pilihan semasa: {mode}", { mode: modeLabel(status.mode) })),
          note(t("Semakan ini tidak mengubah tetapan kelulusan. Kiriman peribadi kekal untuk pengantin sahaja.")),
          link(t("Buka tetapan kelulusan"), links.approval, "approval-open"),
          check(t("Saya telah menyemak pilihan kelulusan yang dipaparkan."), status.steps.approval, !["off", "text", "all"].includes(status.mode), "approval-check", (on) => ({ approvalFor: on ? status.mode : null }))),
        row("test", t("Hantar gambar ujian dan semak kapsyen"), status.steps.test,
          note(testNote),
          note(event.slug === "demo" ? t("Kiriman ujian demo hanya disimpan dalam pelayar ini. Tetamu pada peranti lain tidak dapat melihatnya.") : status.mode === "all" ? t("Gambar ujian awam akan terus dipaparkan kepada tetamu yang mempunyai akses ke dinding.") : t("Gambar ujian menunggu kelulusan dan belum boleh dilihat oleh tetamu lain.")),
          note(t("Kiriman ujian menggunakan had pakej biasa. Semak atau padam sendiri melalui kawalan Semakan; tiada kiriman dicipta atau dipadam secara automatik.")),
          h("div", { class: "setup-actions" }, link(t("Hantar gambar ujian"), links.create, "test-send"), viewTest, link(t("Semak atau padam kiriman ujian"), links.review(progress.testId), "test-review")),
          status.test ? note(event.slug === "demo" ? t("Kiriman ujian demo hanya disimpan dalam pelayar ini. Tetamu pada peranti lain tidak dapat melihatnya.") : status.test.status === "approved" ? t("Kiriman ujian ini kini boleh dilihat oleh tetamu yang mempunyai akses ke dinding.") : status.test.status === "rejected" ? t("Kiriman ujian ini disembunyikan daripada tetamu.") : t("Kiriman ujian ini masih menunggu kelulusan.")) : null,
          status.test ? h("blockquote", { class: "memory-caption" }, status.test.message) : null,
          check(t("Saya telah membuka gambar ujian dan menyemak kapsyennya."), status.steps.test, !status.test || progress.testViewedFor !== status.testFor, "test-check", (on) => ({ testReviewedFor: on ? status.testFor : null }))),
        row("qr", t("Simpan dan uji kod QR"), status.steps.qr,
          note(progress.qrOpenedAt ? t("Pereka kod QR telah dibuka. Ini belum mengesahkan fail disimpan atau kod berjaya diimbas.") : t("Buka pereka kod QR untuk memilih rekaan dan menyediakan fail.")),
          progress.qrAttemptFor === fingerprint ? note(progress.qrAttemptKind === "png" ? t("Muat turun PNG telah diminta. Sahkan fail benar-benar disimpan sebelum mengujinya.") : t("Dialog cetak telah diminta. Sahkan anda menyimpan PDF atau mencetaknya.")) : null,
          link(t("Buka pereka kod QR"), links.qr, "qr-open"),
          check(t("Saya telah menyimpan fail QR atau mencetaknya."), progress.qrSavedFor === fingerprint, progress.qrAttemptFor !== fingerprint, "qr-saved", (on) => ({ qrSavedFor: on ? fingerprint : null, qrScannedFor: null })),
          check(t("Saya telah mengimbas QR yang disimpan atau dicetak dan halaman majlis yang betul terbuka."), status.steps.qr, progress.qrSavedFor !== fingerprint, "qr-scanned", (on) => ({ qrScannedFor: on ? fingerprint : null }))),
        row("tv", t("Uji paparan skrin majlis (pilihan)"), status.steps.tv,
          tvUse,
          progress.tvUse === false ? note(t("Paparan TV tidak diperlukan. Langkah ini tidak dikira dalam persediaan wajib.")) : null,
          progress.tvUse !== false ? h("div", {}, note(progress.tvStartedFor === television ? t("Paparan telah dimulakan. Sahkan rupa dan bacaan pada skrin yang akan digunakan.") : progress.tvOpenedAt ? t("Halaman TV telah dibuka. Tekan Mula paparan sebelum mengesahkan ujian.") : t("Pratonton belum dibuka. Uji susun atur dan tempoh pada skrin yang akan digunakan.")),
            link(t("Buka pratonton skrin majlis"), links.tv, "tv-open"),
            check(t("Saya telah menyemak paparan pada skrin yang akan digunakan."), progress.tvReviewedFor === television && status.steps.tv, progress.tvUse !== true || progress.tvStartedFor !== television, "tv-check", (on) => ({ tvReviewedFor: on ? television : null }))) : null)
      )
    ].filter(Boolean));
  };
  draw();
  root.refresh = draw;
  return root;
}
