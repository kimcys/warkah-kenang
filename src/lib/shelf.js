import { displayNames } from "./names.js";
import { dashboardPath, eventEditorPath, guestPreviewPath, screenPreviewPath, wallPreviewPath } from "./dashboard-navigation.js";
import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { todayMyt } from "./account-form.js";

// "Majlis saya" as a shelf of invitations (v2): one card per event, the chosen one lifted and straight, the others a little smaller and tilted.
// Under the shelf: prominent dashboard and edit actions, owner tools and separate guest previews. Design: docs/ui-audit/v2/Warkah v2 Majlis Saya Prototype.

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
      return h("button", { type: "button", class: `sh-card${on ? " on" : ""}${ph === "done" ? " done" : ""}`, "aria-pressed": String(on), "data-event-slug": e.slug, style: `--r:${tilt[i % 4]}deg;--i:${i}`, onclick: () => { sel = i; acts.select?.(e); draw(); root.querySelector(`[data-event-slug="${e.slug}"]`)?.focus({ preventScroll: true }); } },
        h("span", { class: "sh-cv" }, e.coverUrl ? h("img", { src: e.coverUrl, alt: "" }) : h("i", { class: "sh-none" }), ph === "live" ? h("img", { class: "sh-seal", src: "/brand/seal.webp", alt: "", width: 44, height: 44 }) : null),
        h("span", { class: "sh-tx" }, h("small", {}, e.name), h("b", {}, `${displayNames(w.partner1, w.partner2)}`)),
        h("span", { class: "sh-meta" }, h("span", {}, dmy(e.date) || "—"), h("span", { class: "sh-st" }, h("i", { style: `background:${dot}` }), label)));
    });
    const { w, e } = entries[sel] || {};
    root.replaceChildren(...[h("div", { class: "sh-list" }, ...cards), e ? detail(w, e) : null].filter(Boolean));
  };
  // What the chosen event needs: a ring that counts the days, prominent dashboard and edit buttons, and a grid of the other things to do.
  function detail(w, e) {
    const ph = phaseOf(e);
    const days = e.expiresAt ? Math.max(0, Math.ceil((e.expiresAt - Date.now()) / 86_400_000)) : null;
    const toGo = ph === "soon" ? Math.max(0, daysBetween(todayMyt(), e.date)) : null;
    // after the wall closes the couple still has until removesAt (60 days after the event) to download; after that it is gone
    const removed = e.removed === true;
    const line = removed ? t("Kenangan majlis ini telah dipadam secara automatik pada {date}.", { date: e.removesAt ? dmyMs(e.removesAt) : "" })
      : ph === "soon" ? t("Dibuka dalam {n} hari.", { n: toGo })
      : ph === "done" ? [t("Dinding ditutup pada {date}.", { date: e.expiresAt ? dmyMs(e.expiresAt) : "" }), e.removesAt ? t("Semua kenangan dipadam secara automatik pada {date}. Muat turun sebelum tarikh itu.", { date: dmyMs(e.removesAt) }) : ""].filter(Boolean).join(" ")
      : days == null ? t("Dinding aktif.") : t("Dinding aktif · {n} hari lagi.", { n: days });
    const R = 34; const C = 2 * Math.PI * R;
    const frac = ph === "done" ? 1 : ph === "soon" ? Math.max(0.06, 1 - Math.min(toGo, 60) / 60) : days == null ? 1 : Math.min(1, Math.max(0.06, days / 14));
    const ring = h("div", { class: `sh-ring ${ph}`, "aria-hidden": "true" });
    // an SVG drawn from a string, so the browser makes it an SVG and not an unknown HTML element
    ring.insertAdjacentHTML("afterbegin", `<svg viewBox="0 0 80 80" width="88" height="88"><circle cx="40" cy="40" r="${R}" class="t"/><circle cx="40" cy="40" r="${R}" class="p" style="stroke-dasharray:${C.toFixed(1)};--to:${(C * (1 - frac)).toFixed(1)}"/></svg>`);
    ring.append(h("div", { class: "n" }, ph === "done" ? icon("check") : h("b", {}, String(ph === "soon" ? toGo : days ?? "∞")), ph === "done" ? null : h("small", {}, t("hari lagi"))));
    // the couple can always open their own dashboard, whatever the phase (before the date, running, or after the wall's window)
    const [cta, ctaGo, ctaIco] = [t("Buka dashboard majlis"), () => acts.go(dashboardPath(e.slug)), "arrow"];
    const tiles = removed ? [acts.addEvent && acts.canAdd(w) ? [t("Tambah majlis"), "plus", () => acts.addEvent(w)] : null].filter(Boolean) : [
      [t("Pautan & QR"), "qr", () => acts.ready(w, e)],
      [t("Pratonton tetamu"), "eye", guestPreviewPath(e.slug)],
      [t("Pratonton skrin majlis"), "tv", screenPreviewPath(e.slug, "ringkasan", "app")],
      ph === "done" ? [t("Lihat dinding"), "photo", wallPreviewPath(e.slug)] : null,
      acts.addEvent && acts.canAdd(w) ? [t("Tambah majlis"), "plus", () => acts.addEvent(w)] : null,
      acts.upgrade && acts.upgrade(w) ? [t("Naik taraf pakej"), "heart", () => acts.go(`/app/upgrade/${w.id}`)] : null
    ].filter(Boolean);
    return h("div", { class: "sh-detail" },
      h("div", { class: "sh-top" }, ring, h("div", { class: "sh-who" }, h("b", {}, `${displayNames(w.partner1, w.partner2)}`), h("span", {}, `${e.name} · ${dmy(e.date)}`), h("p", {}, line))),
      removed ? null : h("div", { class: "sh-primary-actions" },
        h("button", { type: "button", class: "sh-open", onclick: ctaGo }, icon(ctaIco), cta),
        h("button", { type: "button", class: "sh-open sh-edit", onclick: () => acts.go(eventEditorPath([w], e.slug, "ringkasan", "app")) }, icon("edit"), t("Ubah butiran"))),
      h("div", { class: "sh-tiles" }, tiles.map(([label, ico, fn], i) => h(typeof fn === "string" ? "a" : "button", { ...(typeof fn === "string" ? { href: fn, target: "_blank", rel: "noopener", "aria-label": t("{label} — dibuka dalam tab baharu", { label }) } : { type: "button", onclick: fn }), class: "sh-tile", style: `--i:${i}` }, h("span", { class: "sh-ti" }, icon(ico)), h("span", {}, label)))));
  }
  draw();
  return root;
}
