import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { qrDataUrl } from "../lib/qr.js";
import { packageName } from "../lib/packages.js";
import { errorMessage, isSignedOut, readySummary, todayMyt, validateNewEvent, validateNewWedding } from "../lib/account-form.js";
import { signInView } from "./signin.js";
import { pendingBanner } from "../lib/billing-view.js";
import { resultView, upgradeView } from "./billing.js";
import { staffView } from "./staff.js";
import { editView } from "./edit.js";

// The couple's own page at /app: sign in with an emailed code, create a wedding and its first event, then get the guest link,
// QR code and event code. Needs the new API (VITE_API=1); the older backends create events in Studio.
export function account({ go, path = [] }) {
  const store = getStore();
  const api = store.account;
  const view = h("div", { class: "acct" });
  const show = (...nodes) => { view.replaceChildren(...nodes); window.scrollTo(0, 0); };
  const page = (...nodes) => h("main", { class: "page" }, ...nodes);
  // On a laptop the account pages use the whole window: "wide" pages fill it, "cols" pages flow into two columns, the rest (forms) stay a readable width.
  const wide = (el, cols = false) => (el.classList.add("wide"), cols && el.classList.add("cols"), el);
  const header = (title, back, right) => h("header", { class: "bar" },
    back ? h("button", { class: "iconbtn", "aria-label": "Kembali", onclick: back }, icon("back")) : null,
    h("h1", {}, title), right || null);
  const waiting = (title) => page(header(title), h("p", { class: "muted center pad2" }, "Memuatkan…"));

  if (!api) {
    show(page(header("Akaun pasangan"), h("p", { class: "muted center pad2" }, "Halaman ini belum tersedia. Hubungi Warkah untuk menyediakan majlis anda.")));
    return view;
  }

  let currentUser = null; // set by start(); its role decides whether the Admin link shows
  const copy = async (value) => {
    try { await navigator.clipboard.writeText(value); toast("Pautan disalin"); } catch { toast("Tidak dapat menyalin. Salin pautan itu secara manual."); }
  };
  const signOut = h("button", { class: "linkbtn", onclick: async () => { await api.signOut(); signIn(); } }, "Log keluar");
  /** Sign out, and for an admin the way to the staff tools. An admin may have no wedding of their own, so every first screen needs it. */
  const accountLinks = () => currentUser?.role === "admin"
    ? h("span", { class: "headlinks" }, h("button", { class: "linkbtn", onclick: () => go("/app/admin") }, "Admin"), signOut)
    : signOut;

  /** A labelled input with room for its own error message. */
  function field(label, input, hint, { flat = false } = {}) {
    const err = h("span", { class: "err", role: "alert" });
    return { node: h("label", { class: flat ? "field flat" : "field" }, label, input, hint ? h("span", { class: "muted" }, hint) : null, err), err, input };
  }
  const input = (attrs) => h("input", { autocomplete: "off", ...attrs });

  /* ---------- sign in ---------- */
  function signIn() {
    show(signInView({
      eyebrow: "Akaun Pasangan", title: "Cipta kenangan majlis anda",
      leadCode: "Masukkan e-mel anda. Kami akan menghantar kod 6 digit untuk log masuk, tanpa kata laluan.",
      emailCode: api.emailCode, onDone: start
    }));
  }

  async function start() {
    show(waiting("Majlis saya"));
    let user;
    try { user = await api.whenAuth(); } catch (e) {
      console.error(e);
      show(page(header("Majlis saya"), h("p", { class: "err center pad2" }, "Tidak dapat menyemak log masuk. Cuba lagi."), h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: start }, "Cuba lagi"))));
      return;
    }
    currentUser = user;
    user ? route() : signIn();
  }

  /** /app, /app/upgrade/<weddingId>, or /app/billing/success|failed?order=<id> (where the payment provider sends the couple back). */
  function route() {
    const ctx = { api, go, show, page, header, waiting, signIn, view, field, input, wide };
    const [section, a] = path;
    if (section === "admin") return staffView(ctx);
    if (section === "edit" && a) return editView(ctx, a);
    if (section === "upgrade" && a) return upgradeView(ctx, a);
    if (section === "billing" && (a === "success" || a === "failed")) return resultView(ctx, a, new URLSearchParams(location.search).get("order"));
    return home();
  }

  /* ---------- the couple's weddings ---------- */
  async function home(notice = "") {
    show(waiting("Majlis saya"));
    let weddings;
    try { weddings = await api.listWeddings(); } catch (e) {
      if (isSignedOut(e)) return signIn();
      console.error(e);
      show(page(header("Majlis saya"), h("p", { class: "err center pad2" }, "Tidak dapat memuatkan majlis anda."), h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => home() }, "Cuba lagi"))));
      return;
    }
    if (!weddings.length) return weddingForm();
    // What each wedding could buy and any unfinished payment. A failure here only hides the upgrade button.
    const billing = new Map((await Promise.allSettled(weddings.map((w) => api.getBilling(w.id)))).map((r, i) => [weddings[i].id, r.status === "fulfilled" ? r.value : null]));

    const eventRow = (w, e) => h("div", { class: "evmain" },
      h("div", {},
        h("strong", { class: "serif" }, e.name),
        h("span", {}, e.date ? `${e.date.split("-").reverse().join(".")} · ` : "", h("code", {}, `/${e.slug}`))),
      h("div", { class: "evactions" },
        h("button", { onclick: () => ready(w, e) }, "Pautan & QR"),
        h("button", { onclick: () => go(`/${e.slug}/admin`) }, "Dashboard"),
        h("button", { onclick: () => go(`/${e.slug}`) }, "Halaman tetamu")));

    const card = (w) => h("section", { class: "evcard" },
      h("div", { class: "evmain" }, h("div", {},
        h("strong", { class: "serif" }, `${w.partner1} & ${w.partner2}`),
        h("span", {}, [w.weddingDate ? w.weddingDate.split("-").reverse().join(".") : "", packageName(w.entitlement?.package)].filter(Boolean).join(" · ")))),
      pendingRow(billing.get(w.id)),
      ...(w.events || []).map((e) => eventRow(w, e)),
      h("div", { class: "evactions" },
        h("button", { onclick: () => go(`/app/edit/${w.id}`) }, "Ubah butiran"),
        w.entitlement && (w.events || []).length < w.entitlement.eventSlots ? h("button", { onclick: () => eventForm(w) }, "Tambah majlis") : null,
        billing.get(w.id)?.offers?.length ? h("button", { onclick: () => go(`/app/upgrade/${w.id}`) }, "Naik taraf pakej") : null));

    /** The unfinished-payment banner, shown on the wedding it belongs to. */
    const pendingRow = (b) => {
      const banner = pendingBanner(b?.pendingPayment);
      return banner ? h("div", { class: "evmain banner" }, h("p", {}, banner.text), h("a", { class: "btn light slim", href: banner.url }, "Teruskan")) : null;
    };

    show(wide(page(
      header("Majlis saya", null, accountLinks()),
      notice ? h("p", { class: "muted pad20" }, notice) : null,
      h("div", { class: "fstack cards" }, ...weddings.map(card)),
      h("div", { class: "page-pad" }, h("button", { class: "btn primary", onclick: () => weddingForm(weddings.length) }, "Cipta majlis perkahwinan baharu")))));
  }

  /* ---------- create a wedding and its first event ---------- */
  function weddingForm(existing = 0) {
    const f = {
      partner1: field("Panggilan pengantin 1", input({ type: "text", maxlength: 60, placeholder: "Aiman" }), undefined, { flat: true }),
      partner2: field("Panggilan pengantin 2", input({ type: "text", maxlength: 60, placeholder: "Alyana" }), undefined, { flat: true }),
      partner1Full: field("Nama penuh 1 (pilihan)", input({ type: "text", maxlength: 100, placeholder: "Aiman Hakim" }), undefined, { flat: true }),
      partner2Full: field("Nama penuh 2 (pilihan)", input({ type: "text", maxlength: 100, placeholder: "Alyana Kaisara" }), undefined, { flat: true }),
      weddingDate: field("Tarikh majlis", input({ type: "date", min: todayMyt() }), "Dinding kenangan dibuka sehingga beberapa hari selepas tarikh ini."),
      venue: field("Tempat (pilihan)", input({ type: "text", maxlength: 120, placeholder: "Dewan Seri Endon" })),
      eventName: field("Nama majlis", input({ type: "text", maxlength: 80, value: "Majlis" }), "Cth. Majlis Akad Nikah, Majlis Resepsi."),
      slug: field("Pautan khas (pilihan)", input({ type: "text", maxlength: 41, placeholder: "aiman-alyana", autocapitalize: "none", spellcheck: "false" }),
        "Ini akan menjadi pautan pada kod QR anda dan tidak boleh ditukar selepas dicetak. Biarkan kosong untuk dijana daripada nama anda.")
    };
    const formErr = h("p", { class: "err center", role: "alert" });
    const showErrors = (errors) => { for (const [k, v] of Object.entries(f)) v.err.textContent = errors[k] || ""; };
    const save = h("button", { class: "btn primary" }, "Cipta majlis");

    save.addEventListener("click", async () => {
      formErr.textContent = "";
      const values = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.input.value]));
      const result = validateNewWedding(values, todayMyt());
      showErrors(result.errors);
      if (!result.ok) { formErr.textContent = "Sila semak maklumat yang ditandakan."; return; }
      save.disabled = true; save.textContent = "Menyimpan…";
      let wedding;
      try { wedding = await api.createWedding(result.payload.wedding); } catch (e) {
        if (isSignedOut(e)) return signIn();
        console.error(e); formErr.textContent = errorMessage(e); save.disabled = false; save.textContent = "Cipta majlis"; return;
      }
      try {
        ready(wedding, await api.createEvent(wedding.id, result.payload.event));
      } catch (e) {
        if (isSignedOut(e)) return signIn();
        // The wedding is saved; only its first event is missing. Let them fix that, without entering everything again.
        console.error(e);
        eventForm({ ...wedding, events: [] }, { name: result.payload.event.name, slug: result.payload.event.slug, notice: `Majlis perkahwinan anda telah disimpan, tetapi majlis pertama belum dicipta. ${errorMessage(e)}` });
      }
    });

    show(page(
      header("Majlis baharu", existing ? () => home() : null, existing ? null : accountLinks()),
      h("p", { class: "muted pad20" }, "Isi butiran pasangan dan majlis pertama anda. Anda bermula dengan pakej percuma."),
      h("div", { class: "two pad20" }, f.partner1.node, f.partner2.node),
      h("div", { class: "two pad20" }, f.partner1Full.node, f.partner2Full.node),
      f.weddingDate.node, f.venue.node, f.eventName.node, f.slug.node,
      formErr, h("div", { class: "page-pad" }, save)));
  }

  /* ---------- add an event to a wedding (also finishes a wedding whose first event failed) ---------- */
  function eventForm(wedding, { name = "", slug = "", notice = "" } = {}) {
    const first = !(wedding.events || []).length;
    const f = {
      name: field("Nama majlis", input({ type: "text", maxlength: 80, value: name, placeholder: "Majlis Resepsi" })),
      date: field("Tarikh majlis", input({ type: "date", min: todayMyt(), value: first ? wedding.weddingDate || "" : "" }),
        first ? "" : "Setiap majlis mendapat tempoh dinding sendiri, dikira dari tarikhnya."),
      slug: field("Pautan khas (pilihan)", input({ type: "text", maxlength: 41, value: slug, placeholder: "aiman-alyana-resepsi", autocapitalize: "none", spellcheck: "false" }),
        "Tidak boleh ditukar selepas dicetak. Biarkan kosong untuk dijana.")
    };
    const formErr = h("p", { class: "err center", role: "alert" }, "");
    const save = h("button", { class: "btn primary" }, "Cipta majlis");
    save.addEventListener("click", async () => {
      formErr.textContent = "";
      const result = validateNewEvent(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.input.value])), todayMyt(), { requiredDate: !first });
      for (const [k, v] of Object.entries(f)) v.err.textContent = result.errors[k] || "";
      if (!result.ok) { formErr.textContent = "Sila semak maklumat yang ditandakan."; return; }
      save.disabled = true; save.textContent = "Menyimpan…";
      try { ready(wedding, await api.createEvent(wedding.id, result.payload)); } catch (e) {
        if (isSignedOut(e)) return signIn();
        console.error(e); formErr.textContent = errorMessage(e); save.disabled = false; save.textContent = "Cipta majlis";
      }
    });
    show(page(
      header(first ? "Majlis pertama" : "Tambah majlis", () => home(), signOut),
      notice ? h("p", { class: "err pad20" }, notice) : null,
      h("p", { class: "muted pad20" }, `${wedding.partner1} & ${wedding.partner2}`),
      f.name.node, f.date.node, f.slug.node, formErr, h("div", { class: "page-pad" }, save)));
  }

  /* ---------- the event is ready: link, QR, code ---------- */
  function ready(wedding, event) {
    const s = readySummary(wedding, event, location.origin);
    const qr = h("img", { class: "qrimg", alt: "Kod QR untuk tetamu", width: 200, height: 200 });
    qrDataUrl(s.url, { size: 480 }).then((src) => { qr.src = src; }).catch(() => { qr.hidden = true; });
    const row = (label, value) => value ? [h("span", { class: "muted" }, label), h("strong", {}, value)] : [];
    show(page(
      header("Majlis anda sudah sedia", () => home()),
      h("section", { class: "panel" },
        h("h2", { class: "serif" }, s.names),
        h("p", { class: "muted" }, [event.name, s.dateLabel].filter(Boolean).join(" · ")),
        qr,
        h("div", { class: "linkrow" }, h("code", {}, s.url), h("button", { class: "btn light slim", onclick: () => copy(s.url) }, "Salin")),
        h("div", { class: "kv" }, ...row("Kod majlis", s.code), ...row("Hashtag", s.hashtag), ...row("Dinding aktif hingga", s.activeUntil)),
        h("p", { class: "muted" }, "Tetamu mengimbas kod QR ini, atau menaip kod majlis di halaman /join. Cetak kod QR pada standee di majlis anda.")),
      h("section", { class: "panel" },
        h("h2", { class: "serif" }, packageName(wedding.entitlement?.package)),
        h("ul", { class: "plan" }, ...s.plan.map((line) => h("li", {}, line)))),
      h("div", { class: "fstack" },
        h("button", { class: "btn primary", onclick: () => go(`${s.path}/admin`) }, "Buka dashboard pasangan"),
        h("button", { class: "btn light", onclick: () => go(`${s.path}/standee`) }, "Cetak standee"),
        h("button", { class: "btn light", onclick: () => go(s.path) }, "Lihat halaman tetamu"),
        wedding.entitlement && wedding.entitlement.package !== "penuh" ? h("button", { class: "btn light", onclick: () => go(`/app/upgrade/${wedding.id}`) }, "Naik taraf pakej") : null)));
  }

  start();
  return view;
}
