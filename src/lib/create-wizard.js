import { h, icon } from "./dom.js";
import { t } from "./i18n.js";

// Creating a wedding as a conversation (v2): one short question at a time, with the guest card filling in above as each answer is given, a list
// of the answers so far (tap one to change it), and the last step to check and create. The questions are today's fields: the two names, the
// date, the kind of majlis, the venue (optional) and the link for the QR (optional). Design: docs/ui-audit/v2/Warkah v2 Create Wedding Prototype.
// The checks are the same ones as before (validateNewWedding in src/lib/account-form.js); the server stays the authority.

const KINDS = () => [t("Majlis Akad Nikah"), t("Majlis Resepsi"), t("Majlis Bertandang"), t("Akad & Resepsi")];
const slugOf = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const dmy = (iso) => (iso ? iso.split("-").reverse().join(".") : "");

/**
 * Builds the conversation. `validate(values)` is validateNewWedding bound to today; `onSubmit(values)` creates the wedding and resolves to an
 * error message to show, or nothing when it worked (the caller then moves on). `onBack` leaves the form from the first question.
 */
export function createWizard({ validate, onSubmit, onBack, origin = location.origin }) {
  const v = { partner1: "", partner2: "", weddingDate: "", kind: "", custom: "", venue: "", slug: "" };
  const eventName = () => (v.kind === "custom" ? v.custom.trim() : v.kind);
  const values = () => ({ partner1: v.partner1, partner2: v.partner2, weddingDate: v.weddingDate, venue: v.venue, eventName: eventName(), slug: v.slug });
  const names = () => (v.partner1.trim() || v.partner2.trim() ? `${v.partner1.trim() || "…"} & ${v.partner2.trim() || "…"}` : t("Nama pasangan"));
  const tag = () => `#${v.partner1.replace(/\s/g, "")}${v.partner2.replace(/\s/g, "")}${(v.weddingDate || "").slice(0, 4)}`;
  const slugHint = () => slugOf(`${v.partner1}-${v.partner2}`) || "aiman-alyana";

  /** The steps: which error keys of the validator belong to them, whether they can be skipped, and how their answer reads. */
  const STEPS = [
    { id: "names", label: t("Pasangan"), keys: ["partner1", "partner2"], answer: () => names() },
    { id: "date", label: t("Tarikh"), keys: ["weddingDate"], answer: () => dmy(v.weddingDate) },
    { id: "type", label: t("Majlis"), keys: ["eventName"], answer: () => eventName() },
    { id: "venue", label: t("Tempat"), keys: ["venue"], skip: true, answer: () => v.venue.trim() || t("Dilangkau") },
    { id: "link", label: t("Pautan"), keys: ["slug"], skip: true, answer: () => (v.slug.trim() ? `/${v.slug.trim().toLowerCase()}` : t("Dijana daripada nama")) },
    { id: "confirm", label: t("Sahkan"), keys: [] }
  ];
  let i = 0;
  let busy = false;
  const root = h("div", { class: "cw" });
  const errors = {};

  const err = (keys) => keys.map((k) => errors[k]).find(Boolean) || "";
  const stepOk = (s) => { const res = validate(values()); return !s.keys.some((k) => res.errors[k]); };
  const run = (s) => { const res = validate(values()); for (const k of Object.keys(errors)) delete errors[k]; for (const k of s.keys) if (res.errors[k]) errors[k] = res.errors[k]; return !s.keys.some((k) => res.errors[k]); };

  const input = (key, label, props = {}) => {
    const el = h("input", { class: "cw-in", type: "text", autocomplete: "off", value: v[key], "aria-label": label, ...props });
    el.addEventListener("input", () => { v[key] = el.value; delete errors[key]; paintCard(); paintNext(); });
    el.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); next(); } });
    return h("label", { class: "cw-field" }, h("span", {}, label), el);
  };

  // ---- the card that fills in ----
  const cardKind = h("span", { class: "k" });
  const cardNames = h("b", { class: "n" });
  const cardMeta = h("span", { class: "m" });
  const card = h("div", { class: "cw-card", "aria-hidden": "true" }, h("div", { class: "cw-ph" }, h("img", { src: "/brand/seal.webp", alt: "", width: 56, height: 56 })), cardKind, cardNames, h("span", { class: "r" }), cardMeta);
  const paintCard = () => {
    cardKind.textContent = eventName() || t("Jenis majlis");
    cardNames.textContent = names();
    cardNames.classList.toggle("empty", !v.partner1.trim() && !v.partner2.trim());
    cardMeta.textContent = (dmy(v.weddingDate) || t("Tarikh")) + (i >= 5 ? ` · ${tag()}` : "");
  };

  const prog = h("i", { class: "fill" });
  const stepTxt = h("span", { class: "cw-step" });
  const top = h("div", { class: "cw-top" },
    h("button", { type: "button", class: "iconbtn", "aria-label": t("Kembali"), onclick: () => (i > 0 ? go(i - 1) : onBack?.()) }, icon("back")),
    h("div", { class: "cw-prog" }, h("div", { class: "pbar" }, prog), stepTxt));
  const done = h("div", { class: "cw-done" });
  const body = h("div", { class: "cw-q" });
  const next$ = h("button", { type: "button", class: "btn primary cw-next", onclick: () => next() });
  const skip$ = h("button", { type: "button", class: "cw-skip", onclick: () => go(i + 1) }, t("Langkau, isi kemudian"));
  const fail = h("p", { class: "err center", role: "alert" });
  const actions = h("div", { class: "cw-actions" }, next$, skip$, fail);
  root.append(top, card, done, body, actions);

  const paintNext = () => {
    const s = STEPS[i];
    const ok = s.id === "confirm" ? !busy : stepOk(s) && (s.skip || s.id !== "type" || eventName());
    next$.classList.toggle("dim", !ok);
    next$.setAttribute("aria-disabled", ok ? "false" : "true");
  };

  function draw(focus = true) {
    const s = STEPS[i];
    stepTxt.textContent = t("{n} daripada {total}", { n: i + 1, total: STEPS.length });
    prog.style.transform = `scaleX(${(i + 1) / STEPS.length})`;
    done.replaceChildren(...STEPS.slice(0, i).map((p, j) => h("button", { type: "button", class: "row", onclick: () => go(j) }, h("span", { class: "l" }, p.label), h("span", { class: "a" }, p.answer()), h("span", { class: "e" }, icon("edit"), t("Ubah")))));
    let q;
    if (s.id === "names") q = [t("Siapa yang bakal disatukan?"), t("Nama seperti yang tetamu kenal. Kami tulis \"&\" di antaranya."), [input("partner1", t("Pengantin 1"), { placeholder: "Aiman", maxlength: 60 }), input("partner2", t("Pengantin 2"), { placeholder: "Alyana", maxlength: 60 })], ["partner1", "partner2"]];
    else if (s.id === "date") {
      const el = h("input", { class: "cw-in", type: "date", min: new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10), value: v.weddingDate, "aria-label": t("Tarikh majlis") });
      el.addEventListener("input", () => { v.weddingDate = el.value; delete errors.weddingDate; paintCard(); paintNext(); });
      el.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); next(); } });
      q = [t("Bila majlisnya?"), t("Dinding dibuka pada hari ini dan kekal terbuka sehingga beberapa hari selepas tarikh itu."), [h("label", { class: "cw-field" }, h("span", {}, t("Tarikh majlis")), el)], ["weddingDate"]];
    } else if (s.id === "type") {
      const chips = h("div", { class: "cw-chips", role: "group" }, [...KINDS().map((k) => [k, k]), ["custom", t("Lain-lain")]].map(([id, label]) => h("button", { type: "button", class: v.kind === id ? "on" : "", "aria-pressed": String(v.kind === id), onclick: () => { v.kind = id; delete errors.eventName; paintCard(); draw(false); } }, label)));
      q = [t("Majlis apa?"), t("Ditulis kecil di atas nama pada kad tetamu."), [chips, v.kind === "custom" ? input("custom", t("Nama majlis"), { maxlength: 80, placeholder: t("Majlis Resepsi") }) : null], ["eventName"]];
    } else if (s.id === "venue") q = [t("Di mana majlisnya?"), t("Pilihan. Ditunjukkan pada halaman tetamu."), [input("venue", t("Tempat"), { maxlength: 120, placeholder: "Dewan Seri Endon" })], ["venue"]];
    else if (s.id === "link") {
      const field = input("slug", t("Pautan"), { maxlength: 41, placeholder: slugHint(), autocapitalize: "none", spellcheck: "false" });
      const url = h("p", { class: "cw-url" }, icon("link"), `${origin.replace(/^https?:\/\//, "")}/`, h("b", {}, v.slug.trim().toLowerCase() || slugHint()));
      field.querySelector("input").addEventListener("input", () => { url.lastChild.textContent = v.slug.trim().toLowerCase() || slugHint(); });
      q = [t("Pilih pautan untuk kod QR."), t("Tidak boleh ditukar selepas dicetak. Kosongkan untuk dijana daripada nama anda."), [field, url], ["slug"]];
    } else {
      q = [t("Semak dan sahkan."), t("Hashtag dicadangkan daripada nama. Semua boleh diubah kemudian di \"Ubah butiran\"."), [h("p", { class: "cw-tag" }, icon("heart"), `${t("Hashtag")}: ${tag()}`)], []];
    }
    const [question, help, fields, keys] = q;
    const msg = h("p", { class: "err", role: "alert" }, err(keys));
    body.replaceChildren(h("h2", { class: "cw-h" }, question), h("p", { class: "cw-help" }, help), ...fields.filter(Boolean), msg);
    body.classList.remove("in"); void body.offsetWidth; body.classList.add("in");
    next$.replaceChildren(s.id === "confirm" ? icon("seal") : icon("arrow"), s.id === "confirm" ? t("Cipta majlis") : t("Seterusnya"));
    skip$.hidden = !s.skip;
    fail.textContent = "";
    paintCard(); paintNext();
    if (focus) requestAnimationFrame(() => body.querySelector("input")?.focus({ preventScroll: true }));
  }

  function go(n) { i = Math.max(0, Math.min(STEPS.length - 1, n)); draw(); window.scrollTo({ top: 0, behavior: "smooth" }); }

  async function next() {
    const s = STEPS[i];
    if (busy) return;
    if (s.id !== "confirm") {
      if (s.id === "type" && !eventName()) { errors.eventName = t("Isi nama majlis, cth. Majlis Resepsi."); draw(false); return; }
      if (!run(s)) { draw(false); return; }
      go(i + 1); return;
    }
    // the last step: check everything, and if one step is wrong take them back to it
    const res = validate(values());
    if (!res.ok) {
      Object.assign(errors, res.errors);
      const bad = STEPS.findIndex((p) => p.keys.some((k) => res.errors[k]));
      go(bad >= 0 ? bad : 0); return;
    }
    busy = true; next$.classList.add("dim"); next$.lastChild.textContent = t("Menyimpan…");
    const message = await onSubmit(values());
    busy = false;
    if (message) { fail.textContent = message; next$.lastChild.textContent = t("Cipta majlis"); paintNext(); }
  }

  draw(true);
  return root;
}
