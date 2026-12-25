import { pushDialog, renewPush } from "./pwa.js";
import { securityDialog } from "./security-dialog.js";
import { ownerPaymentNotice } from "./owner-payment.js";
import { kindInfo } from "../../shared/event-kinds.ts";
import { displayNames } from "./names.js";
import { h, icon } from "./dom.js";
import { t, langSwitch } from "./i18n.js";
import { brandLock } from "./brand.js";
import { toTop } from "./motion.js";
import { uiMenu } from "./ui.js";
import { packageName } from "./packages.js";
import { phaseOf } from "./shelf.js";
import { todayMyt } from "./account-form.js";
import { DASHBOARD_SECTIONS, accountEventPath, dashboardPath, eventEditorPath, eventLinksPath, eventToolPath, guestPreviewPath, screenPreviewPath, ownedEvent } from "./dashboard-navigation.js";
import { ownerDestination, rememberOwnerEvent } from "./owner-navigation.js";
import { setupLinks } from "./setup-progress.js";

export function ownerLink(label, href, go, { preview = false, className = "wk-owner-link" } = {}) {
  return h("a", { class: className, href, target: preview ? "_blank" : null, rel: preview ? "noopener" : null,
    "aria-label": preview ? t("{label} — dibuka dalam tab baharu", { label }) : null,
    onclick: preview ? null : (event) => { if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return; event.preventDefault(); if (new URL(href, location.href).pathname === location.pathname) toTop(); else go(href); } }, label, preview ? h("span", { "aria-hidden": "true" }, " ↗") : null);
}

