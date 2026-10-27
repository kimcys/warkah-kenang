import { h } from "../lib/dom.js";
import { packageName } from "../lib/packages.js";
import { planLines, isSignedOut } from "../lib/account-form.js";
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
  show(waiting("Naik taraf pakej"));
  let billing;
  try { billing = await api.getBilling(weddingId); } catch (e) {
    if (isSignedOut(e)) return signIn();
    console.error(e);
    show(page(header("Naik taraf pakej", back),
      h("p", { class: "err center pad2" }, e.status === 404 ? "Majlis itu tidak dijumpai." : "Tidak dapat memuatkan pilihan pakej."),
      h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => upgradeView(ctx, weddingId) }, "Cuba lagi"))));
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
        h("p", { class: "price" }, h("strong", {}, price.pay), price.isDifference ? h("span", { class: "muted" }, ` beza harga (harga penuh ${price.full})`) : null),
        items(offerLines(offer)),
        href ? h("a", { class: "btn primary", href, target: "_blank", rel: "noopener" }, "Naik taraf melalui WhatsApp")
             : h("p", { class: "muted center" }, "Hubungi Warkah untuk naik taraf."));
    }
    const btn = h("button", { class: "btn primary" }, `Pilih ${offer.label}`);
    buttons.push(btn);
    btn.addEventListener("click", async () => {
      err.textContent = "";
      for (const b of buttons) b.disabled = true;
      btn.textContent = "Membuka halaman pembayaran…";
      try {
        const started = await api.startCheckout(weddingId, offer.package);
        pay(started.checkoutUrl);
      } catch (e) {
        if (isSignedOut(e)) return signIn();
        console.error(e);
        err.textContent = checkoutError(e);
        for (const b of buttons) b.disabled = false;
        btn.textContent = `Pilih ${offer.label}`;
      }
    });
    return h("section", { class: "panel offer" },
      h("h2", { class: "serif" }, offer.label),
      h("p", { class: "price" }, h("strong", {}, price.pay), price.isDifference ? h("span", { class: "muted" }, ` beza harga (harga penuh ${price.full})`) : null),
      items(offerLines(offer)), err, btn);
  };

  const banner = pendingBanner(billing.pendingPayment);
  show(wide(page(
    header("Naik taraf pakej", back),
    h("section", { class: "panel" },
      h("p", { class: "muted" }, "Pakej anda sekarang"),
      h("h2", { class: "serif" }, packageName(billing.entitlement?.package)),
      items(planLines(billing.entitlement))),
    banner ? h("section", { class: "panel banner" },
      h("p", {}, banner.text),
      h("button", { class: "btn light", onclick: () => { try { pay(banner.url); } catch (e) { console.error(e); } } }, "Teruskan pembayaran")) : null,
    manual && billing.offers.length ? h("section", { class: "panel banner" },
      h("p", {}, `Pembayaran dalam talian belum dibuka. Untuk naik taraf, hubungi kami di WhatsApp${formatPhone(whatsapp) ? ` (${formatPhone(whatsapp)})` : ""}. Kami akan mengaktifkan pakej anda selepas pembayaran diterima.`)) : null,
    ...(billing.offers.length
      ? [...billing.offers.map(card),
         manual ? null : h("p", { class: "muted pad20" }, upgradeNote(billing.offers))]
      : [h("p", { class: "muted center pad2" }, "Anda sudah menggunakan pakej tertinggi.")])), true));
}

export async function resultView(ctx, kind, orderId) {
  const { api, go, show, page, header, waiting, signIn, view } = ctx;
  const toHome = () => go("/app");
  const title = kind === "success" ? "Pembayaran" : "Pembayaran tidak selesai";
  const done = (heading, ...nodes) => show(page(header(title), h("section", { class: "panel" }, h("h2", { class: "serif" }, heading), ...nodes),
    h("div", { class: "page-pad" }, h("button", { class: "btn primary", onclick: toHome }, "Kembali ke majlis saya"))));
  if (!orderId) return done("Pesanan tidak dijumpai", h("p", { class: "muted" }, "Pautan ini tidak lengkap."));

  show(waiting(title));
  for (let attempt = 1; ; attempt++) {
    let res;
    try { res = await api.getOrder(orderId); } catch (e) {
      if (isSignedOut(e)) return signIn();
      if (e.status === 404) return done("Pesanan tidak dijumpai", h("p", { class: "muted" }, "Pesanan ini bukan milik akaun ini, atau sudah tiada."));
      console.error(e);
      show(page(header(title), h("p", { class: "err center pad2" }, "Tidak dapat menyemak pembayaran anda."), h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => resultView(ctx, kind, orderId) }, "Cuba lagi"))));
      return;
    }
    const outcome = orderOutcome(res.order, kind);
    const retry = () => go(`/app/upgrade/${res.order.weddingId}`);

    if (outcome.state === "paid") {
      return done("Terima kasih! Pembayaran berjaya",
        h("p", {}, `Pakej anda kini ${packageName(res.entitlement?.package)}.`), items(planLines(res.entitlement)));
    }
    if (outcome.state === "waiting") {
      if (attempt >= POLL.attempts) {
        return show(page(header(title),
          h("section", { class: "panel" }, h("h2", { class: "serif" }, "Pembayaran anda sedang disahkan"),
            h("p", { class: "muted" }, "Ini kadangkala mengambil masa beberapa minit. Anda tidak perlu membayar lagi. Pakej anda akan dikemas kini dengan sendirinya selepas pembayaran disahkan.")),
          h("div", { class: "fstack" },
            h("button", { class: "btn primary", onclick: () => resultView(ctx, kind, orderId) }, "Semak semula"),
            h("button", { class: "btn light", onclick: toHome }, "Kembali ke majlis saya"))));
      }
      show(page(header(title), h("section", { class: "panel" }, h("h2", { class: "serif" }, "Mengesahkan pembayaran anda…"), h("p", { class: "muted" }, "Sila jangan tutup halaman ini."))));
      await sleep(POLL.intervalMs);
      if (!view.isConnected) return; // the couple went elsewhere
      continue;
    }
    if (outcome.state === "unfinished") {
      return show(page(header(title),
        h("section", { class: "panel" }, h("h2", { class: "serif" }, "Pembayaran belum selesai"), h("p", { class: "muted" }, "Anda belum dicaj. Anda boleh meneruskan pembayaran yang sama.")),
        h("div", { class: "fstack" },
          outcome.url ? h("button", { class: "btn primary", onclick: () => { try { pay(outcome.url); } catch (e) { console.error(e); } } }, "Teruskan pembayaran") : null,
          h("button", { class: "btn light", onclick: retry }, "Pilih pakej semula"),
          h("button", { class: "btn light", onclick: toHome }, "Kembali ke majlis saya"))));
    }
    if (outcome.state === "refunded") return done("Pembayaran ini telah dikembalikan", h("p", { class: "muted" }, "Jika anda mempunyai soalan, sila hubungi Warkah."));
    return show(page(header(title),
      h("section", { class: "panel" }, h("h2", { class: "serif" }, "Pembayaran tidak berjaya"),
        h("p", { class: "muted" }, "Pakej anda tidak berubah. Jika anda telah dicaj, sila hubungi Warkah dan kami akan menyemaknya.")),
      h("div", { class: "fstack" }, h("button", { class: "btn primary", onclick: retry }, "Cuba lagi"), h("button", { class: "btn light", onclick: toHome }, "Kembali ke majlis saya"))));
  }
}
