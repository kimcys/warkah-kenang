import { packageName } from "./packages.js";
import { t } from "./i18n.js";

// Wording and decisions for the upgrade and payment screens (src/screens/billing.js). Pure functions, tested without a browser.
// Prices and what a package includes come from the API (GET /api/billing/weddings/:id), never from this file.

/** RM79, RM149, RM70.50 from an amount in sen. */
export function money(sen) {
  const rm = sen / 100;
  return `RM${Number.isInteger(rm) ? rm : rm.toFixed(2)}`;
}

/** What one offer costs the couple, and whether that is less than the package's full price (an upgrade pays the difference). */
export function offerPrice(offer) {
  const isDifference = offer.listPriceSen != null && offer.amountSen < offer.listPriceSen;
  return { pay: money(offer.amountSen), full: offer.listPriceSen != null ? money(offer.listPriceSen) : "", isDifference };
}

const EXTRAS = [["boomerang", "Boomerang"], ["strip3", "Jalur 1 hingga 6 gambar"], ["zip", "Muat turun semua dalam satu ZIP"], ["reel", "Video sorotan majlis"]];

/** What the package includes, in words. */
export function offerLines(offer) {
  const lines = [];
  lines.push(offer.eventSlots > 1 ? t("{n} majlis, setiap satu aktif {days} hari", { n: offer.eventSlots, days: offer.accessDays }) : t("Dinding aktif {days} hari selepas majlis", { days: offer.accessDays }));
  lines.push(offer.photoCap == null ? t("Gambar tanpa had") : t("Sehingga {n} gambar", { n: offer.photoCap }));
  if (offer.videoMaxSeconds > 0) lines.push(t("Video sehingga {n} saat", { n: offer.videoMaxSeconds }));
  if (offer.voiceMaxSeconds > 0) lines.push(t("Nota suara sehingga {n} saat", { n: offer.voiceMaxSeconds }));
  for (const [flag, label] of EXTRAS) if (offer.flags?.[flag]) lines.push(t(label));
  return lines;
}

const CHECKOUT_MESSAGES = {
  payment_not_configured: t("Pembayaran belum dibuka lagi. Sila cuba lagi nanti atau hubungi Warkah."),
  payment_failed: t("Halaman pembayaran tidak dapat dibuka sekarang. Cuba lagi sebentar."),
  retry_later: t("Pembayaran anda sedang disediakan. Cuba lagi sebentar."),
  rate_limited: t("Terlalu banyak percubaan. Cuba lagi sebentar."),
  not_an_upgrade: t("Majlis ini sudah mempunyai pakej itu atau yang lebih tinggi."),
  not_for_sale: t("Pakej ini tidak ditawarkan untuk pembelian baharu."),
  invalid_package: t("Pakej itu tidak sah."),
  unauthorized: t("Sesi anda telah tamat. Sila log masuk semula.")
};

export const checkoutError = (err) => CHECKOUT_MESSAGES[err?.code] || t("Tidak dapat meneruskan ke pembayaran. Semak sambungan dan cuba lagi.");

/** The unfinished-payment banner: what is waiting and where to continue. null when nothing is waiting or there is no link. */
export function pendingBanner(pending) {
  if (!pending?.checkoutUrl) return null;
  return { text: t("Pembayaran belum selesai: {pkg} ({amount}).", { pkg: packageName(pending.package), amount: money(pending.amountSen) }), url: pending.checkoutUrl };
}

/**
 * What to tell a couple who has just come back from the payment page. The order's status is the truth, whichever page the provider
 * sent them to: the "success" and "failed" addresses only say what the browser was told. A paid order whose webhook has not
 * arrived yet is still "pending", which is why the success page waits and asks again before it says anything final.
 *
 *   paid      the package is theirs
 *   waiting   came back from a successful payment, not confirmed yet: ask again
 *   unfinished came back without paying, and the payment link still works
 *   failed    the payment did not go through (or the link expired)
 *   refunded  the payment was returned
 */
export function orderOutcome(order, kind) {
  if (!order) return { state: "missing" };
  if (order.status === "paid") return { state: "paid" };
  if (order.status === "refunded") return { state: "refunded" };
  if (order.status === "failed" || order.status === "expired") return { state: "failed" };
  return kind === "success" ? { state: "waiting" } : { state: "unfinished", url: order.checkoutUrl || "" };
}

