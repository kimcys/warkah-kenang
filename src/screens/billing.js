import { displayNames } from "../lib/names.js";
import { accountEventPath } from "../lib/dashboard-navigation.js";
import { h, icon, toast } from "../lib/dom.js";
import { PRICING, ALL_PRICING } from "../lib/pricing.js";
import { play } from "../lib/sound.js";
import { t } from "../lib/i18n.js";
import { packageName } from "../lib/packages.js";
import { planLines, isSignedOut, rememberPending } from "../lib/account-form.js";
import { billingPlan, POLL, checkoutError, isHttpUrl, offerLines, offerPrice, orderOutcome, upgradeNote, upgradeRequestMessage } from "../lib/billing-view.js";
import { mailLink } from "../lib/site.js";
import BUSINESS from "../../shared/business.json";

// The upgrade screen (/app/upgrade/<weddingId>) and the page the payment provider sends the couple back to
// (/app/billing/success|failed?order=<id>). Both run inside the account page (account.js), which passes its helpers in `ctx`.

const beginView = ctx => { const token = Symbol("billing-view"); ctx.billingRun = token; return () => ctx.billingRun === token && (!ctx.isActive || ctx.isActive()); };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const items = (lines) => h("ul", { class: "plan" }, ...lines.map((line) => h("li", {}, line)));
/** Only follows plain web addresses; anything else is treated as a failure to open the payment page. */
const pay = (url) => { if (!isHttpUrl(url)) throw Object.assign(new Error("bad_url"), { code: "payment_failed" }); location.assign(url); };

