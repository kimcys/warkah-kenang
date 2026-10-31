import { h, icon, toast } from "../lib/dom.js";
import { getStore } from "../lib/store.js";
import { qrDataUrl } from "../lib/qr.js";
import { packageName } from "../lib/packages.js";
import { WEDDING_LIMIT, dismissPending, errorMessage, eventStatus, isSignedOut, pendingActivation, readySummary, todayMyt, validateNewEvent, validateNewWedding } from "../lib/account-form.js";
import { signInView } from "./signin.js";
import { pendingBanner } from "../lib/billing-view.js";
import { resultView, upgradeView } from "./billing.js";
import { staffView } from "./staff.js";
import { editView } from "./edit.js";
import { t, langLinks } from "../lib/i18n.js";
import { whatsappLink } from "../lib/site.js";

// The couple's own page at /app: sign in with an emailed code, create a wedding and its first event, then get the guest link,
// QR code and event code. Needs the new API (VITE_API=1); the older backends create events in Studio.
export function account({ go, path = [] }) {
  const store = getStore();
  const api = store.account;
  const view = h("div", { class: "acct" });
  const show = (...nodes) => { view.replaceChildren(...nodes); window.scrollTo(0, 0); };
  // Every account page carries Warkah's own bar (the wordmark, the language and the way out), then its own title row.
  const page = (...nodes) => h("main", { class: "page" },
    h("div", { class: "brandbar" }, h("img", { src: "/brand/wordmark-maroon.png", alt: "warkah", height: "26" }),
      h("span", { class: "brandright" }, currentUser ? (currentUser.role === "admin" ? h("button", { class: "linkbtn", onclick: () => go("/app/admin") }, "Admin") : null) : null, currentUser ? signOut : null, langLinks())),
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
  const signOut = h("button", { class: "linkbtn", onclick: async () => { await api.signOut(); signIn(); } }, t("Log keluar"));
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
    if (section === "edit" && a) return editView(ctx, a);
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
    // What each wedding could buy and any unfinished payment. A failure here only hides the upgrade button.
    const billing = new Map((await Promise.allSettled(weddings.map((w) => api.getBilling(w.id)))).map((r, i) => [weddings[i].id, r.status === "fulfilled" ? r.value : null]));

    const statusChip = (e) => { const st = eventStatus(e); return h("span", { class: `wc-status ${st.kind}` }, h("i", { "aria-hidden": "true" }), st.label); };
    const eventRow = (w, e) => h("div", { class: "wc-event" },
      h("div", { class: "wc-ehead" },
        h("div", { class: "wc-etitle" }, h("strong", {}, e.name), statusChip(e)),
        h("span", { class: "wc-emeta" }, e.date ? `${e.date.split("-").reverse().join(".")} \u00b7 ` : "", h("code", {}, `/${e.slug}`))),
      h("div", { class: "wc-eactions" },
        h("button", { class: "btn primary slim", onclick: () => go(`/${e.slug}/admin`) }, t("Papan pemuka")),
        h("button", { class: "hh-link", onclick: () => ready(w, e) }, t("Pautan & QR")),
        h("button", { class: "hh-link", onclick: () => go(`/${e.slug}`) }, t("Halaman tetamu"))));

    /** A package asked for over WhatsApp and not yet switched on: a small note the couple can close. */
    const waitingNote = (w) => {
      const p = pendingActivation(localStorage, w.id, w.entitlement?.package);
      if (!p) return null;
      return h("div", { class: "hh-banner info", role: "status" }, icon("timer"),
        h("span", { class: "msg" }, h("strong", {}, t("Menunggu pengaktifan")), h("span", {}, t("Kami akan mengaktifkan pakej anda selepas pembayaran diterima."))),
        h("button", { class: "hh-link", onclick: (ev) => { dismissPending(localStorage, w.id); ev.currentTarget.closest(".hh-banner").remove(); } }, t("Tutup")));
    };

    const card = (w) => h("section", { class: "wcard" },
      h("div", { class: "wc-head" },
        h("h2", {}, `${w.partner1} & ${w.partner2}`),
        h("span", { class: "wc-meta" }, [w.weddingDate ? w.weddingDate.split("-").reverse().join(".") : "", packageName(w.entitlement?.package)].filter(Boolean).join(" \u00b7 "))),
      pendingRow(billing.get(w.id)),
      waitingNote(w),
      ...(w.events || []).map((e) => eventRow(w, e)),
      h("div", { class: "wc-foot" },
        h("button", { class: "hh-link", onclick: () => go(`/app/edit/${w.id}`) }, t("Ubah butiran")),
        w.entitlement && (w.events || []).length < w.entitlement.eventSlots ? h("button", { class: "hh-link", onclick: () => eventForm(w) }, t("Tambah majlis")) : null,
        billing.get(w.id)?.offers?.length ? h("button", { class: "hh-link", onclick: () => go(`/app/upgrade/${w.id}`) }, t("Naik taraf pakej")) : null));

    /** The unfinished-payment banner, shown on the wedding it belongs to. */
    const pendingRow = (b) => {
      const banner = pendingBanner(b?.pendingPayment);
      return banner ? h("div", { class: "hh-banner info" }, icon("alert"), h("span", { class: "msg" }, banner.text), h("a", { class: "hh-link", href: banner.url }, t("Teruskan"))) : null;
    };

    show(wide(page(
      header(t("Majlis saya")),
      notice ? h("p", { class: "muted pad20" }, notice) : null,
      h("div", { class: "fstack cards" }, ...weddings.map(card)),
      weddings.length >= WEDDING_LIMIT
        // a full account is told so here, with a way to ask for more, instead of finding out after filling in the form
        ? h("div", { class: "page-pad" }, h("div", { class: "hh-banner info", role: "status" }, icon("alert"),
            h("span", { class: "msg" }, h("strong", {}, t("Had majlis perkahwinan dicapai")), h("span", {}, t("Satu akaun boleh mempunyai {n} majlis perkahwinan. Jika anda memerlukan lebih, hubungi kami.", { n: WEDDING_LIMIT }))),
            h("a", { class: "hh-link", href: whatsappLink(t("Salam, saya mahu tanya tentang lebih banyak majlis perkahwinan untuk akaun saya.")), target: "_blank", rel: "noopener" }, t("Hubungi Warkah"))))
        : h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => weddingForm(weddings.length) }, t("Cipta majlis perkahwinan baharu"))))));
  }

  /* ---------- create a wedding and its first event ---------- */
  function weddingForm(existing = 0) {
    const f = {
      partner1: field(t("Panggilan pengantin 1"), input({ type: "text", maxlength: 60, placeholder: "Aiman" }), undefined, { flat: true }),
      partner2: field(t("Panggilan pengantin 2"), input({ type: "text", maxlength: 60, placeholder: "Alyana" }), undefined, { flat: true }),
      weddingDate: field(t("Tarikh majlis"), input({ type: "date", min: todayMyt() }), t("Dinding kenangan dibuka sehingga beberapa hari selepas tarikh ini.")),
      venue: field(t("Tempat (pilihan)"), input({ type: "text", maxlength: 120, placeholder: "Dewan Seri Endon" })),
      eventName: field(t("Nama majlis"), input({ type: "text", maxlength: 80, value: "Majlis" }), t("Cth. Majlis Akad Nikah, Majlis Resepsi.")),
      slug: field(t("Pautan khas (pilihan)"), input({ type: "text", maxlength: 41, placeholder: "aiman-alyana", autocapitalize: "none", spellcheck: "false" }),
        t("Ini akan menjadi pautan pada kod QR anda dan tidak boleh ditukar selepas dicetak. Biarkan kosong untuk dijana daripada nama anda."))
    };
    const formErr = h("p", { class: "err center", role: "alert" });
    const showErrors = (errors) => { for (const [k, v] of Object.entries(f)) v.err.textContent = errors[k] || ""; };
    const save = h("button", { class: "btn primary" }, t("Cipta majlis"));

    save.addEventListener("click", async () => {
      formErr.textContent = "";
      const values = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.input.value]));
      const result = validateNewWedding(values, todayMyt());
      showErrors(result.errors);
      if (!result.ok) { formErr.textContent = t("Sila semak maklumat yang ditandakan."); return; }
      save.disabled = true; save.textContent = t("Menyimpan…");
      let wedding;
      try { wedding = await api.createWedding(result.payload.wedding); } catch (e) {
        if (isSignedOut(e)) return signIn();
        console.error(e); formErr.textContent = errorMessage(e); save.disabled = false; save.textContent = t("Cipta majlis"); return;
      }
      try {
        ready(wedding, await api.createEvent(wedding.id, result.payload.event));
      } catch (e) {
        if (isSignedOut(e)) return signIn();
        // The wedding is saved; only its first event is missing. Let them fix that, without entering everything again.
        console.error(e);
        eventForm({ ...wedding, events: [] }, { name: result.payload.event.name, slug: result.payload.event.slug, notice: t("Majlis perkahwinan anda telah disimpan, tetapi majlis pertama belum dicipta. {msg}", { msg: errorMessage(e) }) });
      }
    });

    show(page(
      header(existing ? t("Majlis baharu") : t("Cipta majlis anda"), existing ? () => home() : null),
      h("p", { class: "muted pad20" }, t("Semua boleh diubah kemudian. Anda bermula dengan pakej percuma; nama penuh boleh ditambah di halaman Ubah butiran.")),
      h("div", { class: "two pad20" }, f.partner1.node, f.partner2.node),
      f.weddingDate.node, f.venue.node, f.eventName.node, f.slug.node,
      formErr, h("div", { class: "page-pad" }, save)));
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
      try { ready(wedding, await api.createEvent(wedding.id, result.payload)); } catch (e) {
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

  /* ---------- the event is ready: link, QR, code ---------- */
  function ready(wedding, event) {
    const s = readySummary(wedding, event, location.origin);
    const qr = h("img", { class: "qrimg", alt: t("Kod QR untuk tetamu"), width: 200, height: 200 });
    qrDataUrl(s.url, { size: 480 }).then((src) => { qr.src = src; }).catch(() => { qr.hidden = true; });
    const row = (label, value) => value ? [h("span", { class: "muted" }, label), h("strong", {}, value)] : [];
    show(page(
      header(t("Majlis anda sudah siap"), () => home()),
      h("div", { class: "ready-seal" }, h("img", { src: "/brand/seal.png", alt: "", width: 64, height: 64 })),
      h("section", { class: "panel" },
        h("h2", { class: "serif" }, s.names),
        h("p", { class: "muted" }, [event.name, s.dateLabel].filter(Boolean).join(" · ")),
        qr,
        h("div", { class: "linkrow" }, h("code", {}, s.url), h("button", { class: "btn light slim", onclick: () => copy(s.url) }, t("Salin"))),
        h("div", { class: "kv" }, ...row(t("Kod majlis"), s.code), ...row("Hashtag", s.hashtag), ...row(t("Dinding aktif hingga"), s.activeUntil)),
        h("p", { class: "muted" }, t("Tetamu mengimbas kod QR ini, atau menaip kod majlis di halaman /join. Cetak kod QR pada standee di majlis anda."))),
      h("section", { class: "panel" },
        h("h2", { class: "serif" }, packageName(wedding.entitlement?.package)),
        h("ul", { class: "plan" }, ...s.plan.map((line) => h("li", {}, line)))),
      h("div", { class: "fstack" },
        h("button", { class: "btn primary", onclick: () => go(`/app/edit/${wedding.id}`) }, t("Pilih rupa halaman")),
        h("button", { class: "btn light", onclick: () => go(`${s.path}/admin`) }, t("Buka dashboard pasangan")),
        h("button", { class: "btn light", onclick: () => go(`${s.path}/standee`) }, t("Cetak standee")),
        h("button", { class: "btn light", onclick: () => go(s.path) }, t("Lihat halaman tetamu")),
        wedding.entitlement && wedding.entitlement.package !== "penuh" ? h("button", { class: "btn light", onclick: () => go(`/app/upgrade/${wedding.id}`) }, t("Naik taraf pakej")) : null)));
  }

  start();
  return view;
}
