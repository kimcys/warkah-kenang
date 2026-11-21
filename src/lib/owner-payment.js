import { h, icon } from "./dom.js";
import { t } from "./i18n.js";
import { money } from "./billing-view.js";

/** Entitlements, offers and orders belong to one wedding, not the whole account.
 * A free plan is valid access, never a debt or proof of a failed payment. */
export function ownerPaymentState(wedding, billing) {
  const href = `/app/upgrade/${encodeURIComponent(wedding.id)}`;
  const entitlement = billing?.entitlement || wedding.entitlement;
  const pkg = entitlement?.package;
  if (["foto", "penuh"].includes(pkg)) return { state: "active", href, title: t(pkg === "foto" ? "Premium aktif" : "Pakej berbayar aktif"), detail: t("Pakej berbayar anda sudah aktif untuk majlis ini."), action: t("Lihat pakej") };
  if (pkg !== "preview") return { state: "unknown", href, title: t("Semak pakej majlis"), detail: t("Buka halaman pakej untuk menyemak akses dan bayaran."), action: t("Semak pakej") };
  const pending = billing?.pendingPayment;
  if (pending?.id && (!pending.weddingId || pending.weddingId === wedding.id) && pending.status === "pending") {
    return { state: "pending", href: `/app/billing/success?order=${encodeURIComponent(pending.id)}`, title: t("Bayaran belum disahkan"), detail: t("Premium belum aktif. Semak status sebelum membuat bayaran lagi."), action: t("Semak status bayaran") };
  }
  const offer = billing?.offers?.find(o => o.package === "foto" && Number.isSafeInteger(o.amountSen) && o.amountSen > 0);
  const latest = billing?.orders?.[0];
  const failed = latest && (!latest.weddingId || latest.weddingId === wedding.id) && ["failed", "expired"].includes(latest.status);
  return {
    state: failed ? "failed" : "free", href,
    title: t(failed ? "Bayaran tidak berjaya · Premium belum aktif" : "Pakej Percuma · Premium belum aktif"),
    detail: t(failed ? "Majlis ini masih menggunakan pakej Percuma. Anda boleh cuba semula." : "Anda boleh terus guna Percuma. Aktifkan Premium untuk lebih ruang dan masa."),
    action: offer ? t("Aktifkan Premium · {amount}", { amount: money(offer.amountSen) }) : t("Lihat Warkah Premium")
  };
}

export function ownerPaymentNotice(wedding, billing, go) {
  const state = ownerPaymentState(wedding, billing);
  return h("section", { class: `wk-payment-notice wk-payment-${state.state}`, "data-payment-state": state.state, "aria-label": t("Status pakej dan bayaran") },
    h("span", { class: "wk-payment-mark", "aria-hidden": "true" }, icon(state.state === "active" ? "check" : state.state === "pending" ? "clock" : "lock")),
    h("div", { class: "wk-payment-copy" }, h("strong", {}, state.title), h("p", {}, state.detail)),
    h("a", { class: state.state === "active" ? "wk-btn" : "wk-btn-primary", href: state.href, onclick: event => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault(); go(state.href);
    } }, state.action));
}