/** How long the success page keeps asking before it stops and says so: about 30 seconds. */
export const POLL = { intervalMs: 2000, attempts: 15 };

/** The app sends the browser to the payment link the server returned, so it only ever follows plain web addresses. */
export function isHttpUrl(url) {
  try { return ["https:", "http:"].includes(new URL(String(url)).protocol); } catch { return false; }
}

/** The note under the offers. It only talks about paying "the difference" when some offer really is one. */
export function upgradeNote(offers) {
  const base = t("Anda akan dibawa ke halaman pembayaran yang selamat. Pakej dinaik taraf secara automatik selepas pembayaran disahkan.");
  return offers.some((o) => offerPrice(o).isDifference) ? `${base} ${t("Anda hanya membayar beza harga daripada pakej semasa.")}` : base;
}

/* ---------- manual payment: couples contact us on WhatsApp, an admin activates the package ---------- */

/** A WhatsApp chat link with the message already typed. `number` is digits with country code, e.g. 60172655375. */
export const whatsappUrl = (number, message) => `https://wa.me/${number}?text=${encodeURIComponent(message)}`;

/** 601165335375 as +60 11-6533 5375: the Malaysian grouping, with the country code so it works from abroad too. Anything unfamiliar
 *  is shown with a plus sign. */
export function formatPhone(number) {
  if (!/^\d{8,15}$/.test(number || "")) return "";
  if (!number.startsWith("60")) return `+${number}`;
  const local = number.slice(2);   // 1165335375, without the trunk 0
  if (local.length === 9) return `+60 ${local.slice(0, 2)}-${local.slice(2, 5)} ${local.slice(5)}`;
  if (local.length === 10) return `+60 ${local.slice(0, 2)}-${local.slice(2, 6)} ${local.slice(6)}`;
  return `+${number}`;
}

/** What the couple's WhatsApp message says: enough for us to find the wedding and know what they want. */
export function upgradeRequestMessage({ names, offer, weddingId, eventSlug, origin }) {
  const price = offerPrice(offer);
  return [
    `Salam, saya mahu naik taraf pakej ke ${offer.label} (${price.pay}${price.isDifference ? ", beza harga" : ""}) untuk majlis ${names}.`,
    eventSlug ? `Pautan majlis: ${origin}/${eventSlug}` : "",
    `ID: ${weddingId}`
  ].filter(Boolean).join("\n");
}

/** "79", "79.50" or "RM 79" as sen. null for empty (use the default), NaN for something that is not an amount. */
export function parseRinggit(input) {
  const t = String(input ?? "").trim();
  if (!t) return null;
  const m = /^(?:RM\s*)?(\d{1,6})(?:\.(\d{1,2}))?$/i.exec(t);
  return m ? Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0") || 0) : NaN;
}

const GRANT_MESSAGES = {
  not_an_upgrade: "Majlis ini sudah mempunyai pakej itu atau yang lebih tinggi.",
  not_for_sale: "Pakej ini tidak ditawarkan untuk pembelian baharu.",
  invalid_package: "Pakej itu tidak sah.",
  invalid_input: "Semak jumlah dan catatan.",
  forbidden: "Hanya admin boleh melakukan ini.",
  unauthorized: "Sesi telah tamat. Sila log masuk semula.",
  not_found: "Majlis perkahwinan itu tidak dijumpai."
};
export const grantError = (err) => t(GRANT_MESSAGES[err?.code] || "Tidak dapat mengaktifkan pakej. Semak sambungan dan cuba lagi.");

/** Adapt real entitlement/offer fields for display. Missing fields use shared definitions;
 * explicit null caps mean no package cap. Never derive personalized prices here. */
export function billingPlan(terms = {}, fallback = {}) {
  const result = { ...fallback, ...(terms.flags || {}) };
  for (const [key, apiKey] of [["events", "eventSlots"], ["memoryCap", "memoryCap"], ["photoCap", "photoCap"], ["voiceS", "voiceMaxSeconds"], ["videoS", "videoMaxSeconds"], ["days", "accessDays"], ["frames", "framesCap"]]) {
    if (Object.hasOwn(terms, apiKey)) result[key] = terms[apiKey];
  }
  if(Object.hasOwn(terms,"compareAtPriceSen"))result.compareAtRM=terms.compareAtPriceSen==null?null:terms.compareAtPriceSen/100;
  return result;
}
