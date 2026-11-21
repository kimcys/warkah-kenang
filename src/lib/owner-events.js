import { ownerPaymentNotice } from "./owner-payment.js";
import { displayNames } from "./names.js";
import { h } from "./dom.js";
import { t } from "./i18n.js";
import { packageName } from "./packages.js";
import { phaseOf } from "./shelf.js";
import { ownerLink } from "./owner-shell.js";
import { dashboardPath, eventEditorPath, guestPreviewPath } from "./dashboard-navigation.js";

export function ownerEvents({ entries, acts, start = 0, billing = new Map() }) {
  const root = h("div", { class: "wk-events-list" });
  const weddings = [...new Set(entries.map(({ w }) => w))];
  for (const w of weddings) {
    const group = h("section", { class: "wk-events-group" }, h("div", { class: "wk-owner-row" }, h("h2", { class: "wk-section-title" }, `${displayNames(w.partner1, w.partner2)}`), h("span", { class: "wk-chip wk-chip-muted" }, packageName(w.entitlement?.package))));
    group.append(ownerPaymentNotice(w, billing.get(w.id), acts.go));
    for (const { e } of entries.filter((entry) => entry.w === w)) {
      const status = t({ soon: "Akan datang", live: "Sedang berlangsung", done: "Selesai" }[phaseOf(e)]);
      const card = h("article", { class: `wk-event-card${entries[start]?.e.slug === e.slug ? " selected" : ""}`, "data-event-slug": e.slug },
        e.coverUrl ? h("img", { class: "wk-event-cover", src: e.coverUrl, alt: "" }) : h("div", { class: "wk-event-cover empty" }, h("img", { src: "/brand/seal.webp", alt: "", width: 48, height: 48 })),
        h("div", { class: "wk-event-description" }, h("h3", {}, e.name), h("p", { class: "wk-owner-hint" }, [e.date?.split("-").reverse().join("."), status].filter(Boolean).join(" · ")),
          h("div", { class: "wk-owner-row" }, ownerLink(t("Buka dashboard majlis"), dashboardPath(e.slug), acts.go, { className: "wk-btn-primary" }), ownerLink(t("Ubah butiran"), `${eventEditorPath([w], e.slug, "ringkasan", "app")}&editTab=details`, acts.go, { className: "wk-btn" }), ownerLink(t("Pratonton tetamu"), guestPreviewPath(e.slug), acts.go, { preview: true })),
          h("button", { type: "button", class: "wk-link", onclick: () => acts.ready(w, e) }, t("Pautan & QR"))));
      card.addEventListener("click", () => acts.select?.(e), { capture: true }); group.append(card);
    }
    group.append(h("div", { class: "wk-owner-row" }, h("button", { type: "button", class: "wk-btn", disabled: !acts.canAdd(w), onclick: () => acts.addEvent(w) }, t("Tambah majlis")),
      !acts.canAdd(w) ? h("span", { class: "wk-owner-hint" }, t("Pakej ini sudah mencapai had bilangan majlis.")) : null));
    root.append(group);
  }
  return root;
}
