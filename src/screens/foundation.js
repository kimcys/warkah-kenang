// Development-only component review, not an event settings page. No store, API or upload writes.
import { h } from "../lib/dom.js";
import { t, langSwitch } from "../lib/i18n.js";
import { reducedMotion, setReducedMotion } from "../lib/motion.js";
import { uiButton, uiField, uiStatus, uiSaveIndicator, uiDialog, uiMenu } from "../lib/ui.js";

export function foundation({ rerender }) {
  const row = (...children) => h("div", { class: "wk-foundation-row" }, children);
  const section = (title, ...children) => h("section", { class: "wk-foundation-section" }, h("h2", { class: "wk-section-title" }, title), children);
  const note = uiStatus({ title: t("Asas reka bentuk"), message: t("Halaman semakan komponen sahaja. Tiada tetapan majlis atau kenangan diubah.") });
  const busy = uiButton({ label: t("Butang sibuk"), variant: "primary", busy: true, busyLabel: t("Menyimpan…") });
  const formStatus = uiStatus({ message: t("Cuba hantar borang tanpa nama."), tone: "muted" });
  const name = uiField({ id: "foundation-name", label: t("Nama anda"), hint: t("Nama ini hanya untuk semakan komponen."), required: true, onInput: () => name.setError() });
  const caption = uiField({ id: "foundation-caption", as: "textarea", label: t("Kapsyen gambar (pilihan)"), hint: t("Teks panjang dibalut tanpa dipotong."), inputProps: { maxlength: "400" } });
  const select = uiField({ id: "foundation-select", as: "select", label: t("Pilihan contoh"), value: "one", options: [{ value: "one", label: t("Pilihan pertama") }, { value: "two", label: t("Pilihan kedua") }] });
  const form = h("form", { novalidate: true, class: "tw-grid tw-gap-4", onsubmit: (event) => {
    event.preventDefault();
    if (!name.input.value.trim()) { name.setError(t("Masukkan nama anda.")); name.input.focus(); return; }
    name.setError(); formStatus.update({ message: t("Borang contoh sah. Tiada data dihantar."), tone: "ok" });
  } }, name.el, caption.el, select.el, uiButton({ label: t("Semak borang"), variant: "primary", type: "submit" }), formStatus.el);

  const save = uiSaveIndicator({ onRetry: () => save.update("saving") });
  const saveButtons = row(...["idle", "saving", "saved", "error"].map((state) => uiButton({ label: t({ idle: "Belum disimpan", saving: "Menyimpan…", saved: "Disimpan", error: "Gagal disimpan" }[state]), onClick: () => save.update(state) })));
  const dialog = uiDialog({ title: t("Semak dialog"), description: t("Escape menutup dialog dan mengembalikan fokus ke butang asal."), content: h("p", {}, t("Ini contoh dialog. Tiada kenangan dipadam.")) });
  const dialogButton = uiButton({ label: t("Buka dialog"), onClick: () => dialog.open() });
  const menu = uiMenu({ label: t("Pilihan"), items: [
    { label: t("Pilihan pertama"), onSelect: () => note.update({ message: t("Pilihan pertama dipilih.") }) },
    { label: t("Tidak tersedia"), disabled: true },
    { label: t("Pilihan kedua"), onSelect: () => note.update({ message: t("Pilihan kedua dipilih.") }) },
  ] });
  const motion = uiButton({ label: t("Kurangkan gerakan"), onClick: () => {
    setReducedMotion(!document.documentElement.hasAttribute("data-reduce-motion"));
    motion.setAttribute("aria-pressed", String(reducedMotion()));
  } });
  motion.setAttribute("aria-pressed", String(reducedMotion()));

  const page = h("main", { class: "wk-ui wk-foundation" }, h("div", { class: "wk-foundation-inner" },
    row(h("a", { class: "wk-link", href: "/", target: "_blank", rel: "noopener" }, t("Halaman utama")), h("a", { class: "wk-link", href: "/demo?welcome", target: "_blank", rel: "noopener" }, t("Cuba demo")), langSwitch(rerender), motion),
    h("h1", { class: "wk-page-title" }, t("Asas reka bentuk")), note.el,
    section(t("Tipografi"), h("p", {}, "Plus Jakarta Sans · 400 / 500 / 600 / 700"), h("p", { class: "tw-font-serif tw-text-title" }, "Cormorant Garamond · 500 / 600"), h("p", { id: "foundation-native-script" }, "中文祝福 · திருமண வாழ்த்துகள்")),
    section(t("Butang"), row(uiButton({ label: t("Tindakan utama"), variant: "primary" }), uiButton({ label: t("Tindakan kedua") }), uiButton({ label: t("Tindakan ringkas"), variant: "quiet" }), uiButton({ label: t("Tindakan berisiko"), variant: "danger" }), uiButton({ label: t("Tidak tersedia"), disabled: true }), busy)),
    section(t("Medan dan pengesahan"), form),
    section(t("Status simpan"), save.el, saveButtons),
    section(t("Dialog dan menu"), row(dialogButton, menu.el)),
    section(t("Status"), h("div", { class: "wk-foundation-grid" }, [
      ["ok", "Disimpan"], ["wait", "Menunggu kelulusan pengantin"], ["info", "Disimpan pada telefon ini"], ["bad", "Gagal disimpan"],
    ].map(([tone, title]) => uiStatus({ tone, title: t(title), message: t("Contoh komponen sahaja.") }).el))),
    section(t("Lapisan komponen tetamu"), h("div", { class: "wk-card tw-max-w-sm" },
      h("div", { class: "wk-card-frame", "data-frame": "polaroid" }, h("div", { class: "wk-card-media" }, h("img", { src: "/demo-media/cover.webp", alt: t("Contoh") })), h("div", { class: "wk-card-foot" }, h("strong", { class: "names" }, "Aiman & Alyana"), h("span", { class: "event" }, t("Contoh komponen sahaja.")))),
      h("p", { class: "wk-card-caption" }, (t("Teks panjang dibalut tanpa dipotong.") + " ").repeat(8)), h("span", { class: "tw-translate-x-1", "aria-hidden": "true" }), h("div", { class: "wk-progress", "aria-hidden": "true" }, h("i"))))));
  page.cleanup = () => { dialog.destroy(); menu.destroy(); };
  return page;
}