/** A shared management spine. Legacy contents stay outside .wk-ui until their own migration. */
export function ownerShell({ api, content, weddings = [], slug, section, user, go, onSignOut, onLanguageChange = () => location.reload(), editTab = "details", returnTab = "ringkasan", created = false, demoEvent, getBilling } = {}) {
  const found = demoEvent ? { w: { partner1: demoEvent.couple.first, partner2: demoEvent.couple.second, entitlement: { package: demoEvent.package } }, e: demoEvent } : ownedEvent(weddings, slug);
  const menu = user ? uiMenu({ label: user.email, items: [
    { label: t("Majlis saya"), onSelect: () => go(slug ? accountEventPath(slug) : "/app") },
    ...(user.role === "admin" ? [{ label: t("Admin Warkah"), onSelect: () => go("/app/admin") }] : []),
    ...(api?.push ? [{ label: t("Notifikasi"), onSelect: () => pushDialog(api, user) }] : []),
    ...(api?.security ? [{ label: t("Keselamatan"), onSelect: () => securityDialog(api) }] : []),
    { label: t("Log keluar"), onSelect: onSignOut },
  ] }) : null;
  if (user) renewPush(api, user);
  if (menu) {
    menu.trigger.setAttribute("aria-label", `${t("Akaun")}: ${user.email}`);
    menu.trigger.firstElementChild.className = "wk-owner-user-email";
    menu.trigger.append(h("span", { class: "wk-owner-user-label", "aria-hidden": "true" }, t("Akaun")));
    menu.el.querySelector('[role="menu"]').prepend(h("p", { class: "wk-owner-menu-email", role: "presentation" }, user.email));
  }
  const header = h("header", { class: `wk-ui wk-owner-header${demoEvent ? " v3-hdr" : ""}` }, ownerLink(brandLock(), "/app", go, { className: "wk-owner-brand" }),
    h("div", { class: "wk-owner-account" }, ownerLink(t("Majlis saya"), slug ? accountEventPath(slug) : "/app", go), langSwitch(onLanguageChange), menu?.el));
  const body = h("div", { class: "wk-owner-content" }, content);
  const root = h("div", { class: `wk-owner-shell${section === "upgrade" ? " wk-owner-checkout" : ""}` }, header);
  // Closing (not removing) the account menu: the old page can stay on screen until the next one is ready, and it must still look whole.
  let disposed = false, paymentRun = 0, sectionsEdge = null;
  const cleanup = () => { disposed = true; paymentRun++; menu?.close(false); if (sectionsEdge) removeEventListener("resize", sectionsEdge); };
  if (!found) { root.append(body); return { el: root, body, cleanup }; }
  const { w, e } = found;
  const paymentHost = h("div", { class: "wk-ui wk-owner-payment", "aria-live": "polite" });
  const updatePayment = (wedding) => {
    if (demoEvent || section === "upgrade") return;
    const run = ++paymentRun;
    paymentHost.replaceChildren(ownerPaymentNotice(wedding, null, go));
    if (getBilling) Promise.resolve().then(() => getBilling(wedding.id)).then(billing => {
      if (!disposed && run === paymentRun) {
        paymentHost.replaceChildren(ownerPaymentNotice(wedding, billing, go));
        const badge = root.querySelector(".wk-owner-names .wk-chip");
        if (badge && billing.entitlement?.package) badge.textContent = packageName(billing.entitlement.package);
      }
    }).catch(() => { /* Keep confirmed plan and the link to retry billing; never infer payment failure. */ });
  };
  updatePayment(w);

  const dmy = (value) => value ? value.split("-").reverse().join(".") : "";
  const status = t({ soon: "Akan datang", live: "Sedang berlangsung", done: "Selesai" }[phaseOf(e)]);
  const select = h("select", { class: "wk-input wk-owner-select", id: "owner-event", "aria-label": t("Pilih majlis") });
  for (const wedding of weddings) {
    const group = h("optgroup", { label: `${displayNames(wedding.partner1, wedding.partner2)}` });
    for (const event of wedding.events || []) group.append(h("option", { value: event.slug, selected: event.slug === slug }, `${event.name} · ${dmy(event.date || wedding.weddingDate)}`));
    select.append(group);
  }
  if (demoEvent) { select.append(h("option", { value: slug }, demoEvent.name)); select.disabled = true; }
  select.addEventListener("change", () => {
    const href = ownerDestination(weddings, select.value, section, { tab: returnTab, editTab: new URLSearchParams(location.search).get("editTab") || editTab });
    if (href) { rememberOwnerEvent(select.value); go(href); }
  });
  const nav = (label, href, active = false, preview = false, ico = null) => {
    const link = ownerLink(label, href, go, { preview, className: "wk-owner-nav-link" });
    if (demoEvent) { link.replaceChildren(...(ico ? [icon(ico)] : []), h("span", {}, label), ...(preview ? [h("span", { class: "wk-owner-ext", "aria-hidden": "true" }, "↗")] : [])); }
    if (active) link.setAttribute("aria-current", "page");
    return link;
  };
  const editHref = `${eventEditorPath(weddings, slug, returnTab)}&editTab=details`;
  const arrow = () => { const span = h("span", { class: "wk-owner-arrow", "aria-hidden": "true" }); span.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>'; return span; };
  const gap = (a, b) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
  const demoStatus = () => {
    const date = e.date || w.weddingDate, today = todayMyt();
    const when = !date ? "" : date > today ? t("{n} hari lagi", { n: gap(today, date) }) : date < today ? t("{n} hari lalu", { n: gap(date, today) }) : "";
    return [dmy(date), !date || date === today ? status : date > today ? t("Akan datang") : t("Majlis selesai"), when].filter(Boolean).join(" · ");
  };
  if (demoEvent) {
    root.append(h("section", { class: "wk-ui wk-owner-context wk-owner-demo", "aria-label": t("Majlis terpilih") },
      h("div", { class: "wk-owner-identity" },
        h("nav", { class: "v3-crumb wk-owner-crumb", "aria-label": t("Laluan") }, ownerLink(t("Majlis saya"), "/app", go, { className: "" }), h("span", { "aria-hidden": "true" }, "/"), h("span", { "aria-current": "page" }, `${displayNames(w.partner1, w.partner2)}`)),
        h("div", { class: "wk-owner-names" }, h("h1", { class: "v3-t-h1" }, `${displayNames(w.partner1, w.partner2)}`), h("span", { class: "v3-tag v3-gold" }, packageName(w.entitlement?.package))),
        h("p", { class: "v3-t-body wk-owner-meta" }, demoStatus())),
      h("div", { class: "wk-owner-actions" },
        h("a", { class: "v3-btn v3-btn-secondary", href: guestPreviewPath(slug), target: "_blank", rel: "noopener", "aria-label": t("{label} — dibuka dalam tab baharu", { label: t("Pratonton tetamu") }) }, t("Pratonton tetamu"), arrow()),
        ownerLink(t("Cipta majlis percuma"), "/app?intent=create", go, { className: "v3-btn v3-btn-primary" }))));
  } else
  root.append(h("section", { class: "wk-ui wk-owner-context", "aria-label": t("Majlis terpilih") },
    h("div", { class: "wk-owner-identity" }, h("p", { class: "wk-owner-crumb" }, t("Majlis saya"), " / ", displayNames(w.partner1, w.partner2)),
      h("div", { class: "wk-owner-names" }, h("h2", {}, `${displayNames(w.partner1, w.partner2)}`), h("span", { class: "wk-chip wk-chip-muted" }, packageName(w.entitlement?.package))),
      demoEvent ? null : h("div", { class: "wk-owner-event-row" }, h("label", { for: select.id }, t("Majlis")), select),
      h("p", { class: "wk-owner-meta" }, [dmy(e.date || w.weddingDate), e.settings?.location || w.venue, status].filter(Boolean).join(" · "))),
    h("div", { class: "wk-owner-actions" }, demoEvent ? ownerLink(t("Cipta majlis percuma"), "/app?intent=create", go, { className: "wk-btn" }) : null, ownerLink(t("Pratonton tetamu"), guestPreviewPath(slug), go, { preview: true, className: "wk-btn" }))));
  // The quiz is for weddings only, so another kind of event has no Kuiz section.
  const SECTIONS = DASHBOARD_SECTIONS.filter(([id]) => id !== "kuiz" || kindInfo(w.kind).quiz);
  const sections = h("nav", { class: `wk-owner-sections${demoEvent ? " v3-rail" : ""}`, "aria-label": demoEvent ? "Dashboard" : t("Bahagian") }, ...SECTIONS.map(([id, label, ico]) => nav(t(label), dashboardPath(slug, id), section === id, false, ico)));
  // On a phone the sections scroll sideways: a soft fade at the edge says there are more, and the open one is scrolled into view.
  sectionsEdge = () => { sections.dataset.more = String(sections.scrollLeft + sections.clientWidth < sections.scrollWidth - 4); };
  sections.addEventListener("scroll", sectionsEdge, { passive: true });
  addEventListener("resize", sectionsEdge);
  requestAnimationFrame(() => {
    const current = sections.querySelector('[aria-current="page"]');
    if (current && sections.scrollWidth > sections.clientWidth) sections.scrollLeft = Math.max(0, current.offsetLeft - sections.offsetLeft - 16);
    sectionsEdge();
  });
  const toolItems = [...(demoEvent ? [] : [nav(t("Ubah butiran"), editHref, section === "editor"), nav(t("Pautan & QR"), eventLinksPath(slug), section === "links")]),
    ...[["standee", "Reka kod QR", "grid"], ["keepsake", "Album kenangan", "book"], ["report", "Laporan kenangan", "chart"]].map(([id, label, ico]) => nav(t(label), eventToolPath(slug, id, returnTab), section === id, false, ico)),
    nav(t("Skrin majlis"), screenPreviewPath(slug, returnTab), false, true, "tv"),
    ...(demoEvent ? [] : [nav(t("Pakej anda"), `/app/upgrade/${encodeURIComponent(w.id)}?event=${encodeURIComponent(slug)}`)])];
  const tools = demoEvent
    ? h("div", { class: "wk-owner-tools wk-owner-tools-v3" }, h("hr", { class: "v3-divider" }), h("span", { class: "v3-eyebrow", id: "owner-tools-label" }, t("Alatan majlis")), h("nav", { class: "v3-rail", "aria-labelledby": "owner-tools-label" }, ...toolItems))
    : h("details", { class: "wk-owner-tools", open: matchMedia("(min-width: 1024px)").matches || ["editor", "links", "standee", "keepsake", "report"].includes(section) }, h("summary", {}, t("Alatan majlis")), ...toolItems);
  const rail = h("aside", { class: "wk-ui wk-owner-rail" }, sections, tools);
  if (created) body.prepend(h("div", { class: "wk-ui wk-owner-created", role: "status" }, h("p", {}, t("Majlis dicipta. Seterusnya, semak dalam Persediaan.")), ownerLink(t("Mulakan persediaan"), setupLinks(slug).checklist, go, { className: "wk-btn-primary" })));
  if (!demoEvent && section !== "upgrade") root.append(paymentHost);
  if (section === "upgrade") {
    // Keep event navigation available without placing the full dashboard above payment.
    const tools = h("details", { class: "wk-checkout-tools" }, h("summary", {}, t("Menu majlis")), root.querySelector(".wk-owner-context"), rail);
    root.append(tools, body);
  } else root.append(h("div", { class: "wk-owner-layout" }, rail, body));
  const refresh = (nextWeddings) => {
    const next = ownedEvent(nextWeddings, slug); if (!next) return;
    updatePayment(next.w);
    const badge = root.querySelector(".wk-owner-names .wk-chip");
    if (badge) badge.textContent = packageName(next.w.entitlement?.package);
    root.querySelector(".wk-owner-names :is(h1, h2)").textContent = `${displayNames(next.w.partner1, next.w.partner2)}`;
    root.querySelector(".wk-owner-crumb").textContent = `${t("Majlis saya")} / ${displayNames(next.w.partner1, next.w.partner2)}`;
    root.querySelector(".wk-owner-meta").textContent = [dmy(next.e.date || next.w.weddingDate), next.e.settings?.location || next.w.venue, t({ soon: "Akan datang", live: "Sedang berlangsung", done: "Selesai" }[phaseOf(next.e)])].filter(Boolean).join(" · ");
    for (const option of select.options) { const event = next.w.events.find((event) => event.slug === option.value); if (event) option.textContent = `${event.name} · ${dmy(event.date || next.w.weddingDate)}`; }
  };
  const updateDashboard = ({ tab, pending, ready } = {}) => {
    sections.querySelectorAll("a").forEach((link, i) => {
      const [id, label] = SECTIONS[i];
      link.toggleAttribute("aria-current", false);
      if (id === tab) link.setAttribute("aria-current", "page");
      link.replaceChildren(...(demoEvent ? [icon(SECTIONS[i][2])] : []), h("span", {}, t(label)));
      const count = id === "semakan" ? pending : null;
      if (count !== null && count !== undefined) link.append(h("span", { class: demoEvent ? "wk-owner-count v3-cnt" : "wk-owner-count" }, String(count)));
    });
  };
  return { el: root, body, cleanup, refresh, updateDashboard };
}
