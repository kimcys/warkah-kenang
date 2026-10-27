import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { expiresAt } from "../lib/expiry.js";
import { PACKAGE_INFO, packageName } from "../lib/packages.js";
import { openSheet } from "../lib/sheet.js";
import { signInView } from "./signin.js";

// Warkah staff page: create and edit couples without touching code or redeploying. Needs a Google sign-in listed in
// admins/main.emails (set by hand in the Firebase console); the rules refuse everything else.
// Theme keys stay as they were (royal-gold ...) because the card artwork is chosen by them; only the names changed.
const THEMES = {
  "royal-gold": { label: "Warkah Marun", ink: "#6B2119", accent: "#B98A3E", soft: "#E0C9A0", paper: "#F5EDE0" },
  "enchanted-garden": { label: "Taman", ink: "#2f4a2a", accent: "#B98A3E", soft: "#9dc0a4", paper: "#f4f1ec" },
  lover: { label: "Kekasih", ink: "#9c3b66", accent: "#e0568f", soft: "#f4b6cf", paper: "#fff3f7" },
  glasshouse: { label: "Rumah Kaca", ink: "#3c5a45", accent: "#c9667a", soft: "#a9c9b4", paper: "#eef4ec" }
};
const RESERVED = ["join", "studio", "demo", "admin", "create", "wall"];
const dateLabel = (iso) => iso.split("-").reverse().join(".");
const codeKey = (s) => String(s || "").trim().replace(/^#/, "").toLowerCase();
const dmy = (iso) => (iso ? new Date(`${iso}T12:00:00+08:00`).toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" }) : "-");
const DAY = 86400000;

// where an event is in its life: before the day, running, closing soon, closed
function stateOf(config) {
  const now = Date.now();
  const end = config.expiresAt;
  const left = end ? Math.ceil((end - now) / DAY) : null;
  if (end && now > end) return { key: "done", label: "Tamat", color: "#A88D72" };
  if (Date.parse(`${config.date}T00:00:00+08:00`) > now) return { key: "soon", label: "Akan datang", color: "#B98A3E" };
  if (left !== null && left <= 3) return { key: "active", label: `Tamat dalam ${left} hari`, color: "#8A2A1C", warn: true };
  return { key: "active", label: left === null ? "Aktif" : `Aktif · ${left} hari`, color: "#6B2119" };
}

export function studio({ go }) {
  const store = getStore();
  const root = h("main", { class: "page studio" });
  const show = (...nodes) => { root.replaceChildren(...nodes.flat().filter(Boolean)); window.scrollTo(0, 0); };
  const header = (title, back) => h("header", { class: "bar" }, back ? h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: back }, icon("back")) : null, h("h1", {}, title));
  let filter = "active";

  if (!(store.hasStudio ?? store.mode === "firebase")) {
    show(header("Studio Warkah"), h("p", { class: "muted center pad2" }, "Studio hanya tersedia apabila Firebase dihidupkan (.env)."));
    return root;
  }

  async function start() {
    show(h("p", { class: "muted center pad2" }, "Menyemak log masuk…"));
    const user = await store.whenAuth();
    if (!user) {
      root.replaceChildren(...signInView({ eyebrow: "Staf Warkah", title: "Studio", lead: "Log masuk dengan akaun Warkah.", onSignIn: async () => { await store.signIn(); start(); } }).childNodes);
      root.className = "page signin";
      return;
    }
    root.className = "page studio";
    list();
  }

  async function list() {
    let events;
    try { events = await store.adminListEvents(); } catch {
      show(header("Studio Warkah"), h("p", { class: "muted center pad2" }, `${store.user?.email} bukan admin Warkah.`), h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: async () => { await store.signOut(); start(); } }, "Log keluar")));
      return;
    }
    const withState = events.map((e) => ({ ...e, state: e.config ? stateOf(e.config) : { key: "active", label: "Belum disediakan", color: "#A88D72" } }));
    const count = (k) => withState.filter((e) => e.state.key === k).length;
    const shown = withState.filter((e) => e.state.key === filter);
    show(
      h("header", { class: "studiohead" },
        h("div", { class: "who" }, h("img", { src: "/brand/seal-w.png", alt: "" }), h("div", {}, h("strong", {}, "Studio"), h("span", {}, store.user.email))),
        h("button", { class: "btn cream slim", onclick: () => form(null) }, icon("plus"), "Majlis baharu")),
      h("div", { class: "seg" }, [["active", "Aktif"], ["soon", "Akan datang"], ["done", "Tamat"]].map(([k, label]) =>
        h("button", { class: filter === k ? "on" : "", onclick: () => { filter = k; list(); } }, `${label} · ${count(k)}`))),
      h("div", { class: "evlist" }, shown.length ? shown.map(card) : [h("p", { class: "muted center pad2" }, "Tiada majlis dalam senarai ini.")]),
      h("p", { class: "muted center" }, h("a", { class: "link", href: "#", onclick: async (e) => { e.preventDefault(); await store.signOut(); start(); } }, "Log keluar"))
    );
  }

  function card({ slug, owners, config, state }) {
    if (!config) return h("section", { class: "evcard" }, h("div", { class: "evmain" }, h("i", { class: "evbar", style: `background:${state.color}` }), h("div", {}, h("strong", { class: "serif" }, slug), h("span", {}, `Pemilik sahaja: ${owners.join(", ")}`))),
      h("div", { class: "evactions" }, h("button", { onclick: () => form({ slug, owners, config: null }) }, "Sediakan")));
    const pkg = packageName(config.package);
    return h("section", { class: "evcard" },
      h("div", { class: "evmain" }, h("i", { class: "evbar", style: `background:${state.color}` }),
        h("div", { class: "evinfo" }, h("div", { class: "evtop" }, h("strong", { class: "serif" }, `${config.couple.first} & ${config.couple.second}`), h("span", { style: `color:${state.warn ? "#8A2A1C" : state.key === "active" ? "#3F4A1E" : "#5E4A40"}` }, state.label)),
          h("span", {}, `/${slug} · ${dmy(config.date)}`), h("span", { class: "muted" }, `${pkg} · ${config.accessDays} hari · ${owners.length} pemilik`))),
      h("div", { class: "evactions" },
        h("button", { onclick: () => go(`/${slug}`) }, "Buka"), h("button", { onclick: () => go(`/${slug}/admin`) }, "Dashboard"),
        h("button", { onclick: () => form({ slug, owners, config }) }, "Sunting"), h("button", { class: "more", "aria-label": "Lagi", onclick: () => more(slug) }, "···")));
  }

  // standee, copy link, delete (two taps: the first arms it for 4 seconds, no browser dialog)
  function more(slug) {
    openSheet((close) => {
      let armed = false;
      const del = h("button", { class: "btn light danger", onclick: async () => {
        if (!armed) { armed = true; del.textContent = "Sahkan padam?"; setTimeout(() => { armed = false; del.textContent = "Padam majlis"; }, 4000); return; }
        del.disabled = true; del.textContent = "Memadam…";
        try { await store.adminDeleteEvent(slug); toast("Majlis dipadam"); close(); list(); } catch (e) { console.error(e); toast("Tidak dapat memadam"); del.disabled = false; del.textContent = "Padam majlis"; }
      } }, "Padam majlis");
      return h("div", { class: "sheet-body" }, h("div", { class: "sheet-title" }, h("span", { class: "serif" }, `/${slug}`)),
        h("button", { class: "btn light", onclick: () => { close(); go(`/${slug}/standee`); } }, icon("grid"), "Standee QR"),
        h("button", { class: "btn light", onclick: async () => { await navigator.clipboard?.writeText(`${location.origin}/${slug}`); toast("Pautan disalin"); close(); } }, icon("share"), "Salin pautan"),
        del);
    });
  }

  function form(existing) {
    const c = existing?.config;
    const f = (label, el, cls = "") => h("label", { class: `fld ${cls}` }, h("span", {}, label), el);
    const input = (value = "", props = {}) => h("input", { type: "text", value, ...props });
    const slug = input(existing?.slug || "", { placeholder: "cth. aiman-alyana", disabled: Boolean(existing), maxlength: 40 });
    const first = input(c?.couple.first, { placeholder: "Aiman" });
    const firstFull = input(c?.couple.firstFull, { placeholder: "Aiman Hakim" });
    const second = input(c?.couple.second, { placeholder: "Alyana" });
    const secondFull = input(c?.couple.secondFull, { placeholder: "Alyana Kaisara" });
    const date = h("input", { type: "date", value: c?.date || "" });
    const hashtag = input(c?.hashtag, { placeholder: "#AimanAlyana2026" });
    const code = input(c?.eventCode, { placeholder: "AIMANALYANA", autocapitalize: "characters" });
    const days = h("input", { type: "number", min: 1, max: 90, value: c?.accessDays ?? 14 });
    let pkg = c?.package || "foto";
    const pkgCards = h("div", { class: "pkgs" });
    const drawPkg = () => pkgCards.replaceChildren(...Object.entries(PACKAGE_INFO).map(([k, { name, blurb, price }]) => [k, name, `${blurb} · ${price}`]).map(([k, name, sub]) =>
      h("button", { type: "button", class: `pkgcard${pkg === k ? " on" : ""}`, "aria-pressed": String(pkg === k), onclick: () => { pkg = k; days.value = PACKAGE_INFO[k].days; drawPkg(); } }, h("strong", {}, name), h("span", {}, sub))));
    drawPkg();
    let theme = c?.theme.name && THEMES[c.theme.name] ? c.theme.name : "royal-gold";
    const colors = {};
    const colorRow = h("div", { class: "colors", hidden: true }, [["ink", "Dakwat"], ["accent", "Aksen"], ["soft", "Lembut"], ["paper", "Kertas"]].map(([k, label]) => {
      colors[k] = h("input", { type: "color", value: c?.theme[k] || THEMES[theme][k] });
      return h("label", {}, label, colors[k]);
    }));
    const themeCards = h("div", { class: "themes" });
    const drawThemes = () => themeCards.replaceChildren(...Object.entries(THEMES).map(([k, t]) =>
      h("button", { type: "button", class: `themecard${theme === k ? " on" : ""}`, "aria-pressed": String(theme === k), style: `background:${t.paper}`, onclick: () => { theme = k; for (const key of Object.keys(colors)) colors[key].value = THEMES[k][key]; drawThemes(); } },
        h("div", { class: "sw" }, h("i", { style: `flex:2;background:${t.ink}` }), h("i", { style: `background:${t.accent}` }), h("i", { style: `background:${t.soft}` })), h("span", {}, t.label))));
    drawThemes();
    const approve = h("select", {}, h("option", { value: "all" }, "Semua kenangan terus ke dinding (disyorkan)"), h("option", { value: "text" }, "Ucapan bertulis sahaja"), h("option", { value: "off" }, "Pasangan luluskan satu persatu"));
    const prompts = h("textarea", { rows: 3, placeholder: "Satu cabaran setiap baris (pilihan)" }, (c?.prompts || []).join("\n"));
    const owners = h("textarea", { rows: 2, placeholder: "E-mel Google pasangan, satu setiap baris" }, (existing?.owners || []).join("\n"));
    const err = h("p", { class: "err center", role: "alert" }, "");
    const group = (n, title, open, ...nodes) => {
      const d = h("details", { class: "fgroup", open }, h("summary", {}, h("span", { class: "serif" }, `${n} · ${title}`), h("span", { class: "chev" }, icon("forward"))), h("div", { class: "fbody" }, ...nodes));
      return d;
    };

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
        package: pkg, accessDays: Number(days.value) || 14,
        theme: { name: theme, ink: colors.ink.value, accent: colors.accent.value, soft: colors.soft.value, paper: colors.paper.value, layout: "framed" },
        frames: ["polaroid", "themed", "strip-cream", "strip-maroon", "none"],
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
      } catch (e) { console.error(e); err.textContent = "Tidak dapat menyimpan. Semak sambungan dan cuba lagi."; save.disabled = false; save.textContent = "Simpan majlis"; }
    } }, "Simpan majlis");

    show(
      header(existing ? "Sunting majlis" : "Majlis baharu", list),
      h("div", { class: "fstack" },
        group(1, "Pasangan", true,
          f("Pautan (/slug)", slug),
          h("div", { class: "two" }, f("Panggilan 1", first), f("Nama penuh 1", firstFull)),
          h("div", { class: "two" }, f("Panggilan 2", second), f("Nama penuh 2", secondFull)),
          h("div", { class: "two" }, f("Tarikh", date), f("Kod majlis", code)),
          f("Hashtag", hashtag)),
        group(2, "Pakej", true, pkgCards, f("Hari akses", days)),
        group(3, "Tema", true, themeCards,
          h("button", { type: "button", class: "linkbtn", onclick: () => { colorRow.hidden = !colorRow.hidden; } }, "Laraskan warna (Dakwat · Aksen · Lembut · Kertas)"), colorRow),
        group(4, "Kelulusan & cabaran", false, f("Kelulusan kenangan tetamu", approve), f("Cabaran tetamu", prompts)),
        group(5, "Pemilik", false, f("E-mel Google untuk dashboard", owners))),
      err, h("div", { class: "page-pad" }, save)
    );
    // an existing event: show the approval mode it has now
    approve.value = existing ? "off" : "all";
    if (existing) store.adminLoadSettings?.(existing.slug).then((s) => { approve.value = s.autoApprove || "off"; }).catch(() => {});
  }

  start();
  return root;
}
