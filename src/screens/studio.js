import { displayNames } from "../lib/names.js";
import { reducedMotion } from "../lib/motion.js";
import { expiresAt } from "../lib/expiry.js";
import { h, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { PACKAGE_INFO, packageName, studioPackageAllowed } from "../lib/packages.js";
import { signInView } from "./signin.js";
import { t } from "../lib/i18n.js";
import { uiDialog, uiMenu } from "../lib/ui.js";
import { staffShell } from "../lib/staff-shell.js";
import { THEME_PRESETS, LEGACY_THEME_PRESETS, THEME_LABELS, THEME_PAPER } from "../lib/themes.js";
import { studioPayload, studioState } from "../lib/staff-model.js";

/** Firebase Studio retains its own Google auth and admin rules, never the API session. */
export function studio({ go }) {
  const store = getStore(), root = h("div", { class: "wk-studio-host" });
  let disposed = false, generation = 0, cached = [], filter = "active", query = "", model = null, existing = null, busy = false, cleanups = [], dialog, repaint = () => start();
  const alive = () => !disposed;
  const clear = () => { cleanups.forEach(fn => fn()); cleanups = []; };
  root.cleanup = () => { disposed = true; generation++; clear(); dialog?.destroy(); };
  const mount = content => {
    if (!alive()) return;
    const focusId = document.activeElement?.id, scroll = scrollY;
    clear();
    root.replaceChildren(staffShell({ content, user: store.user, section: "studio", go, onLanguage: () => repaint(), onSignOut: async () => { if (busy) return; await store.signOut(); start(); } }));
    if (focusId) root.querySelector(`[id="${CSS.escape(focusId)}"]`)?.focus({ preventScroll: true });
    window.scrollTo(0, scroll);
  };
  const message = (title, text, retry) => { repaint = () => message(title, text, retry); mount(h("section", { class: "wk-studio-message" }, h("h1", { class: "wk-page-title" }, t(title)), h("p", { role: "status" }, t(text)), retry ? h("button", { class: "wk-btn", type: "button", onclick: retry }, t("Cuba lagi")) : null)); };
  if (!(store.hasStudio ?? store.mode === "firebase")) { message("Studio Firebase", "Studio memerlukan Firebase yang dikonfigurasi. Log masuk admin API tidak memberi akses Studio."); return root; }
  async function start() {
    const mine = ++generation; model = null;
    message("Studio Firebase", "Menyemak log masuk…");
    try {
      const user = await store.whenAuth(); if (!alive() || mine !== generation) return;
      if (!user) { clear(); const sign = signInView({ eyebrow: "Staf Warkah", title: "Studio", lead: "Log masuk dengan akaun Warkah.", onSignIn: async () => { await store.signIn(); if (alive()) start(); } }); root.replaceChildren(sign); cleanups.push(() => sign.cleanup?.()); return; }
      await load();
    } catch { if (alive() && mine === generation) message("Studio Firebase", "Tidak dapat menyemak log masuk. Cuba lagi.", start); }
  }
  async function load() {
    if (busy) return; const mine = ++generation; model = null;
    message("Majlis Studio", "Memuatkan…");
    try { const events = await store.adminListEvents(); if (!alive() || mine !== generation) return; cached = events; renderList(); }
    catch (e) { if (!alive() || mine !== generation) return; message("Majlis Studio", ["permission-denied", "auth/unauthorized"].includes(e.code) || e.status === 403 ? "Akaun Firebase ini tidak mempunyai kebenaran admin Studio." : "Senarai tidak dapat dimuatkan. Semak sambungan dan cuba lagi.", load); }
  }
  function renderList() {
    if (!alive()) return; repaint = renderList; model = null;
    const content = h("section", { class: "wk-studio-list" }, h("div", { class: "wk-staff-title-row" }, h("div", {}, h("h1", { class: "wk-page-title" }, t("Majlis Studio")), h("p", {}, t("Urus majlis legasi yang disimpan di Firebase. Pakej akaun API diaktifkan melalui alat Aktifkan pakej."))), h("button", { class: "wk-btn-primary wk-staff-primary", type: "button", onclick: () => form(null) }, t("Majlis baharu"))));
    const input = h("input", { class: "wk-input", type: "search", id: "studio-search", value: query, placeholder: t("Nama, slug atau e-mel pemilik"), oninput: e => { query = e.target.value; paintRows(); } });
    const tabs = h("div", { class: "wk-studio-filters", role: "group", "aria-label": t("Status majlis") });
    const count = h("p", { role: "status" }), rows = h("div", { class: "wk-studio-rows" });
    const labels = { active: "Aktif", soon: "Akan datang", done: "Tamat", unknown: "Tidak diketahui", unconfigured: "Belum disediakan" };
    function paintRows() {
      clear();
      tabs.replaceChildren(...Object.entries(labels).map(([key, label]) => h("button", { type: "button", class: "wk-btn", "aria-pressed": String(filter === key), onclick: () => { filter = key; paintRows(); } }, `${t(label)} · ${cached.filter(e => studioState(e.config) === key).length}`)));
      const visible = cached.filter(e => studioState(e.config) === filter && (!query.trim() || [e.slug, e.config?.couple?.first, e.config?.couple?.second, ...(e.owners || [])].join(" ").toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())));
      count.textContent = t("{n} majlis", { n: visible.length }); rows.replaceChildren(...visible.map(card));
      if (!visible.length) rows.append(h("p", { class: "wk-status", "data-tone": "muted" }, t("Tiada majlis dalam penapis ini. Cuba status atau carian lain.")));
    }
    content.append(h("div", { class: "wk-studio-toolbar" }, tabs, h("div", {}, h("label", { for: input.id }, t("Cari dalam majlis Studio")), input), h("button", { class: "wk-btn", type: "button", onclick: load }, t("Muat semula"))), count, rows,
      h("p", { class: "wk-hint" }, t("Status berdasarkan tarikh dan tamat akses tersimpan. Ia bukan pengesahan pembayaran, suis kiriman atau bahawa fail masih disimpan. Status pembersihan tidak direkodkan di sini.")));
    mount(content); paintRows();
  }
  function card(event) {
    const { slug, config: c, owners = [] } = event, names = c ? `${displayNames(c.couple.first, c.couple.second)}` : slug;
    const link = (label, path, preview = false) => h("a", { class: "wk-btn", href: path, target: preview ? "_blank" : null, rel: preview ? "noopener" : null, onclick: preview ? null : e => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return; e.preventDefault(); go(path); } }, label, preview ? " ↗" : "");
    const menu = uiMenu({ label: "···", items: [
      { label: "Standee QR", onSelect: () => go(`/${slug}/standee`) },
      { label: t("Salin pautan"), onSelect: () => copyLink(slug) },
      { label: t("Padam majlis"), onSelect: () => remove(event) }
    ] }); menu.trigger.setAttribute("aria-label", t("Lagi untuk {name}", { name: names })); cleanups.push(() => menu.destroy());
    return h("article", { class: "wk-studio-card", "data-slug": slug }, h("div", {}, h("h2", {}, names), h("p", {}, `/${slug}`), h("p", {}, c ? `${c.date || "—"} · ${packageName(c.package)} · ${c.accessDays ?? 14} ${t("hari")}` : t("Belum disediakan")), h("p", { class: "wk-hint" }, owners.join(", "))),
      h("div", { class: "wk-studio-actions" }, c ? link(t("Buka"), `/${slug}`, true) : null, c ? link("Dashboard", `/${slug}/admin`) : null, h("button", { class: "wk-btn", type: "button", onclick: () => form(event) }, t(c ? "Sunting" : "Sediakan")), menu.el));
  }
  async function copyLink(slug) {
    const url = `${location.origin}/${slug}`;
    try { await navigator.clipboard.writeText(url); if (alive()) toast(t("Pautan disalin")); }
    catch { if (!alive()) return; const input = h("input", { class: "wk-input", readonly: true, value: url, "aria-label": t("Pautan majlis") }); dialog = uiDialog({ title: t("Salin pautan secara manual"), content: input, onClose: () => dialog.el.remove() }); dialog.open({ initialFocus: input }); input.select(); }
  }
  function remove(event) {
    if (busy) return;
    const names = event.config ? `${displayNames(event.config.couple.first, event.config.couple.second)}` : event.slug;
    const error = h("p", { class: "wk-error", role: "alert" });
    const cancel = h("button", { class: "wk-btn", type: "button", onclick: () => dialog.close() }, t("Batal"));
    const del = h("button", { class: "wk-btn-danger", type: "button" }, t("Padam majlis"));
    dialog = uiDialog({ title: t("Padam majlis {name}?", { name: names }), description: `/${event.slug}`, alert: true, content: h("div", {}, h("p", {}, t("Rekod majlis, tetapan dan kenangan dipadam melalui tindakan Studio sedia ada. Media dibersihkan mengikut jadual pelayan; pemadaman ini tidak boleh diundur.")), error), actions: [cancel, del], onClose: () => dialog.el.remove() });
    dialog.el.addEventListener("cancel", e => { if (busy) { e.preventDefault(); e.stopImmediatePropagation(); } }, { capture: true });
    del.onclick = async () => {
      if (busy) return; busy = true; del.disabled = cancel.disabled = true; dialog.el.querySelector('.wk-dialog-head button').disabled = true; del.textContent = t("Memadam…");
      try { await store.adminDeleteEvent(event.slug); if (!alive()) return; cached = cached.filter(e => e.slug !== event.slug); dialog.close("deleted"); toast(t("Majlis dipadam")); renderList(); }
      catch { if (alive()) { error.textContent = t("Tidak dapat memadam. Cuba lagi."); del.disabled = cancel.disabled = false; dialog.el.querySelector('.wk-dialog-head button').disabled = false; del.textContent = t("Cuba lagi"); } }
      finally { busy = false; }
    };
    dialog.open({ initialFocus: cancel });
  }
  function form(event) {
    existing = event; const c = event?.config;
    model = { slug: event?.slug || "", first: c?.couple.first || "", firstFull: c?.couple.firstFull || "", second: c?.couple.second || "", secondFull: c?.couple.secondFull || "", date: c?.date || "", code: c?.eventCode || "", hashtag: c?.hashtag || "", days: c?.accessDays ?? 14, package: c?.package || "foto", theme: { ...(c?.theme || THEME_PRESETS["royal-gold"]) }, prompts: (c?.prompts || []).join("\n"), owners: (event?.owners || []).join("\n"), approval: event ? "" : "all", approvalState: event ? "loading" : "ready", error: "" };
    renderForm(); window.scrollTo(0, 0); if (event) loadApproval(model, event.slug);
  }
  async function loadApproval(draft, slug) {
    draft.approvalState = "loading"; renderForm();
    try { const settings = await store.adminLoadSettings(slug); if (!alive() || model !== draft) return; if (!["off", "text", "all"].includes(settings.autoApprove)) throw Error("unknown_setting"); draft.approval = settings.autoApprove; draft.approvalState = "ready"; }
    catch { if (!alive() || model !== draft) return; draft.approvalState = "failed"; }
    if (alive() && model === draft) renderForm();
  }
  function renderForm() {
    if (!model || !alive()) return; repaint = renderForm; const m = model;
    const expiryPreview = h("p", { class: "wk-hint", role: "status" });
    const updateExpiry = () => { if (!Number.isInteger(Number(m.days)) || Number(m.days) < 1 || Number(m.days) > 90) { expiryPreview.textContent = ""; return; } const at = expiresAt({ ...existing?.config, date: m.date, accessDays: Number(m.days) }); expiryPreview.textContent = Number.isFinite(at) ? t("Tamat akses berdasarkan tarikh majlis: {date}", { date: new Date(at).toLocaleDateString(document.documentElement.lang === "en" ? "en-MY" : "ms-MY", { timeZone: "Asia/Kuala_Lumpur" }) }) : ""; }; updateExpiry();
    const field = (label, key, props = {}, hint = "") => {
      const control = h(props.tag || "input", { class: "wk-input", id: `studio-${key}`, type: props.tag ? null : "text", ...props });
      if (props.tag === "textarea") control.value = m[key]; else control.value = m[key];
      control.addEventListener("input", e => { m[key] = e.target.value; if (["date", "days"].includes(key)) updateExpiry(); });
      return h("div", { class: "wk-field" }, h("label", { for: control.id }, t(label)), control, hint ? h("p", { class: "wk-hint" }, t(hint)) : null);
    };
    const section = (id, title, ...nodes) => h("section", { class: "wk-studio-section", id, tabindex: -1 }, h("h2", {}, t(title)), ...nodes);
    const heading = existing ? t("Sunting majlis") : t("Majlis baharu");
    const form = h("form", { class: "wk-studio-form", novalidate: true });
    const pkg = h("div", { class: "wk-studio-packages" }, Object.entries(PACKAGE_INFO).filter(([id])=>studioPackageAllowed(id,existing?.config?.package)).map(([id, plan]) => h("button", { type: "button", class: "wk-btn", "aria-pressed": String(m.package === id), onclick: () => { m.package = id; renderForm(); } }, plan.name, h("small", {}, `${plan.price} · ${t("Lalai {n} hari", { n: plan.days })}`))));
    const useDefault = h("button", { class: "wk-btn", type: "button", disabled: !PACKAGE_INFO[m.package], onclick: () => { m.days = PACKAGE_INFO[m.package].days; renderForm(); } }, t("Gunakan lalai pakej: {n} hari", { n: PACKAGE_INFO[m.package]?.days ?? "—" }));
    const presets = { ...THEME_PRESETS, ...LEGACY_THEME_PRESETS };
    const themes = h("div", { class: "wk-studio-themes" }, Object.entries(presets).map(([id, palette]) => h("button", { type: "button", class: "wk-btn", "aria-pressed": String(m.theme.name === id), onclick: () => { m.theme = { ...m.theme, name: id, ink: palette.ink, accent: palette.accent, soft: palette.soft, paper: THEME_PAPER }; renderForm(); } }, h("i", { style: `background:${palette.ink};border-color:${palette.accent}` }), t(THEME_LABELS[id] || id))),
      h("button", { type: "button", class: "wk-btn", "aria-pressed": String(m.theme.name === "custom" || !presets[m.theme.name]), onclick: () => { m.theme.name = "custom"; renderForm(); } }, t("Warna sendiri")));
    const colours = h("div", { class: "wk-studio-colours" }, [["ink", "Dakwat"], ["accent", "Aksen"], ["soft", "Lembut"], ["paper", "Kertas"]].map(([key, label]) => { const input = h("input", { id: `studio-colour-${key}`, type: "color", value: m.theme[key], oninput: e => { m.theme[key] = e.target.value; m.theme.name = "custom"; themes.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed','false')); themes.lastElementChild.setAttribute('aria-pressed','true'); } }); return h("label", { for: input.id }, t(label), input); }));
    const approve = h("select", { class: "wk-input", id: "studio-approval", disabled: m.approvalState !== "ready", onchange: e => { m.approval = e.target.value; } }, [["", "Memuatkan…"], ["off", "Semak sebelum dipaparkan"], ["text", "Ucapan teks sahaja dipaparkan automatik"], ["all", "Paparkan secara automatik"]].map(([value, label]) => h("option", { value, hidden: !value }, t(label)))); approve.value = m.approval;
    const error = h("p", { class: "wk-error", role: "alert" }, t(m.error));
    const save = h("button", { class: "wk-btn-primary wk-staff-primary", type: "submit", disabled: m.approvalState !== "ready" }, t("Simpan majlis"));
    const fields = h("fieldset", { disabled: busy },
      section("studio-couple", "Pasangan", field("Pautan (/slug)", "slug", { disabled: Boolean(existing), maxlength: existing ? undefined : 40 }, existing ? "Pautan sedia ada tidak boleh diubah. Kod QR kekal menggunakan pautan ini." : "Huruf kecil, nombor dan sengkang. Studio mengekalkan had medan 40 aksara dan senarai nama simpanan legasi."),
        h("div", { class: "wk-studio-two" }, field("Panggilan 1", "first", { required: true }), field("Nama penuh 1", "firstFull", { required: true }), field("Panggilan 2", "second", { required: true }), field("Nama penuh 2", "secondFull", { required: true }))),
      section("studio-date", "Tarikh dan kod", field("Tarikh", "date", { type: "date", required: true }), field("Kod majlis", "code", { autocapitalize: "characters" }, "Kod disimpan dalam huruf besar. Studio menyimpan carian kod dan hashtag; ia tidak menjamin kod unik."), field("Hashtag", "hashtag")),
      section("studio-package", "Pakej dan akses", pkg, !PACKAGE_INFO[m.package] ? h("p", { class: "wk-hint" }, t("Pakej tersimpan: {name}. Pilihan percuma baharu tidak ditawarkan oleh Studio Firebase.", { name: packageName(m.package) })) : null,
        field("Hari akses", "days", { type: "number", min: 1, max: 90, step: 1 }, "Memilih pakej tidak mengubah hari akses. Gunakan butang lalai hanya jika anda mahu menggantikannya."), useDefault, expiryPreview),
      section("studio-theme", "Tema dan warna", h("details", {}, h("summary", {}, t("Pilih palet atau laraskan empat warna")), themes, colours), h("p", { class: "wk-hint" }, t("Warna dan ID tersimpan dikekalkan sehingga anda memilih atau mengubahnya."))),
      section("studio-settings", "Kelulusan dan cabaran", h("label", { for: approve.id }, t("Kelulusan kenangan tetamu")), approve,
        m.approvalState === "failed" ? h("div", { class: "wk-status", "data-tone": "bad" }, t("Tetapan kelulusan belum dimuatkan. Cuba lagi sebelum menyimpan supaya nilai lama tidak diganti."), h("button", { class: "wk-btn", type: "button", onclick: () => loadApproval(m, existing.slug) }, t("Cuba lagi"))) : null,
        h("p", { class: "wk-hint" }, t("Hanya kiriman baharu terlibat. Menukar kelulusan tidak meluluskan kenangan menunggu atau mendedahkan kiriman peribadi.")), field("Cabaran tetamu", "prompts", { tag: "textarea", rows: 3 }, "Satu cabaran setiap baris (pilihan)")),
      section("studio-owners", "Pemilik", field("E-mel Google untuk dashboard", "owners", { tag: "textarea", rows: 3 }, "Sekurang-kurangnya satu e-mel pemilik diperlukan. Kebenaran ini berasingan daripada akaun API.")),
      error, h("div", { class: "wk-studio-save" }, h("button", { type: "button", class: "wk-btn", onclick: () => { if (!busy) { model = null; renderList(); } } }, t("Batal")), save));
    form.append(fields);
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (busy || m.approvalState !== "ready" || m !== model) return;
      let payload; try { payload = studioPayload(m, existing); } catch (err) { const messages = { slug: "Pautan tidak sah atau dikhaskan.", names: "Isi semua nama pengantin, termasuk nama penuh.", date: "Pilih tarikh majlis.", owners: "Masukkan sekurang-kurangnya satu e-mel pemilik yang sah.", days: "Hari akses mesti nombor bulat antara 1 dan 90.", package: "Pakej Studio tidak sah.", approval: "Semak tetapan kelulusan." }; m.error = messages[err.message] || "Semak butiran majlis."; error.textContent = t(m.error); error.tabIndex = -1; error.focus(); return; }
      m.error = ""; error.textContent = ""; busy = true; fields.disabled = true; save.textContent = t("Menyimpan…");
      try { await store.adminSaveEvent(payload); if (!alive()) return; toast(t("Majlis disimpan")); busy = false; filter = studioState(payload.config); model = null; await load(); }
      catch { if (alive() && model === m) { m.error = "Tidak dapat menyimpan. Semak sambungan dan cuba lagi."; error.textContent = t(m.error); fields.disabled = false; save.textContent = t("Simpan majlis"); } }
      finally { busy = false; if (alive() && model === m) renderForm(); }
    });
    const sectionNav = h("nav", { class: "wk-studio-section-nav", "aria-label": t("Bahagian suntingan") }, [["studio-couple", "Pasangan"], ["studio-date", "Tarikh dan kod"], ["studio-package", "Pakej dan akses"], ["studio-theme", "Tema dan warna"], ["studio-settings", "Kelulusan dan cabaran"], ["studio-owners", "Pemilik"]].map(([id, label]) => h("a", { href: `#${id}`, onclick: e => { e.preventDefault(); const section = root.querySelector(`#${id}`); section?.focus({ preventScroll: true }); section?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }); } }, t(label))));
    mount(h("section", {}, h("div", { class: "wk-staff-title-row" }, h("h1", { class: "wk-page-title" }, heading), existing ? h("a", { class: "wk-btn", href: `/${existing.slug}`, target: "_blank", rel: "noopener" }, t("Pratonton tetamu"), " ↗") : null),
      h("p", { class: "wk-status", "data-tone": "info" }, t("Studio legasi: nama penuh diperlukan, pautan sedia ada kekal, kod boleh diedit. Data ini tidak menggunakan had tiga kiriman percuma API.")), h("div", { class: "wk-studio-editor-layout" }, sectionNav, form)));
  }
  start(); return root;
}
