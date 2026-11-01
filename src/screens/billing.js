import { h, icon, toast } from "../lib/dom.js";
import { PRICING } from "../lib/pricing.js";
import { play } from "../lib/sound.js";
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

  // ---- the page (v2.1): where you are, what each plan adds, a summary that follows your choice, and how it gets activated ----
  const cur = PRICING.find((x) => x.id === billing.entitlement?.package) || PRICING[0];
  const offers = billing.offers || [];
  const planOf = (offer) => PRICING.find((x) => x.id === offer.package);
  const rows = [
    ["calendar", t("Bilangan majlis"), (v) => String(v.events)],
    ["photo", t("Gambar"), (v) => (v.photoCap == null ? t("Tanpa had") : t("Sehingga {n}", { n: v.photoCap }))],
    ["voice", t("Nota suara"), (v) => t("{n} saat", { n: v.voiceS })],
    ["video", "Video", (v) => (v.videoS ? t("{n} saat", { n: v.videoS }) : null)],
    ["boomerang", t("Boomerang"), (v) => (v.boomerang ? t("Ya") : null)],
    ["strip", t("Jalur 1 hingga 6 gambar"), (v) => (v.strip3 ? t("Ya") : null)],
    ["download", t("Muat turun ZIP"), (v) => (v.zip ? t("Ya") : null)],
    ["tv", t("Video sorotan majlis"), (v) => (v.reel ? t("Ya") : null)],
    ["frame", t("Bingkai kamera"), (v) => (v.frames == null ? t("Semua bingkai") : String(v.frames))],
    ["clock", t("Dinding aktif selepas majlis"), (v) => t("{n} hari", { n: v.days })]
  ];
  let chosen = offers.length ? (offers.find((o) => o.package === "foto") || offers[0]).package : "";
  let events = 1;
  const stage = h("div", { class: "up-grid" });
  const copyMsg = async (text) => { try { await navigator.clipboard.writeText(text); toast(t("Mesej disalin"), "copy"); } catch { toast(t("Tidak dapat menyalin. Salin pautan itu secara manual.")); } };
  const msgFor = (offer) => upgradeRequestMessage({ names, offer, weddingId, eventSlug: w?.events?.[0]?.slug, origin: location.origin });

  // the journey: free, one event, two events; you are here
  const journey = () => h("ol", { class: "up-path", "aria-label": t("Pakej") }, PRICING.map((x, i) => {
    const rank = PRICING.indexOf(cur); const state = i < rank ? "past" : i === rank ? "here" : "next";
    return h("li", { class: `up-node ${state}${offers.some((o) => o.package === x.id && o.package === chosen) ? " pick" : ""}` },
      h("span", { class: "up-dot" }, state === "past" ? icon("check") : h("b", {}, String(i + 1))),
      h("span", { class: "up-nm" }, x.name), h("small", {}, state === "here" ? t("Anda di sini") : x.priceRM ? `RM${x.priceRM}` : t("Percuma")));
  }));

  const planCard = (offer) => {
    const pl = planOf(offer); const price = offerPrice(offer); const on = offer.package === chosen;
    return h("button", { type: "button", role: "radio", "aria-checked": String(on), class: `up-plan${on ? " on" : ""}`, onclick: () => { chosen = offer.package; events = pl.events; play("tick"); draw(); } },
      pl.id === "foto" ? h("span", { class: "up-tag" }, t("Disyorkan")) : null,
      h("span", { class: "up-radio" }, icon("check")),
      h("strong", { class: "up-pn" }, offer.label),
      h("span", { class: "up-ev" }, pl.events > 1 ? t("{n} majlis", { n: pl.events }) : t("1 majlis")),
      h("span", { class: "up-pr" }, !price.isDifference && pl.listRM ? h("s", { class: "plan-was", "aria-label": `${t("Harga biasa")} RM${pl.listRM}` }, `RM${pl.listRM}`) : null, h("b", {}, price.pay)),
      price.isDifference ? h("small", {}, t(" beza harga (harga penuh {full})", { full: price.full }).trim()) : pl.listRM ? h("small", { class: "up-launch" }, icon("seal"), t("Harga pelancaran")) : null);
  };

  const unlock = (offer) => {
    const next = planOf(offer);
    return h("ul", { class: "up-rows" }, rows.map(([ico, label, f], i) => {
      const a = f(cur); const bnew = f(next); const same = a === bnew; const gained = a == null && bnew != null;
      return h("li", { class: `up-row${same ? " same" : ""}${gained ? " gain" : ""}`, style: `--i:${i}` },
        h("span", { class: "up-ic" }, icon(ico)), h("span", { class: "up-lb" }, label),
        h("span", { class: "up-val" },
          same ? h("em", {}, a ?? "-") : [h("span", { class: "up-old" }, a ?? h("span", { class: "up-lock" }, icon("lock"))), h("i", { class: "up-arr" }, icon("arrow")), h("b", { class: "up-new" }, bnew)]));
    }));
  };

  const summary = (offer) => {
    const price = offerPrice(offer); const err = h("p", { class: "err center", role: "alert" });
    let cta;
    if (manual) {
      const href = whatsapp ? whatsappUrl(whatsapp, msgFor(offer)) : "";
      cta = href ? h("a", { class: "btn primary up-cta", href, target: "_blank", rel: "noopener", onclick: () => rememberPending(localStorage, weddingId, offer.package) }, icon("whatsapp"), t("Naik taraf melalui WhatsApp"))
                 : h("p", { class: "muted center" }, t("Hubungi Warkah untuk naik taraf."));
    } else {
      cta = h("button", { class: "btn primary up-cta" }, icon("lock"), t("Pilih {label}", { label: offer.label }));
      cta.addEventListener("click", async () => {
        err.textContent = ""; cta.disabled = true; cta.lastChild.textContent = t("Membuka halaman pembayaran…");
        try { const started = await api.startCheckout(weddingId, offer.package); pay(started.checkoutUrl); } catch (e) {
          if (isSignedOut(e)) return signIn();
          console.error(e); err.textContent = checkoutError(e); cta.disabled = false; cta.lastChild.textContent = t("Pilih {label}", { label: offer.label });
        }
      });
    }
    return h("aside", { class: "up-sum", "aria-live": "polite" },
      h("p", { class: "up-eye" }, t("Ringkasan naik taraf")),
      h("strong", { class: "up-sn" }, offer.label),
      h("div", { class: "up-pay" }, h("span", {}, t("Anda bayar")), h("b", {}, price.pay)),
      price.isDifference ? h("p", { class: "up-note" }, t("Anda hanya membayar beza harga daripada pakej semasa.")) : null,
      h("p", { class: "up-note" }, t("Bayar sekali, tiada langganan.")),
      cta, err,
      manual && whatsapp ? h("button", { type: "button", class: "up-copy", onclick: () => copyMsg(msgFor(offer)) }, icon("copy"), t("Salin mesej")) : null,
      manual ? h("ol", { class: "up-steps" },
        h("li", {}, h("span", {}, "1"), t("Hantar mesej WhatsApp")), h("li", {}, h("span", {}, "2"), t("Bayar melalui pindahan bank")), h("li", {}, h("span", {}, "3"), t("Kami aktifkan pakej anda"))) : null);
  };

  const banner = pendingBanner(billing.pendingPayment);
  function draw() {
    const offer = offers.find((o) => o.package === chosen);
    const pick = offers.length > 1 ? h("div", { class: "plan-pick", role: "group", "aria-label": t("Berapa majlis?") }, h("span", {}, t("Berapa majlis?")),
      ...[1, 2].map((n) => h("button", { type: "button", class: events === n ? "on" : "", "aria-pressed": String(events === n), onclick: () => { events = n; const o = offers.find((x) => planOf(x).events === n); if (o) chosen = o.package; draw(); } }, String(n)))) : null;
    stage.replaceChildren(
      h("div", { class: "up-main" },
        h("section", { class: "up-hero" }, h("p", { class: "up-eye" }, names || t("Majlis anda")), h("h2", {}, t("Pilih pakej anda")), journey()),
        banner ? h("section", { class: "up-banner" }, h("p", {}, banner.text), h("button", { class: "btn light", onclick: () => { try { pay(banner.url); } catch (e) { console.error(e); } } }, t("Teruskan pembayaran"))) : null,
        manual && offers.length ? h("p", { class: "up-info" }, icon("whatsapp"), t("Pembayaran dalam talian belum dibuka. Untuk naik taraf, hubungi kami di WhatsApp{phone}. Kami akan mengaktifkan pakej anda selepas pembayaran diterima.", { phone: formatPhone(whatsapp) ? ` (${formatPhone(whatsapp)})` : "" })) : null,
        pick,
        h("div", { class: "up-plans", role: "radiogroup", "aria-label": t("Pakej") }, offers.map(planCard)),
        h("h3", { class: "up-h" }, t("Apa yang anda dapat")), offer ? unlock(offer) : null),
      offer ? summary(offer) : null);
  }
  if (offers.length) draw();
  show(wide(page(
    header(t("Naik taraf pakej"), back),
    offers.length ? stage : h("section", { class: "up-hero" }, h("p", { class: "up-eye" }, names), h("h2", {}, packageName(billing.entitlement?.package)), h("p", { class: "muted" }, t("Anda sudah menggunakan pakej tertinggi.")), items(planLines(billing.entitlement))))));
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
