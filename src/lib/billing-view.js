import { packageName } from "./packages.js";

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

const EXTRAS = [["boomerang", "Boomerang"], ["strip3", "Jalur 3 gambar"], ["zip", "Muat turun semua dalam satu ZIP"], ["reel", "Video sorotan majlis"]];

/** What the package includes, in words. */
export function offerLines(offer) {
  const lines = [];
  lines.push(offer.eventSlots > 1 ? `${offer.eventSlots} majlis, setiap satu aktif ${offer.accessDays} hari` : `Dinding aktif ${offer.accessDays} hari selepas majlis`);
  lines.push(offer.photoCap == null ? "Gambar tanpa had" : `Sehingga ${offer.photoCap} gambar`);
  if (offer.videoMaxSeconds > 0) lines.push(`Video sehingga ${offer.videoMaxSeconds} saat`);
  if (offer.voiceMaxSeconds > 0) lines.push(`Nota suara sehingga ${offer.voiceMaxSeconds} saat`);
  for (const [flag, label] of EXTRAS) if (offer.flags?.[flag]) lines.push(label);
  return lines;
}

const CHECKOUT_MESSAGES = {
  payment_not_configured: "Pembayaran belum dibuka lagi. Sila cuba lagi nanti atau hubungi Warkah.",
  payment_failed: "Halaman pembayaran tidak dapat dibuka sekarang. Cuba lagi sebentar.",
  retry_later: "Pembayaran anda sedang disediakan. Cuba lagi sebentar.",
  rate_limited: "Terlalu banyak percubaan. Cuba lagi sebentar.",
  not_an_upgrade: "Majlis ini sudah mempunyai pakej itu atau yang lebih tinggi.",
  not_for_sale: "Pakej itu belum boleh dibeli.",
  invalid_package: "Pakej itu tidak sah.",
  unauthorized: "Sesi anda telah tamat. Sila log masuk semula."
};

export const checkoutError = (err) => CHECKOUT_MESSAGES[err?.code] || "Tidak dapat meneruskan ke pembayaran. Semak sambungan dan cuba lagi.";

/** The unfinished-payment banner: what is waiting and where to continue. null when nothing is waiting or there is no link. */
export function pendingBanner(pending) {
  if (!pending?.checkoutUrl) return null;
  return { text: `Pembayaran belum selesai: ${packageName(pending.package)} (${money(pending.amountSen)}).`, url: pending.checkoutUrl };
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
  const base = "Anda akan dibawa ke halaman pembayaran yang selamat. Pakej dinaik taraf secara automatik selepas pembayaran disahkan.";
  return offers.some((o) => offerPrice(o).isDifference) ? `${base} Anda hanya membayar beza harga daripada pakej semasa.` : base;
}
