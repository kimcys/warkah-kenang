import { h } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { packageName } from "../lib/packages.js";
import { planLines, isSignedOut, rememberPending } from "../lib/account-form.js";
import { POLL, checkoutError, formatPhone, isHttpUrl, offerLines, offerPrice, orderOutcome, pendingBanner, upgradeNote, upgradeRequestMessage, whatsappUrl } from "../lib/billing-view.js";

// The upgrade screen (/app/upgrade/<weddingId>) and the page the payment provider sends the couple back to
// (/app/billing/success|failed?order=<id>). Both run inside the account page (account.js), which passes its helpers in `ctx`.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const items = (lines) => h("ul", { class: "plan" }, ...lines.map((line) => h("li", {}, line)));
/** Only follows plain web addresses; anything else is treated as a failure to open the payment page. */
const pay = (url) => { if (!isHttpUrl(url)) throw Object.assign(new Error("bad_url"), { code: "payment_failed" }); location.assign(url); };

export async function upgradeView(ctx, weddingId) {
  const { api, go, show, page, header, waiting, signIn, wide } = ctx;
  const back = () => go("/app");
  show(waiting(t("Naik taraf pakej")));
  let billing;
  try { billing = await api.getBilling(weddingId); } catch (e) {
    if (isSignedOut(e)) return signIn();
    console.error(e);
    show(page(header(t("Naik taraf pakej"), back),
      h("p", { class: "err center pad2" }, e.status === 404 ? t("Majlis itu tidak dijumpai.") : t("Tidak dapat memuatkan pilihan pakej.")),
      h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => upgradeView(ctx, weddingId) }, t("Cuba lagi")))));
    return;
  }

  // No payment provider yet: the couple contacts us on WhatsApp, pays us directly, and an admin activates the package.
  const manual = billing.payment?.online === false;
  const whatsapp = billing.payment?.whatsapp || "";
  const w = billing.wedding;
  const names = w ? `${w.partner1} & ${w.partner2}` : "";

  const buttons = [];
  const card = (offer) => {
    const price = offerPrice(offer);
    const err = h("p", { class: "err center", role: "alert" });
    if (manual) {
      const href = whatsapp ? whatsappUrl(whatsapp, upgradeRequestMessage({ names, offer, weddingId, eventSlug: w?.events?.[0]?.slug, origin: location.origin })) : "";
      return h("section", { class: "panel offer" },
        h("h2", { class: "serif" }, offer.label),
        h("p", { class: "price" }, h("strong", {}, price.pay), price.isDifference ? h("span", { class: "muted" }, t(" beza harga (harga penuh {full})", { full: price.full })) : null),
        items(offerLines(offer)),
        href ? h("a", { class: "btn primary", href, target: "_blank", rel: "noopener", onclick: () => rememberPending(localStorage, weddingId, offer.package) }, t("Naik taraf melalui WhatsApp"))
             : h("p", { class: "muted center" }, t("Hubungi Warkah untuk naik taraf.")));
    }
    const btn = h("button", { class: "btn primary" }, t("Pilih {label}", { label: offer.label }));
    buttons.push(btn);
    btn.addEventListener("click", async () => {
      err.textContent = "";
      for (const b of buttons) b.disabled = true;
      btn.textContent = t("Membuka halaman pembayaran…");
      try {
        const started = await api.startCheckout(weddingId, offer.package);
        pay(started.checkoutUrl);
      } catch (e) {
        if (isSignedOut(e)) return signIn();
        console.error(e);
        err.textContent = checkoutError(e);
        for (const b of buttons) b.disabled = false;
        btn.textContent = t("Pilih {label}", { label: offer.label });
      }
    });
    return h("section", { class: "panel offer" },
      h("h2", { class: "serif" }, offer.label),
      h("p", { class: "price" }, h("strong", {}, price.pay), price.isDifference ? h("span", { class: "muted" }, t(" beza harga (harga penuh {full})", { full: price.full })) : null),
      items(offerLines(offer)), err, btn);
  };

  const banner = pendingBanner(billing.pendingPayment);
  show(wide(page(
    header(t("Naik taraf pakej"), back),
    h("section", { class: "panel" },
      h("p", { class: "muted" }, t("Pakej anda sekarang")),
      h("h2", { class: "serif" }, packageName(billing.entitlement?.package)),
      items(planLines(billing.entitlement))),
    banner ? h("section", { class: "panel banner" },
      h("p", {}, banner.text),
      h("button", { class: "btn light", onclick: () => { try { pay(banner.url); } catch (e) { console.error(e); } } }, t("Teruskan pembayaran"))) : null,
    manual && billing.offers.length ? h("section", { class: "panel banner" },
      h("p", {}, t("Pembayaran dalam talian belum dibuka. Untuk naik taraf, hubungi kami di WhatsApp{phone}. Kami akan mengaktifkan pakej anda selepas pembayaran diterima.", { phone: formatPhone(whatsapp) ? ` (${formatPhone(whatsapp)})` : "" }))) : null,
    ...(billing.offers.length
      ? [...billing.offers.map(card),
         manual ? null : h("p", { class: "muted pad20" }, upgradeNote(billing.offers))]
      : [h("p", { class: "muted center pad2" }, t("Anda sudah menggunakan pakej tertinggi."))])), true));
}