export async function upgradeView(ctx, weddingId) {
  const active = beginView(ctx);
  const { api, go, show, page, header, waiting, signIn, wide } = ctx;
  let backSlug = "";
  const back = () => go(backSlug ? accountEventPath(backSlug) : "/app");
  show(waiting(t("Naik taraf pakej")));
  let billing;
  try { billing = await api.getBilling(weddingId); } catch (e) {
    if (!active()) return;
    if (isSignedOut(e)) return signIn();
    console.error(e);
    show(page(header(t("Naik taraf pakej"), back),
      h("p", { class: "err center pad2" }, e.status === 404 ? t("Majlis itu tidak dijumpai.") : t("Tidak dapat memuatkan pilihan pakej.")),
      h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => upgradeView(ctx, weddingId) }, t("Cuba lagi")))));
    return;
  }

  if (!active()) return;
  ctx.languageRefresh?.(() => upgradeView(ctx, weddingId));
  // No payment provider yet: the couple contacts us on WhatsApp, pays us directly, and an admin activates the package.
  const testMode = billing.payment?.testMode === true;
  const paymentReady = billing.payment?.online !== false;
  const manual = !paymentReady && !testMode;
  const w = billing.wedding;
  const names = w ? `${displayNames(w.partner1, w.partner2)}` : "";

  // ---- the page (v2.1): where you are, what each plan adds, a summary that follows your choice, and how it gets activated ----
  const cur = billingPlan(billing.entitlement, ALL_PRICING.find((x) => x.id === billing.entitlement?.package) || PRICING[0]);
  const offers = (billing.offers || []).filter(o=>PRICING.some(p=>p.id===o.package&&p.priceRM>0));
  const planOf = (offer) => billingPlan(offer, PRICING.find((x) => x.id === offer.package));
  const rows = [
    ["calendar", t("Bilangan majlis"), (v) => String(v.events)],
    ["photo", t("Had kiriman keseluruhan"), (v) => (v.memoryCap == null ? t("Tanpa had pakej") : t("Sehingga {n}", { n: v.memoryCap }))],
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
  const stage = h("div", { class: "up-grid wk-buying" });
  const copyMsg = async (text, field) => { try { await navigator.clipboard.writeText(text); toast(t("Mesej disalin"), "copy"); } catch { field.focus(); field.select(); toast(t("Salin mesej yang dipilih secara manual.")); } };
  const selectedSlug = new URLSearchParams(location.search).get("event");
  const eventSlug = w?.events?.find(e => e.slug === selectedSlug)?.slug || w?.events?.[0]?.slug;
  backSlug = eventSlug || "";
  if (api.listWeddings && ctx.ownerContext) {
    try { const weddings = await api.listWeddings(); if (!active()) return; ctx.ownerContext({ weddings, slug: eventSlug, section: "upgrade" }); } catch { /* Billing remains usable when the optional event list is unavailable. */ }
  }
  const msgFor = (offer) => upgradeRequestMessage({ names, offer, weddingId, eventSlug, origin: location.origin });

  // The current public plans; historical ownership is shown separately below.
  const journey = () => h("ol", { class: "up-path", "aria-label": t("Pakej") }, PRICING.map((x, i) => {
    const rank = PRICING.findIndex(p => p.id === cur.id); const state = i < rank ? "past" : i === rank ? "here" : "next";
    return h("li", { class: `up-node ${state}${offers.some((o) => o.package === x.id && o.package === chosen) ? " pick" : ""}` },
      h("span", { class: "up-dot" }, state === "past" ? icon("check") : h("b", {}, String(i + 1))),
      h("span", { class: "up-nm" }, x.name), h("small", {}, state === "here" ? t("Anda di sini") : x.priceRM ? `RM${x.priceRM}` : t("Percuma")));
  }));

  const planCard = (offer) => {
    const pl = planOf(offer); const price = offerPrice(offer); const on = offer.package === chosen;
    return h("button", { type: "button", "aria-pressed": String(on), class: `up-plan${on ? " on" : ""}`, onclick: () => { chosen = offer.package; play("tick"); draw(); } },

      h("span", { class: "up-radio" }, icon("check")),
      h("strong", { class: "up-pn" }, offer.label),
      h("span", { class: "up-ev" }, pl.events > 1 ? t("{n} majlis", { n: pl.events }) : t("1 majlis")),
      h("span", { class: "up-pr" }, pl.compareAtRM ? h("s", { class: "plan-was", "aria-label": `${t("Harga rujukan")} RM${pl.compareAtRM}` }, `RM${pl.compareAtRM}`) : null, h("b", {}, price.pay)),
      price.isDifference ? h("small", {}, t(" beza harga (harga penuh {full})", { full: price.full }).trim()) : null);
  };

  const unlock = (offer) => {
    const next = planOf(offer);
    return h("ul", { class: "up-rows" }, rows.filter(([, , f]) => f(cur) !== f(next)).map(([ico, label, f], i) => {
      const a = f(cur); const bnew = f(next); const same = a === bnew; const gained = a == null && bnew != null;
      return h("li", { class: `up-row${same ? " same" : ""}${gained ? " gain" : ""}`, style: `--i:${i}` },
        h("span", { class: "up-ic" }, icon(ico)), h("span", { class: "up-lb" }, label),
        h("span", { class: "up-val" },
          same ? h("em", {}, a ?? "-") : [h("span", { class: "up-old" }, a ?? h("span", { class: "up-lock" }, icon("lock"))), h("i", { class: "up-arr" }, icon("arrow")), h("b", { class: "up-new" }, bnew)]));
    }));
  };

  const pending = billing.pendingPayment?.status === "pending" ? billing.pendingPayment : null;
  const summary = (offer) => {
    const price = offerPrice(offer); const err = h("p", { class: "err center", role: "alert" });
    const messageField = h("textarea", { class: "wk-input wk-upgrade-message", readonly: true, rows: 5, "aria-label": t("Mesej e-mel dalam Bahasa Malaysia") }, msgFor(offer));
    const payLabel=()=>t("Bayar {amount}",{amount:price.pay});
    let cta;
    if (pending?.id && !manual) {
      cta = h("button", { type: "button", class: "btn primary up-cta", onclick: () => go(`/app/billing/success?order=${encodeURIComponent(pending.id)}`) }, icon("clock"), t("Semak status bayaran"));
    } else if (manual) {
      // no WhatsApp or phone for now (owner, 22 Dec 2026): the upgrade request is an e-mail to Warkah with the same message
      const href = mailLink(msgFor(offer), t("Naik taraf Warkah Kenang"));
      cta = href ? h("a", { class: "btn primary up-cta", href, target: "_blank", rel: "noopener", onclick: () => { rememberPending(localStorage, weddingId, offer.package); api.requestUpgrade?.(weddingId, offer.package); } }, icon("envelope"), t("Naik taraf melalui e-mel"))
                 : h("p", { class: "muted center" }, t("Hubungi Warkah untuk naik taraf."));
    } else {
      cta = h("button", { type:"button", class: "btn primary up-cta", disabled:!paymentReady }, icon("lock"), payLabel());
      cta.addEventListener("click", async () => {
        err.textContent = ""; cta.disabled = true; cta.lastChild.textContent = t("Membuka halaman pembayaran…");
        try { const started = await api.startCheckout(weddingId, offer.package); if(!active())return;pay(started.checkoutUrl); } catch (e) {
          if (!active()) return;
          if (isSignedOut(e)) return signIn();
          console.error(e); err.textContent = checkoutError(e); cta.disabled = false; cta.lastChild.textContent = payLabel();
        }
      });
    }
    return h("aside", { class: "up-sum", "aria-live": "polite" },
      h("span", { class: "wk-payment-badge" }, icon(pending ? "clock" : "lock"), t(pending ? "Bayaran belum disahkan" : "Premium belum aktif")),
      h("p", { class: "up-eye" }, t("Ringkasan bayaran")),
      h("strong", { class: "up-sn" }, offer.label),
      h("div", { class: "up-pay" }, h("span", {}, t("Anda bayar")), h("b", {}, price.pay)),
      planOf(offer).compareAtRM ? h("p",{class:"up-note"},t("Harga rujukan RM{n}",{n:planOf(offer).compareAtRM})):null,
      price.isDifference ? h("p", { class: "up-note" }, t("Anda hanya membayar beza harga daripada pakej semasa.")) : null,
      h("p", { class: "up-note" }, t("Bayar sekali, tiada langganan.")),
      testMode?h("p",{class:"up-note wk-chip-test",role:"status"},t("Mod ujian CHIP — tiada wang sebenar dibayar.")):null,
      !paymentReady&&testMode?h("p",{class:"err",role:"alert"},t("Pembayaran ujian belum disediakan. Semak tetapan server lokal.")):null,
      pending ? h("p", { class: "up-note" }, t("Anda sudah membuka pembayaran. Semak status dahulu; tidak perlu buat pesanan baharu.")) : null,
      cta, err,
      !manual?h("p",{class:"up-note"},t("Pakej diaktifkan selepas bayaran disahkan.")):null,
      h("p", { class: "wk-payment-benefits" }, t("Tanpa had kiriman pakej · {days} hari selepas majlis", { days: planOf(offer).days })),
      pending && isHttpUrl(pending.checkoutUrl) && !manual ? h("button", { type: "button", class: "wk-payment-resume", onclick: () => pay(pending.checkoutUrl) }, t("Teruskan pesanan sedia ada")) : null,
      manual ? h("button", { type: "button", class: "up-copy", onclick: () => copyMsg(msgFor(offer), messageField) }, icon("copy"), t("Salin mesej")) : null,
      manual ? messageField : null,
      manual ? h("ol", { class: "up-steps" },
        h("li", {}, h("span", {}, "1"), t("Hantar e-mel")), h("li", {}, h("span", {}, "2"), t("Bayar melalui pindahan bank")), h("li", {}, h("span", {}, "3"), t("Kami aktifkan pakej anda"))) : null);
  };

  function draw() {
    const offer = offers.find((o) => o.package === chosen);
    stage.replaceChildren(
      h("section", { class: "up-hero wk-payment-intro" },
        h("p", { class: "up-eye" }, names || t("Majlis anda")),
        h("p", {}, t("Majlis ini masih dalam pakej Percuma. Bayar sekali untuk lebih ruang dan masa.")),
        h("ol", { class: "wk-payment-steps", "aria-label": t("Langkah pembayaran") },
          ...[t("Semak pakej"), t(manual ? "Hubungi Warkah" : "Bayar secara dalam talian"), t("Premium aktif")].map((label, i) => h("li", { "aria-current": i === 0 ? "step" : null }, h("span", {}, String(i + 1)), label)))),
      offer ? summary(offer) : null,
      h("div", { class: "up-main" },
        manual && offers.length ? h("p", { class: "up-info" }, icon("envelope"), t("Pembayaran dalam talian belum dibuka. Untuk naik taraf, hubungi kami melalui e-mel ({email}). Kami akan mengaktifkan pakej anda selepas pembayaran diterima.", { email: BUSINESS.email })) : null,
        h("details", { class: "wk-payment-compare", open: matchMedia("(min-width: 761px)").matches },
          h("summary", {}, t("Bandingkan Percuma dan Premium")),
          journey(),
          h("div", { class: "up-plans", role: "group", "aria-label": t("Pakej") }, PRICING.map(p => { const o = offers.find(o => o.package === p.id); return o ? planCard(o) : h("div", { class: "up-plan unavailable" }, h("strong", {}, p.name), h("span", {}, p.id === cur.id ? t("Pakej semasa") : t("Bukan tawaran naik taraf"))); })),
          h("h3", { class: "up-h" }, t("Apa yang berubah")), offer ? unlock(offer) : null),
        h("p", { class: "wk-payment-reassure" }, icon("check"), t("Pautan, kod QR dan kenangan yang masih disimpan kekal."))));
  }
  if (offers.length) draw();
  show(wide(page(
    header(t(offers.length ? "Bayaran Premium" : "Pakej anda"), back),
    offers.length ? stage : h("section", { class: "up-hero" }, h("p", { class: "up-eye" }, names), h("h2", {}, packageName(billing.entitlement?.package)), h("p", { class: "muted" }, t(cur.id==="penuh"?"Pakej Dua Majlis sedia ada dikekalkan. Kedua-dua majlis dan akses anda tidak berubah.":"Anda sudah menggunakan Premium. Tiada naik taraf diperlukan.")), items(planLines(billing.entitlement))))));
}

