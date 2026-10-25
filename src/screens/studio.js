import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { expiresAt } from "../lib/expiry.js";

// Warkah staff page: create and edit couples without touching code or redeploying. Needs a Google sign-in listed in
// admins/main.emails (set by hand in the Firebase console); the rules refuse everything else.
const THEMES = {
  "royal-gold": { ink: "#6B2119", accent: "#B98A3E", soft: "#d9b878", paper: "#F5EDE0" },
  lover: { ink: "#9c3b66", accent: "#e0568f", soft: "#f4b6cf", paper: "#fff3f7" },
  glasshouse: { ink: "#3c5a45", accent: "#c9667a", soft: "#a9c9b4", paper: "#eef4ec" },
  "enchanted-garden": { ink: "#2f4a2a", accent: "#e11d48", soft: "#9dc0a4", paper: "#f4f1ec" }
};
const RESERVED = ["join", "studio", "demo", "admin", "create", "wall"];
const dateLabel = (iso) => iso.split("-").reverse().join(".");
const codeKey = (s) => String(s || "").trim().replace(/^#/, "").toLowerCase();
const dmy = (iso) => (iso ? new Date(`${iso}T12:00:00+08:00`).toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" }) : "-");

export function studio({ go }) {
  const store = getStore();
  const root = h("main", { class: "page wallpage studio" });
  const show = (...nodes) => root.replaceChildren(...nodes.flat().filter(Boolean));
  const header = (title, back) => h("header", { class: "bar" }, back ? h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: back }, icon("back")) : null, h("h1", { class: "serif" }, title));

  if (store.mode !== "firebase") {
    show(header("Studio Warkah"), h("p", { class: "muted center", style: "padding:0 20px" }, "Studio hanya tersedia apabila Firebase dihidupkan (.env)."));
    return root;
  }

  async function start() {
    show(header("Studio Warkah"), h("p", { class: "muted center" }, "Menyemak log masuk…"));
    const user = await store.whenAuth();
    if (!user) {
      show(header("Studio Warkah"), h("p", { class: "muted center" }, "Log masuk dengan akaun Warkah."),
        h("div", { class: "panel" }, h("button", { class: "btn primary", onclick: async () => { try { await store.signIn(); start(); } catch { toast("Log masuk gagal"); } } }, "Log masuk dengan Google")));
      return;
    }
    list();
  }

  async function list() {
    let events;
    try { events = await store.adminListEvents(); } catch {
      show(header("Studio Warkah"), h("p", { class: "muted center", style: "padding:0 20px" }, `${store.user?.email} bukan admin Warkah.`),
        h("div", { class: "panel" }, h("button", { class: "btn light", onclick: async () => { await store.signOut(); start(); } }, "Log keluar")));
      return;
    }
    show(
      header("Studio Warkah"),
      h("p", { class: "muted center" }, `Log masuk sebagai ${store.user.email} · `, h("a", { class: "link", href: "#", onclick: async (e) => { e.preventDefault(); await store.signOut(); start(); } }, "Log keluar")),
      h("div", { class: "quick" }, h("button", { class: "btn primary slim", onclick: () => form(null) }, "+ Majlis baharu")),
      ...(events.length ? events.map((ev) => card(ev)) : [h("p", { class: "muted center" }, "Belum ada majlis. Tambah yang pertama.")])
    );
  }

  function card({ slug, owners, config }) {
    if (!config) return h("section", { class: "panel" }, h("h2", { class: "serif" }, slug), h("p", { class: "muted" }, `Dokumen pemilik sahaja (tiada konfigurasi): ${owners.join(", ")}`),
      h("button", { class: "btn light slim", onclick: () => form({ slug, owners, config: null }) }, "Sediakan"));
    const gone = config.expiresAt && Date.now() > config.expiresAt;
    return h("section", { class: "panel" },
      h("h2", { class: "serif" }, `${config.couple.first} & ${config.couple.second}`),
      h("p", { class: "muted" }, `/${slug} · ${dmy(config.date)} · ${config.package === "penuh" ? "Kenang Penuh" : "Kenang Foto"} · ${gone ? "TAMAT" : `tamat ${config.expiresAt ? dmy(new Date(config.expiresAt).toISOString().slice(0, 10)) : "-"}`}`),
      h("p", { class: "muted" }, `Pemilik: ${owners.join(", ") || "-"}`),
      h("div", { class: "quick" },
        h("button", { class: "btn light slim", onclick: () => go(`/${slug}`) }, "Buka"),
        h("button", { class: "btn light slim", onclick: () => go(`/${slug}/admin`) }, "Dashboard"),
        h("button", { class: "btn light slim", onclick: () => go(`/${slug}/standee`) }, "Standee"),
        h("button", { class: "btn light slim", onclick: () => form({ slug, owners, config }) }, "Sunting"),
        h("button", { class: "btn light slim", onclick: async () => { await navigator.clipboard?.writeText(`${location.origin}/${slug}`); toast("Pautan disalin"); } }, "Salin pautan"),
        removeButton(slug))
    );
  }

  // two taps: the first arms it for 4 seconds, the second deletes (no browser dialog)
  function removeButton(slug) {
    let armed = false;
    const btn = h("button", { class: "btn light slim danger", onclick: async () => {
      if (!armed) { armed = true; btn.textContent = "Sahkan padam?"; setTimeout(() => { armed = false; btn.textContent = "Padam"; }, 4000); return; }
      btn.disabled = true; btn.textContent = "Memadam…";
      try { await store.adminDeleteEvent(slug); toast("Majlis dipadam"); list(); } catch (e) { console.error(e); toast("Tidak dapat memadam"); btn.disabled = false; btn.textContent = "Padam"; }
    } }, "Padam");
    return btn;
  }

  async function form(existing) {
    const c = existing?.config;
    const current = existing ? await store.adminLoadSettings(existing.slug).catch(() => null) : null;
    const f = (label, el) => h("label", { class: "field" }, label, el);
    const input = (value = "", props = {}) => h("input", { type: "text", value, ...props });
    const slug = input(existing?.slug || "", { placeholder: "cth. alya-akmal", disabled: Boolean(existing), maxlength: 40 });
    const first = input(c?.couple.first, { placeholder: "Alya" });
    const firstFull = input(c?.couple.firstFull, { placeholder: "Alya Kaisara" });
    const second = input(c?.couple.second, { placeholder: "Akmal" });
    const secondFull = input(c?.couple.secondFull, { placeholder: "Akmal Ismail" });
    const date = h("input", { type: "date", value: c?.date || "" });
    const pkg = h("select", {}, h("option", { value: "foto" }, "Kenang Foto (RM79, 14 hari)"), h("option", { value: "penuh" }, "Kenang Penuh (RM99, 30 hari)"));
    pkg.value = c?.package || "foto";
    const days = h("input", { type: "number", min: 1, max: 90, value: c?.accessDays ?? 14 });
    pkg.addEventListener("change", () => { days.value = pkg.value === "penuh" ? 30 : 14; });
    const theme = h("select", {}, Object.keys(THEMES).map((k) => h("option", { value: k }, k)));
    theme.value = c?.theme.name || "enchanted-garden";
    const colors = {};
    const colorRow = h("div", { class: "colors" }, ["ink", "accent", "soft", "paper"].map((k) => {
      colors[k] = h("input", { type: "color", value: c?.theme[k] || THEMES[theme.value][k] });
      return h("label", {}, k, colors[k]);
    }));
    theme.addEventListener("change", () => { for (const k of Object.keys(colors)) colors[k].value = THEMES[theme.value][k]; });
    const hashtag = input(c?.hashtag, { placeholder: "#AlyaAkmal2026" });
    const code = input(c?.eventCode, { placeholder: "ALYAAKMAL", autocapitalize: "characters" });
    const approve = h("select", {},
      h("option", { value: "all" }, "Semua kenangan terus ke dinding (disyorkan)"),
      h("option", { value: "text" }, "Ucapan bertulis sahaja"),
      h("option", { value: "off" }, "Pasangan luluskan satu persatu"));
    approve.value = current?.autoApprove || (existing ? "off" : "all");
    const prompts = h("textarea", { rows: 3, placeholder: "Satu cabaran setiap baris (pilihan)" }, (c?.prompts || []).join("\n"));
    const owners = h("textarea", { rows: 2, placeholder: "E-mel Google pasangan, satu setiap baris" }, (existing?.owners || []).join("\n"));
    const err = h("p", { class: "muted center", role: "alert" }, "");

    const save = h("button", { class: "btn primary", onclick: async () => {
      err.textContent = "";
      const s = slug.value.trim().toLowerCase();
      const ownerList = owners.value.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter(Boolean);
      if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(s)) return (err.textContent = "Slug: huruf kecil, nombor dan sengkang sahaja (2-41 aksara).");
      if (!existing && RESERVED.includes(s)) return (err.textContent = "Slug itu dikhaskan. Pilih yang lain.");
      if (![first, firstFull, second, secondFull].every((i) => i.value.trim())) return (err.textContent = "Isi semua nama pengantin.");
      if (!date.value) return (err.textContent = "Pilih tarikh majlis.");
      if (!ownerList.length || !ownerList.every((e) => /^\S+@\S+\.\S+$/.test(e))) return (err.textContent = "Masukkan sekurang-kurangnya satu e-mel pemilik yang sah.");
      const config = {
        couple: { first: first.value.trim(), second: second.value.trim(), firstFull: firstFull.value.trim(), secondFull: secondFull.value.trim() },
        date: date.value, dateLabel: dateLabel(date.value),
        package: pkg.value, accessDays: Number(days.value) || 14,
        theme: { name: theme.value, ink: colors.ink.value, accent: colors.accent.value, soft: colors.soft.value, paper: colors.paper.value, layout: "framed" },
        frames: ["polaroid", "strip-cream", "strip-sage", "themed"],
        hashtag: hashtag.value.trim(), eventCode: code.value.trim().toUpperCase(),
        prompts: prompts.value.split("\n").map((l) => l.trim()).filter(Boolean),
        voiceMaxSeconds: 60, videoMaxSeconds: 15,
        features: c?.features || {}
      };
      config.expiresAt = expiresAt(config);   // the upload Worker reads this to accept uploads and to clean up
      const codes = [...new Set([codeKey(config.eventCode), codeKey(config.hashtag)].filter(Boolean))];
      save.disabled = true; save.textContent = "Menyimpan…";
      try {
        await store.adminSaveEvent({ slug: s, config, owners: ownerList, codes, autoApprove: approve.value });
        toast("Majlis disimpan");
        list();
      } catch (e) { console.error(e); err.textContent = "Tidak dapat menyimpan. Semak sambungan dan cuba lagi."; save.disabled = false; save.textContent = "Simpan"; }
    } }, "Simpan");

    show(
      header(existing ? "Sunting majlis" : "Majlis baharu", list),
      h("div", { class: "panel" },
        f("Slug (pautan: /slug)", slug),
        h("div", { class: "two" }, f("Pengantin 1 (panggilan)", first), f("Nama penuh", firstFull)),
        h("div", { class: "two" }, f("Pengantin 2 (panggilan)", second), f("Nama penuh", secondFull)),
        f("Tarikh majlis", date),
        h("div", { class: "two" }, f("Pakej", pkg), f("Hari akses", days)),
        f("Tema", theme), colorRow,
        h("div", { class: "two" }, f("Hashtag", hashtag), f("Kod majlis", code)),
        f("Kelulusan kenangan tetamu", approve),
        f("Cabaran tetamu", prompts),
        f("Pemilik (log masuk dashboard)", owners)),
      err, h("div", { class: "page-pad" }, save)
    );
  }

  start();
  return root;
}