export async function resultView(ctx, kind, orderId) {
  const { api, go, show, page, header, waiting, signIn, view } = ctx;
  const toHome = () => go("/app");
  const title = kind === "success" ? t("Pembayaran") : t("Pembayaran tidak selesai");
  const done = (heading, ...nodes) => show(page(header(title), h("section", { class: "panel" }, h("h2", { class: "serif" }, heading), ...nodes),
    h("div", { class: "page-pad" }, h("button", { class: "btn primary", onclick: toHome }, t("Kembali ke majlis saya")))));
  if (!orderId) return done(t("Pesanan tidak dijumpai"), h("p", { class: "muted" }, t("Pautan ini tidak lengkap.")));

  show(waiting(title));
  for (let attempt = 1; ; attempt++) {
    let res;
    try { res = await api.getOrder(orderId); } catch (e) {
      if (isSignedOut(e)) return signIn();
      if (e.status === 404) return done(t("Pesanan tidak dijumpai"), h("p", { class: "muted" }, t("Pesanan ini bukan milik akaun ini, atau sudah tiada.")));
      console.error(e);
      show(page(header(title), h("p", { class: "err center pad2" }, t("Tidak dapat menyemak pembayaran anda.")), h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => resultView(ctx, kind, orderId) }, t("Cuba lagi")))));
      return;
    }
    const outcome = orderOutcome(res.order, kind);
    const retry = () => go(`/app/upgrade/${res.order.weddingId}`);

    if (outcome.state === "paid") {
      return done(t("Terima kasih! Pembayaran berjaya"),
        h("p", {}, t("Pakej anda kini {pkg}.", { pkg: packageName(res.entitlement?.package) })), items(planLines(res.entitlement)));
    }
    if (outcome.state === "waiting") {
      if (attempt >= POLL.attempts) {
        return show(page(header(title),
          h("section", { class: "panel" }, h("h2", { class: "serif" }, t("Pembayaran anda sedang disahkan")),
            h("p", { class: "muted" }, t("Ini kadangkala mengambil masa beberapa minit. Anda tidak perlu membayar lagi. Pakej anda akan dikemas kini dengan sendirinya selepas pembayaran disahkan."))),
          h("div", { class: "fstack" },
            h("button", { class: "btn primary", onclick: () => resultView(ctx, kind, orderId) }, t("Semak semula")),
            h("button", { class: "btn light", onclick: toHome }, t("Kembali ke majlis saya")))));
      }
      show(page(header(title), h("section", { class: "panel" }, h("h2", { class: "serif" }, t("Mengesahkan pembayaran anda…")), h("p", { class: "muted" }, t("Sila jangan tutup halaman ini.")))));
      await sleep(POLL.intervalMs);
      if (!view.isConnected) return; // the couple went elsewhere
      continue;
    }
    if (outcome.state === "unfinished") {
      return show(page(header(title),
        h("section", { class: "panel" }, h("h2", { class: "serif" }, t("Pembayaran belum selesai")), h("p", { class: "muted" }, t("Anda belum dicaj. Anda boleh meneruskan pembayaran yang sama."))),
        h("div", { class: "fstack" },
          outcome.url ? h("button", { class: "btn primary", onclick: () => { try { pay(outcome.url); } catch (e) { console.error(e); } } }, t("Teruskan pembayaran")) : null,
          h("button", { class: "btn light", onclick: retry }, t("Pilih pakej semula")),
          h("button", { class: "btn light", onclick: toHome }, t("Kembali ke majlis saya")))));
    }
    if (outcome.state === "refunded") return done(t("Pembayaran ini telah dikembalikan"), h("p", { class: "muted" }, t("Jika anda mempunyai soalan, sila hubungi Warkah.")));
    return show(page(header(title),
      h("section", { class: "panel" }, h("h2", { class: "serif" }, t("Pembayaran tidak berjaya")),
        h("p", { class: "muted" }, t("Pakej anda tidak berubah. Jika anda telah dicaj, sila hubungi Warkah dan kami akan menyemaknya."))),
      h("div", { class: "fstack" }, h("button", { class: "btn primary", onclick: retry }, t("Cuba lagi")), h("button", { class: "btn light", onclick: toHome }, t("Kembali ke majlis saya")))));
  }
}
