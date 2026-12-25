import { h, icon } from "./dom.js";
import { t, getLang } from "./i18n.js";
import { displayNames } from "./names.js";
import { uiButton, uiField, uiStatus } from "./ui.js";
import { todayMyt } from "./account-form.js";
import { CREATION_STEPS, EVENT_KINDS, chooseCeremonyName, creationAllowance, ideasFor, kindInfo } from "./creation-flow.js";

const siteHost = (origin) => String(origin).replace(/^https?:\/\//, "").replace(/\/$/, "");
// a lower-case, hyphenated example from the names, only used as a hint (the real address is made by the server when this is left empty)
const slugHint = (a, b) => [a, b].map((n) => String(n || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")).filter(Boolean).join("-") || "majlis-482";

/** 2026-12-25 as 25.12.2026, the way every other page of the app prints a date. */
const reviewDate = (ymd) => (/^\d{4}-\d{2}-\d{2}$/.test(ymd || "") ? ymd.split("-").reverse().join(".") : ymd || "");

/** Five steps (kind, names, event, date and place, review) using the existing validator/payload. Drafts remain in this mounted flow. */
export function createWizard({ validate, onSubmit, onBack, initial = {}, origin = location.origin }) {
  let v = { kind: "", partner1: "", partner2: "", partner1Full: "", partner2Full: "", weddingDate: "", eventName: "", venue: "", slug: "", ...initial.values };
  const LAST = CREATION_STEPS.length - 1;
  let index = Math.max(0, Math.min(LAST, initial.index || 0)), busy = false, disposed = false;
  // The kind decides the words around the names: two names for a wedding, one for anything else (a person, a family, a company).
  const words = (w) => w[getLang() === "en" ? "en" : "ms"];
  const kind = () => kindInfo(v.kind || "wedding");
  const two = () => kind().twoNames;
  let errors = {}, fields = {};
  const root = h("div", { class: "wk-create" });
  const nav = h("ol", { class: "wk-create-steps", "aria-label": t("Langkah penciptaan") });
  const body = h("form", { class: "wk-create-form", novalidate: true, onsubmit: (event) => { event.preventDefault(); next(); } });
  const preview = h("aside", { class: "wk-create-preview", "aria-label": t("Pratonton kad tetamu") });
  const failure = uiStatus({ tone: "bad", urgent: true }); failure.el.hidden = true;
  const controls = h("div", { class: "wk-create-controls" });
  root.append(nav, h("div", { class: "wk-create-columns" }, h("div", {}, body, failure.el, controls), preview));
  const field = (key, label, options = {}) => {
    const f = uiField({ id: `create-${key}`, label: t(label), value: v[key], error: errors[key] || "", ...options,
      onInput: (value) => { v[key] = value; delete errors[key]; f.setError(); paintPreview(); } });
    fields[key] = f; return f.el;
  };
  function paintPreview() {
    preview.replaceChildren(h("p", { class: "wk-owner-eyebrow" }, t("Pratonton kad tetamu")),
      h("div", { class: "wk-create-card" }, h("img", { src: "/brand/seal.webp", alt: "", width: 56, height: 56 }),
        h("p", {}, v.eventName || t("Nama majlis")), h("h2", {}, two() ? `${v.partner1 || "…"} & ${v.partner2 || "…"}` : v.partner1 || "…"),
        h("p", {}, v.weddingDate ? v.weddingDate.split("-").reverse().join(".") : t("Tarikh majlis")), h("p", {}, v.venue)),
      h("p", { class: "wk-owner-hint" }, t("Warna dan gambar muka depan boleh dipilih kemudian dalam Ubah butiran.")));
  }
  function draw(focus = false) {
    fields = {};
    nav.replaceChildren(...CREATION_STEPS.map((s, n) => h("li", {}, uiButton({ label: `${n + 1}. ${t(s.label)}`, disabled: busy || n > index, variant: n === index ? "primary" : "quiet", onClick: () => { index = n; errors = {}; draw(true); } }))));
    nav.children[index].firstChild.setAttribute("aria-current", "step");
    let title, help, content;
    const step = CREATION_STEPS[index].id;
    if (step === "kind") {
      title = t("Majlis apa yang anda raikan?"); help = t("Rupa halaman tetamu sama untuk setiap majlis; anda pilih warnanya kemudian. Jenis majlis hanya menukar perkataan seperti pengantin atau tuan rumah.");
      const group = h("div", { class: "wk-create-kinds", role: "radiogroup", "aria-label": t("Jenis majlis") }, ...EVENT_KINDS.map((id) => {
        const info = kindInfo(id);
        const input = h("input", { type: "radio", name: "create-kind", value: id, checked: v.kind === id,
          onchange: () => { v.kind = id; if (!info.twoNames) { v.partner2 = ""; v.partner2Full = ""; } errors = {}; draw(); root.querySelector(`.wk-create-kinds input[value="${id}"]`)?.focus(); } });
        return h("label", { class: "wk-create-kind" }, input, h("strong", {}, words(info.label)), h("span", {}, words(info.blurb)));
      }));
      fields.kind = { el: group, input: group.querySelector("input:checked") || group.querySelector("input"), setError: () => {} };
      content = [group, ...(errors.kind ? [h("p", { class: "wk-error", role: "alert" }, errors.kind)] : [])];
    } else if (step === "couple" && !two()) {
      title = t("Siapa yang meraikan?"); help = t("Nama seperti yang tetamu kenal: orang yang diraikan, keluarga atau syarikat. Anda boleh menukarnya kemudian.");
      content = [field("partner1", words(kind().nameLabel), { required: true, inputProps: { maxlength: 60, autocomplete: "off", placeholder: kind().namePlaceholder } })];
    } else if (step === "couple") {
      title = t("Siapa yang meraikan?"); help = t("Nama seperti yang tetamu kenal. Nama dan bahasa asal anda dikekalkan.");
      content = [h("div", { class: "wk-create-couple" },
        h("span", { class: "wk-create-orn tl", "aria-hidden": "true" }), h("span", { class: "wk-create-orn tr", "aria-hidden": "true" }), h("span", { class: "wk-create-orn bl", "aria-hidden": "true" }), h("span", { class: "wk-create-orn br", "aria-hidden": "true" }),
        h("div", { class: "wk-create-pair" },
          field("partner1", "Pengantin 1", { required: true, inputProps: { maxlength: 60, autocomplete: "given-name", placeholder: "Hui Min" } }),
          h("span", { class: "wk-create-amp", "aria-hidden": "true" }, "&"),
          field("partner2", "Pengantin 2", { required: true, inputProps: { maxlength: 60, autocomplete: "off", placeholder: "Arun" } })),
        h("p", { class: "wk-create-tip" }, icon("seal"), t("Cukup nama panggilan, seperti yang tetamu kenal. Anda boleh menukarnya kemudian."))),
        field("partner1Full","Nama penuh 1 (pilihan)",{inputProps:{maxlength:100,dir:"auto",placeholder:"Lim Hui Min 林慧敏"}}),
        field("partner2Full","Nama penuh 2 (pilihan)",{inputProps:{maxlength:100,dir:"auto",placeholder:"Arun Kumar அருண்"}})];
    } else if (step === "event") {
      title = t("Namakan majlis ini"); help = two() ? t("Nama ini dipaparkan di atas nama pasangan. Taip nama acara dalam mana-mana bahasa.") : t("Nama ini dipaparkan di atas nama tuan rumah. Taip nama acara dalam mana-mana bahasa.");
      const ideas = h("details", { class: "wk-owner-disclosure" }, h("summary", {}, t("Perlukan idea? Cadangan acara (pilihan)")),
        h("p", { class: "wk-owner-hint" }, t("Cadangan hanya mengisi nama. Warna, bahasa, privasi, kelulusan dan harga tidak berubah.")),
        h("div", { class: "wk-owner-ideas" }, ...ideasFor(v.kind).map((name) => uiButton({ label: name, onClick: () => {
          v = chooseCeremonyName(v, name); fields.eventName.input.value = v.eventName; fields.eventName.setError(); paintPreview();
        } }))));
      content = [field("eventName", "Nama majlis", { required: true, inputProps: { maxlength: 80 } }), ideas];
    } else if (step === "date") {
      title = t("Bila dan di mana?"); help = t("Tarikh diperlukan. Tempat dan alamat halaman boleh dikosongkan.");
      const host = siteHost(origin);
      const slugField = field("slug", "Alamat halaman tetamu (pilihan)", { hint: t("Ini ialah alamat web yang dibuka tetamu apabila mereka mengimbas kod QR. Biarkan kosong dan kami pilihkan untuk anda. Tidak boleh ditukar selepas kod QR dicetak."),
        inputProps: { maxlength: 41, autocapitalize: "none", spellcheck: "false", autocomplete: "off", placeholder: slugHint(v.partner1, two() ? v.partner2 : "") } });
      const input = fields.slug.input;
      const addr = h("p", { class: "wk-create-address", "aria-live": "polite" });
      const showAddr = () => { const typed = String(v.slug || "").trim().toLowerCase(); addr.replaceChildren(h("span", {}, t("Tetamu akan membuka")), h("strong", {}, `${host}/`, h("b", {}, typed || slugHint(v.partner1, two() ? v.partner2 : "")), typed ? "" : h("i", {}, ` (${t("contoh")})`))); };
      const wrap = h("div", { class: "wk-create-slug" }, h("span", { class: "wk-create-slug-host", "aria-hidden": "true" }, `${host}/`));
      input.replaceWith(wrap); wrap.append(input);
      input.addEventListener("input", showAddr); showAddr();
      content = [field("weddingDate", "Tarikh majlis", { type: "date", required: true, inputProps: { min: todayMyt() } }),
        field("venue", "Tempat (pilihan)", { inputProps: { maxlength: 120 } }),
        slugField, addr, h("p", { class: "wk-owner-hint" }, words({ms:"Guna huruf kecil, nombor dan sengkang sahaja, contohnya majlis-482.",en:"Use lowercase letters, numbers and hyphens, for example event-482."}))];
    } else {
      title = t("Semak dan sahkan."); help = t("Semak butiran sebelum mencipta majlis sebenar anda.");
      const { plan, closes } = creationAllowance(v.weddingDate);
      content = [h("dl", { class: "wk-owner-review" }, ...[["Jenis majlis", words(kind().label)], [two() ? "Pasangan" : "Nama", displayNames(v.partner1, two() ? v.partner2 : "")], ["Nama majlis", v.eventName], ["Tarikh majlis", reviewDate(v.weddingDate)], ["Tempat", v.venue || t("Dilangkau")], ["Alamat halaman tetamu", `${siteHost(origin)}/${v.slug || ""}${v.slug ? "" : t("(dijana untuk anda)")}`]].flatMap(([key, value]) => [h("dt", {}, t(key)), h("dd", {}, value)])),
        uiStatus({ title: plan.label, message: t("{events} majlis · {memories} kenangan keseluruhan · sehingga {date}", { events: plan.eventSlots, memories: plan.memoryCap, date: closes }), tone: "info" }).el];
    }
    const heading = h("h1", { class: "wk-page-title", tabindex: "-1" }, title);
    body.replaceChildren(h("p", { class: "wk-owner-eyebrow wk-create-eyebrow" }, t("Langkah {n} daripada {total}", { n: index + 1, total: CREATION_STEPS.length })), heading, h("p", { class: "wk-owner-lead" }, help), ...content);
    controls.replaceChildren(uiButton({ label: t("Kembali"), disabled: busy, onClick: () => { if (index) { index--; errors = {}; draw(true); } else onBack?.(); } }),
      uiButton({ label: busy ? t("Menyimpan…") : index === LAST ? t("Cipta majlis percuma") : t("Seterusnya"), variant: "primary", disabled: busy, onClick: next }));
    paintPreview();
    if (focus) (Object.values(fields)[0]?.input || heading).focus({ preventScroll: true });
  }
  async function next() {
    if (busy || disposed) return;
    if (CREATION_STEPS[index].id === "kind" && !v.kind) { errors = { kind: t("Pilih jenis majlis untuk meneruskan.") }; draw(); fields.kind?.input?.focus(); return; }
    const result = validate(v);
    const keys = index === LAST ? Object.keys(result.errors) : CREATION_STEPS[index].keys;
    errors = Object.fromEntries(keys.filter((key) => result.errors[key]).map((key) => [key, result.errors[key]]));
    if (Object.keys(errors).length) {
      if (index === LAST) index = CREATION_STEPS.findIndex((s) => s.keys.some((key) => errors[key]));
      draw(); const bad = Object.keys(errors)[0]; fields[bad]?.el.closest("details")?.setAttribute("open", ""); fields[bad]?.input.focus(); return;
    }
    if (index < LAST) { index++; draw(true); return; }
    busy = true; failure.el.hidden = true; draw();
    try {
      const error = await onSubmit({ ...v });
      if (!disposed && error?.field) {
        // a problem that belongs to one field: go back to its step and show it there
        errors = { [error.field]: error.message };
        index = Math.max(0, CREATION_STEPS.findIndex((s) => s.keys.includes(error.field)));
        busy = false; draw(); fields[error.field]?.input.focus();
      } else if (!disposed && error) { failure.update({ message: error }); failure.el.hidden = false; }
    } catch { if (!disposed) { failure.update({ message: t("Tidak dapat menyimpan. Semak sambungan dan cuba lagi.") }); failure.el.hidden = false; } }
    finally { if (!disposed) { busy = false; draw(); } }
  }
  root.snapshot = () => ({ values: { ...v }, index, busy });
  root.cleanup = () => { disposed = true; };
  draw(); return root;
}
