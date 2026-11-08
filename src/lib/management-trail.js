import { h } from "./dom.js";
import { t } from "./i18n.js";
import { accountEventPath, dashboardPath } from "./dashboard-navigation.js";

export function managementTrail({ slug, go, current, tab = "ringkasan" }) {
  const link = (label, href) => h("a", { href, onclick: (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return; e.preventDefault(); go(href); } }, label);
  return h("nav", { class: "management-trail no-print", "aria-label": t("Lokasi halaman") },
    link(t("Majlis saya"), accountEventPath(slug)), h("span", { "aria-hidden": "true" }, "/"),
    link(t("Dashboard majlis"), dashboardPath(slug, tab)), h("span", { "aria-hidden": "true" }, "/"),
    h("span", { "aria-current": "page" }, current));
}
