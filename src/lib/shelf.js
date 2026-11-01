import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { todayMyt } from "./account-form.js";

// "Majlis saya" as a shelf of invitations (v2): one card per event, the chosen one lifted and straight, the others a little smaller and tilted.
// Under the shelf, what the chosen event needs next: one main button and two quiet ones. Design: docs/ui-audit/v2/Warkah v2 Majlis Saya Prototype.

const dmy = (iso) => (iso ? iso.split("-").reverse().join(".") : "");
const dmyMs = (ms) => dmy(new Date(ms + 8 * 3_600_000).toISOString().slice(0, 10));
const daysBetween = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);

/** Where an event stands: before its date ("soon"), running ("live"), or past its wall's window ("done"). */
export function phaseOf(e, now = Date.now()) {
  if (e.expiresAt && now > e.expiresAt) return "done";
  const today = todayMyt(now);
  if (e.date && e.date > today) return "soon";
  return "live";
}
const STATUS = () => ({ live: [t("Sedang berlangsung"), "#2F7A4E"], soon: [t("Akan datang"), "#B98A3E"], done: [t("Selesai"), "#5C4A3E"] });

/**
 * `entries` is [{ w, e }]: a wedding and one of its events. `acts` has what the buttons do: { go(path), ready(w, e), downloads(e), addEvent(w) or null,
 * upgrade(w) or null }. Returns the element.
 */
export function shelf({ entries, acts, start = 0 }) {
  let sel = Math.min(start, Math.max(0, entries.length - 1));
  const root = h("div", { class: "sh" });
  const draw = () => {
    const tilt = [-2, 1.5, -1, 2];
    const cards = entries.map(({ w, e }, i) => {
      const ph = phaseOf(e); const [label, dot] = STATUS()[ph];
      const on = i === sel;
      return h("button", { type: "button", class: `sh-card${on ? " on" : ""}${ph === "done" ? " done" : ""}`, "aria-pressed": String(on), style: `--r:${tilt[i % 4]}deg`, onclick: () => { sel = i; draw(); } },
        h("span", { class: "sh-cv" }, e.coverUrl ? h("img", { src: e.coverUrl, alt: "" }) : h("i", { class: "sh-none" }), ph === "live" ? h("img", { class: "sh-seal", src: "/brand/seal.webp", alt: "", width: 44, height: 44 }) : null),
        h("span", { class: "sh-tx" }, h("small", {}, e.name), h("b", {}, `${w.partner1} & ${w.partner2}`)),
        h("span", { class: "sh-meta" }, h("span", {}, dmy(e.date) || "—"), h("span", { class: "sh-st" }, h("i", { style: `background:${dot}` }), label)));
    });
    const { w, e } = entries[sel] || {};
    root.replaceChildren(...[h("div", { class: "sh-list" }, ...cards), e ? detail(w, e) : null].filter(Boolean));
  };
  function detail(w, e) {
    const ph = phaseOf(e);
    const days = e.expiresAt ? Math.max(0, Math.ceil((e.expiresAt - Date.now()) / 86_400_000)) : null;
    const line = ph === "soon" ? t("Dibuka dalam {n} hari.", { n: Math.max(0, daysBetween(todayMyt(), e.date)) })
      : ph === "done" ? t("Dinding ditutup pada {date}.", { date: e.expiresAt ? dmyMs(e.expiresAt) : "" })
      : days == null ? t("Dinding aktif.") : t("Dinding aktif · {n} hari lagi.", { n: days });
    const [cta, ctaGo] = ph === "soon" ? [t("Sediakan majlis"), () => acts.go(`/app/edit/${w.id}`)] : ph === "done" ? [t("Muat turun"), () => acts.downloads(e)] : [t("Buka papan pemuka"), () => acts.go(`/${e.slug}/admin`)];
    const more = ph === "soon" ? [[t("Pautan & QR"), () => acts.ready(w, e)], [t("Halaman tetamu"), () => acts.go(`/${e.slug}`)]]
      : ph === "done" ? [[t("Lihat dinding"), () => acts.go(`/${e.slug}/wall`)]] : [[t("Pautan & QR"), () => acts.ready(w, e)], [t("Paparan TV"), () => acts.go(`/${e.slug}/slideshow`)]];
    return h("div", { class: "sh-detail" },
      h("div", { class: "sh-who" }, h("b", {}, `${w.partner1} & ${w.partner2}`), h("span", {}, `${e.name} · ${dmy(e.date)}`), h("p", {}, line)),
      h("div", { class: "sh-acts" }, h("button", { type: "button", class: "hv-btn", onclick: ctaGo }, ph === "done" ? icon("download") : icon("arrow"), cta),
        ...more.map(([label, fn]) => h("button", { type: "button", class: "sh-more", onclick: fn }, label))),
      h("div", { class: "wedlinks" }, h("button", { type: "button", onclick: () => acts.go(`/app/edit/${w.id}`) }, icon("edit"), t("Ubah butiran")),
        acts.addEvent && acts.canAdd(w) ? h("button", { type: "button", onclick: () => acts.addEvent(w) }, icon("plus"), t("Tambah majlis")) : null,
        acts.upgrade && acts.upgrade(w) ? h("button", { type: "button", onclick: () => acts.go(`/app/upgrade/${w.id}`) }, icon("heart"), t("Naik taraf pakej")) : null));
  }
  draw();
  return root;
}
