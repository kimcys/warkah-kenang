import { accountEventPath, dashboardPath, eventLinksPath, eventEditorPath, eventToolPath, guestPreviewPath, screenPreviewPath, selectedEventIndex, ownedEvent } from "../lib/dashboard-navigation.js";
import { setupChecklist } from "../lib/setup-checklist.js";
import { setupEvent } from "../lib/setup-progress.js";
import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { packageName } from "../lib/packages.js";
import { WEDDING_LIMIT, dismissPending, errorMessage, eventStatus, isSignedOut, pendingActivation, readySummary, todayMyt, validateNewEvent, validateNewWedding } from "../lib/account-form.js";
import { signInView } from "./signin.js";
import { pendingBanner } from "../lib/billing-view.js";
import { resultView, upgradeView } from "./billing.js";
import { staffView } from "./staff.js";
import { editView } from "./edit.js";
import { t, langLinks } from "../lib/i18n.js";
import { whatsappLink } from "../lib/site.js";
import { brandLock } from "../lib/brand.js";
import { createWizard } from "../lib/create-wizard.js";
import { readyView } from "../lib/ready-view.js";
import { shelf } from "../lib/shelf.js";

// The couple's own page at /app: sign in with an emailed code, create a wedding and its first event, then get the guest link,
// QR code and event code. Needs the new API (VITE_API=1); the older backends create events in Studio.
export function account({ go, path = [] }) {
  const store = getStore();
  const api = store.account;
  const view = h("div", { class: "acct" });
  const show = (...nodes) => { view.replaceChildren(...nodes); window.scrollTo(0, 0); };
  // Every account page carries Warkah's own bar (the wordmark, the language and the way out), then its own title row.
  const page = (...nodes) => h("main", { class: "page" },
    h("div", { class: "brandbar" }, brandLock(),
      h("span", { class: "brandright" }, currentUser ? (currentUser.role === "admin" ? h("button", { class: "linkbtn", onclick: () => go("/app/admin") }, t("Admin Warkah")) : null) : null, currentUser ? signOut : null, langLinks())),
    ...nodes);
  // On a laptop the account pages use the whole window: "wide" pages fill it, "cols" pages flow into two columns, the rest (forms) stay a readable width.
  const wide = (el, cols = false) => (el.classList.add("wide"), cols && el.classList.add("cols"), el);
  const header = (title, back, right) => h("header", { class: "bar" },
    back ? h("button", { class: "iconbtn", "aria-label": t("Kembali"), onclick: back }, icon("back")) : null,
    h("h1", {}, title), right || null);
  const waiting = (title) => page(header(title), h("p", { class: "muted center pad2" }, t("Memuatkan…")));

  if (!api) {
    show(page(header(t("Akaun pasangan")), h("p", { class: "muted center pad2" }, t("Halaman ini belum tersedia. Hubungi Warkah untuk menyediakan majlis anda."))));
    return view;
  }

  let currentUser = null; // set by start(); its role decides whether the Admin link shows
  const copy = async (value) => {
    try { await navigator.clipboard.writeText(value); toast(t("Pautan disalin")); } catch { toast(t("Tidak dapat menyalin. Salin pautan itu secara manual.")); }
  };
  const signOut = h("button", { class: "linkbtn", onclick: async () => { await api.signOut(); go("/app"); } }, t("Log keluar"));
  /** A labelled input with room for its own error message. */
  function field(label, input, hint, { flat = false } = {}) {
    const err = h("span", { class: "err", role: "alert" });
    return { node: h("label", { class: flat ? "field flat" : "field" }, label, input, hint ? h("span", { class: "muted" }, hint) : null, err), err, input };
  }
  const input = (attrs) => h("input", { autocomplete: "off", ...attrs });

  /* ---------- sign in ---------- */
  function signIn() {
    show(signInView({
      eyebrow: t("Akaun Pasangan"), title: t("Cipta kenangan majlis anda"),
      leadCode: t("Masukkan e-mel anda. Kami akan menghantar kod 6 digit untuk log masuk, tanpa kata laluan."),
      emailCode: api.emailCode, onDone: start
    }));
  }

  async function start() {
    show(waiting(t("Majlis saya")));
    let user;
    try { user = await api.whenAuth(); } catch (e) {
      console.error(e);
      show(page(header(t("Majlis saya")), h("p", { class: "err center pad2" }, t("Tidak dapat menyemak log masuk. Cuba lagi.")), h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: start }, t("Cuba lagi")))));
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
    if (section === "edit" && a) { const q = new URLSearchParams(location.search); return editView(ctx, a, { eventSlug: q.get("event") || undefined, tab: q.has("event") ? "events" : "details", returnTab: q.get("returnTab"), returnTo: q.get("returnTo") }); }
    if (section === "links" && a) return linksPage(decodeURIComponent(a));
    if (section === "upgrade" && a) return upgradeView(ctx, a);
    if (section === "billing" && (a === "success" || a === "failed")) return resultView(ctx, a, new URLSearchParams(location.search).get("order"));
    return home();
  }

  /* ---------- the couple's weddings ---------- */
  async function home(notice = "") {
    show(waiting(t("Majlis saya")));
    let weddings;
    try { weddings = await api.listWeddings(); } catch (e) {
      if (isSignedOut(e)) return signIn();
      console.error(e);
      show(page(header(t("Majlis saya")), h("p", { class: "err center pad2" }, t("Tidak dapat memuatkan majlis anda.")), h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => home() }, t("Cuba lagi")))));
      return;
    }
    if (!weddings.length) return weddingForm();
    const entries = weddings.flatMap((w) => (w.events || []).map((e) => ({ w, e })));
    let selected = new URLSearchParams(location.search).get("event");
    try { selected ||= sessionStorage.getItem("kenang-account-event"); } catch { /* private mode */ }
    const start = selectedEventIndex(entries, selected);
    const created = new URLSearchParams(location.search).has("created");
    // What each wedding could buy and any unfinished payment. A failure here only hides the upgrade button.
    const billing = new Map((await Promise.allSettled(weddings.map((w) => api.getBilling(w.id)))).map((r, i) => [weddings[i].id, r.status === "fulfilled" ? r.value : null]));

    /** A package asked for over WhatsApp and not yet switched on: a small note the couple can close. */
    const waitingNote = (w) => {
      const p = pendingActivation(localStorage, w.id, w.entitlement?.package);
      if (!p) return null;
      return h("div", { class: "hh-banner info", role: "status" }, icon("timer"),
        h("span", { class: "msg" }, h("strong", {}, t("Menunggu pengaktifan")), h("span", {}, t("Kami akan mengaktifkan pakej anda selepas pembayaran diterima."))),
        h("button", { class: "hh-link", onclick: (ev) => { dismissPending(localStorage, w.id); ev.currentTarget.closest(".hh-banner").remove(); } }, t("Tutup")));
    };

    /** The unfinished-payment banner, shown on the wedding it belongs to. */
    const pendingRow = (b) => {
      const banner = pendingBanner(b?.pendingPayment);
      return banner ? h("div", { class: "hh-banner info" }, icon("alert"), h("span", { class: "msg" }, banner.text), h("a", { class: "hh-link", href: banner.url }, t("Teruskan"))) : null;
    };

    show(wide(page(
      header(t("Majlis saya")),
      h("p", { class: "muted pad20" }, t("Pilih majlis untuk membuka dashboard, menyemak kenangan atau mengubah tetapan.")),
      created ? h("p", { class: "banner", role: "status" }, t("Majlis anda telah dicipta. Buka Persediaan untuk menyemak butiran, kelulusan dan kod QR.")) : null,
      notice ? h("p", { class: "muted pad20" }, notice) : null,
      // the notes that belong to a wedding (an unfinished payment, a package waiting to be switched on), then the shelf of its events
      h("div", { class: "fstack cards" }, ...weddings.flatMap((w) => [pendingRow(billing.get(w.id)), waitingNote(w)]).filter(Boolean)),
      shelf({
        entries, start,
        acts: {
          go, ready: (_w, e) => go(eventLinksPath(e.slug)),
          select: (e) => { if (created && e.slug !== entries[start]?.e.slug) view.querySelector(".setup-checklist.compact")?.remove(); history.replaceState(history.state, "", accountEventPath(e.slug)); try { sessionStorage.setItem("kenang-account-event", e.slug); } catch { /* private mode */ } },
          addEvent: (w) => eventForm(w), canAdd: (w) => Boolean(w.entitlement) && (w.events || []).length < w.entitlement.eventSlots,
          upgrade: (w) => Boolean(billing.get(w.id)?.offers?.length)
        }
      }),
      created && entries[start] ? setupChecklist({ event: setupEvent(entries[start].w, entries[start].e), settings: entries[start].e.settings, go, compact: true }) : null,
      ...weddings.filter((w) => !(w.events || []).length).map((w) => h("section", { class: "panel incomplete-event" },
        h("h2", {}, `${w.partner1} & ${w.partner2}`), h("p", {}, t("Butiran pasangan sudah disimpan. Lengkapkan majlis pertama untuk membuka dashboard.")),
        h("button", { type: "button", class: "btn primary", onclick: () => eventForm(w) }, t("Lengkapkan majlis pertama")))),
      weddings.length >= WEDDING_LIMIT
        // a full account is told so here, with a way to ask for more, instead of finding out after filling in the form
        ? h("div", { class: "page-pad" }, h("div", { class: "hh-banner info", role: "status" }, icon("alert"),
            h("span", { class: "msg" }, h("strong", {}, t("Had majlis perkahwinan dicapai")), h("span", {}, t("Satu akaun boleh mempunyai {n} majlis perkahwinan. Jika anda memerlukan lebih, hubungi kami.", { n: WEDDING_LIMIT }))),
            h("a", { class: "hh-link", href: whatsappLink(t("Salam, saya mahu tanya tentang lebih banyak majlis perkahwinan untuk akaun saya.")), target: "_blank", rel: "noopener" }, t("Hubungi Warkah"))))
        : h("div", { class: "sh-new" }, h("button", { class: "btn light", onclick: () => weddingForm(weddings.length) }, icon("plus"), t("Cipta majlis perkahwinan baharu"))))));
  }

  /* ---------- create a wedding and its first event ---------- */
  function weddingForm(existing = 0) {
    const wizard = createWizard({
      validate: (values) => validateNewWedding(values, todayMyt()),
      onBack: existing ? () => home() : null,
      onSubmit: async (values) => {
        const result = validateNewWedding(values, todayMyt());
        let wedding;
        try { wedding = await api.createWedding(result.payload.wedding); } catch (e) {
          if (isSignedOut(e)) { signIn(); return; }
          console.error(e); return errorMessage(e);
        }
        try {
          const event = await api.createEvent(wedding.id, result.payload.event); go(`${accountEventPath(event.slug)}&created=1`);
        } catch (e) {
          if (isSignedOut(e)) { signIn(); return; }
          // The wedding is saved; only its first event is missing. Let them fix that, without entering everything again.
          console.error(e);
          eventForm({ ...wedding, events: [] }, { name: result.payload.event.name, slug: result.payload.event.slug, notice: t("Majlis perkahwinan anda telah disimpan, tetapi majlis pertama belum dicipta. {msg}", { msg: errorMessage(e) }) });
        }
      }
    });
    show(page(wizard));
  }

  /* ---------- add an event to a wedding (also finishes a wedding whose first event failed) ---------- */
  function eventForm(wedding, { name = "", slug = "", notice = "" } = {}) {
    const first = !(wedding.events || []).length;
    const f = {
      name: field(t("Nama majlis"), input({ type: "text", maxlength: 80, value: name, placeholder: t("Majlis Resepsi") })),
      date: field(t("Tarikh majlis"), input({ type: "date", min: todayMyt(), value: first ? wedding.weddingDate || "" : "" }),
        first ? "" : t("Setiap majlis mendapat tempoh dinding sendiri, dikira dari tarikhnya.")),
      slug: field(t("Pautan khas (pilihan)"), input({ type: "text", maxlength: 41, value: slug, placeholder: "aiman-alyana-resepsi", autocapitalize: "none", spellcheck: "false" }),
        t("Tidak boleh ditukar selepas dicetak. Biarkan kosong untuk dijana."))
    };
    const formErr = h("p", { class: "err center", role: "alert" }, "");
    const save = h("button", { class: "btn primary" }, t("Cipta majlis"));
    save.addEventListener("click", async () => {
      formErr.textContent = "";
      const result = validateNewEvent(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.input.value])), todayMyt(), { requiredDate: !first });
      for (const [k, v] of Object.entries(f)) v.err.textContent = result.errors[k] || "";
      if (!result.ok) { formErr.textContent = t("Sila semak maklumat yang ditandakan."); return; }
      save.disabled = true; save.textContent = t("Menyimpan…");
      try { const event = await api.createEvent(wedding.id, result.payload); go(`${accountEventPath(event.slug)}&created=1`); } catch (e) {
        if (isSignedOut(e)) return signIn();
        console.error(e); formErr.textContent = errorMessage(e); save.disabled = false; save.textContent = t("Cipta majlis");
      }
    });
    show(page(
      header(first ? t("Majlis pertama") : t("Tambah majlis"), () => home()),
      notice ? h("p", { class: "err pad20" }, notice) : null,
      h("p", { class: "muted pad20" }, `${wedding.partner1} & ${wedding.partner2}`),
      f.name.node, f.date.node, f.slug.node, formErr, h("div", { class: "page-pad" }, save)));
  }

  async function linksPage(slug) {
    show(waiting(t("Pautan & QR")));
    try {
      const found = ownedEvent(await api.listWeddings(), slug);
      if (!found) { show(page(header(t("Pautan & QR"), () => go("/app")), h("p", { class: "err pad20" }, t("Majlis itu tidak dijumpai.")))); return; }
      ready(found.w, found.e);
    } catch (e) {
      if (isSignedOut(e)) return signIn();
      show(page(header(t("Pautan & QR"), () => go("/app")), h("p", { class: "err pad20" }, t("Tidak dapat memuatkan butiran.")),
        h("button", { type: "button", class: "btn light", onclick: () => linksPage(slug) }, t("Cuba lagi"))));
    }
  }

  /* ---------- the event is ready: link, QR, code ---------- */
  function ready(wedding, event) {
    const s = readySummary(wedding, event, location.origin);
    const full = wedding.entitlement?.package === "penuh";
    const links = {
      setup: () => go(dashboardPath(event.slug, "persediaan")), print: () => go(eventToolPath(event.slug, "standee", "ringkasan", "links")), guest: guestPreviewPath(event.slug), tv: screenPreviewPath(event.slug, "ringkasan", "links"),
      edit: () => go(eventEditorPath([wedding], event.slug, "ringkasan", "links")), dashboard: () => go(dashboardPath(event.slug)), upgrade: wedding.entitlement && !full ? () => go(`/app/upgrade/${wedding.id}`) : null
    };
    const view = readyView({ s, event, links, copy });
    show(page(
      h("div", { class: "rd-back" }, h("button", { type: "button", class: "hh-link", onclick: () => go(accountEventPath(event.slug)) }, icon("back"), t("Majlis saya"))),
      h("div", { class: "links-dashboard-entry" }, h("button", { type: "button", class: "btn primary", onclick: links.dashboard }, icon("arrow"), t("Buka dashboard majlis"))),
      view,
      setupChecklist({ event: setupEvent(wedding, event), settings: event.settings, go, edit: links.edit }),
      h("details", { class: "rd-plan" }, h("summary", {}, packageName(wedding.entitlement?.package)), h("ul", { class: "plan" }, ...s.plan.map((line) => h("li", {}, line))))));
  }

  start();
  return view;
}