export async function resultView(ctx, kind, orderId) {
  const active = beginView(ctx);
  const { api, go, show, page, header, waiting, signIn, view } = ctx;
  const toHome = () => go("/app");
  ctx.languageRefresh?.(() => resultView(ctx, kind, orderId));
  let testMode=false;
  const testNotice=()=>testMode?h("p",{class:"wk-chip-test",role:"status"},t("Mod ujian CHIP — tiada wang sebenar dibayar.")):null;
  const title = kind === "success" ? t("Pembayaran") : t("Pembayaran tidak selesai");
  const done = (heading, ...nodes) => show(page(header(title), h("section", { class: "panel wk-payment-result" }, testNotice(), h("h2", { class: "serif" }, heading), ...nodes),
    h("div", { class: "page-pad" }, h("button", { class: "btn primary", onclick: toHome }, t("Kembali ke majlis saya")))));
  if (!orderId) return done(t("Pesanan tidak dijumpai"), h("p", { class: "muted" }, t("Pautan ini tidak lengkap.")));

  show(waiting(title));
  for (let attempt = 1; ; attempt++) {
    let res;
    try { res = await api.getOrder(orderId); if (!active()) return;
      testMode=res.payment?.testMode===true;
      if(testMode&&res.order?.status==="pending"&&api.refreshOrder){res=await api.refreshOrder(orderId);if(!active())return;}
    } catch (e) {
      if (!active()) return;
      if (isSignedOut(e)) return signIn();
      if (e.status === 404) return done(t("Pesanan tidak dijumpai"), h("p", { class: "muted" }, t("Pesanan ini bukan milik akaun ini, atau sudah tiada.")));
      console.error(e);
      show(page(header(title), h("p", { class: "err center pad2" }, t("Tidak dapat menyemak pembayaran anda.")), h("div", { class: "page-pad" }, h("button", { class: "btn light", onclick: () => resultView(ctx, kind, orderId) }, t("Cuba lagi")))));
      return;
    }
    const outcome = orderOutcome(res.order, kind);
    if (outcome.state === "missing") return done(t("Pesanan tidak dijumpai"), h("p", {}, t("Pautan ini tidak lengkap.")));
    const retry = () => go(`/app/upgrade/${res.order.weddingId}`);

    if (outcome.state === "paid") {
      return done(t("Terima kasih! Pembayaran berjaya"),
        h("p", {}, t("Pakej anda kini {pkg}.", { pkg: packageName(res.entitlement?.package) })), items(planLines(res.entitlement)));
    }
    if (outcome.state === "waiting") {
      if (attempt >= POLL.attempts) {
        return show(page(header(title),
          h("section", { class: "panel wk-payment-result" }, testNotice(), h("h2", { class: "serif" }, t("Pembayaran anda sedang disahkan")),
            h("p", { class: "muted" }, t("Ini kadangkala mengambil masa beberapa minit. Anda tidak perlu membayar lagi. Pakej anda akan dikemas kini dengan sendirinya selepas pembayaran disahkan."))),
          h("div", { class: "fstack" },
            h("button", { class: "btn primary", onclick: () => resultView(ctx, kind, orderId) }, t("Semak semula")),
            h("button", { class: "btn light", onclick: toHome }, t("Kembali ke majlis saya")))));
      }
      show(page(header(title), h("section", { class: "panel wk-payment-result" }, testNotice(), h("h2", { class: "serif" }, t("Mengesahkan pembayaran anda…")), h("p", { class: "muted" }, t("Sila jangan tutup halaman ini.")))));
      await sleep(POLL.intervalMs);
      if (!view.isConnected || !active()) return; // the couple went elsewhere
      continue;
    }
    if (outcome.state === "unfinished") {
      return show(page(header(title),
        h("section", { class: "panel wk-payment-result" }, testNotice(), h("h2", { class: "serif" }, t("Pembayaran belum selesai")), h("p", { class: "muted" }, t("Bayaran belum disahkan. Anda boleh menyemak atau meneruskan pesanan yang sama."))),
        h("div", { class: "fstack" },
          outcome.url ? h("button", { class: "btn primary", onclick: () => { try { pay(outcome.url); } catch (e) { console.error(e); } } }, t("Teruskan pembayaran")) : null,
          h("button", { class: "btn light", onclick: retry }, t("Pilih pakej semula")),
          h("button", { class: "btn light", onclick: toHome }, t("Kembali ke majlis saya")))));
    }
    if (outcome.state === "refunded") return done(t("Pembayaran ini telah dikembalikan"), h("p", { class: "muted" }, t("Jika anda mempunyai soalan, sila hubungi Warkah.")));
    return show(page(header(title),
      h("section", { class: "panel wk-payment-result" }, testNotice(), h("h2", { class: "serif" }, t("Pembayaran tidak berjaya")),
        h("p", { class: "muted" }, t("Pakej anda tidak berubah. Jika anda telah dicaj, sila hubungi Warkah dan kami akan menyemaknya."))),
      h("div", { class: "fstack" }, h("button", { class: "btn primary", onclick: retry }, t("Cuba lagi")), h("button", { class: "btn light", onclick: toHome }, t("Kembali ke majlis saya")))));
  }
}
