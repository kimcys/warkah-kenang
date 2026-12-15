import { h } from "../lib/dom.js";
import { langSwitch, t } from "../lib/i18n.js";
import { brandLock } from "../lib/brand.js";
import { uiButton, uiField, uiStatus } from "../lib/ui.js";
import { otpInput } from "../lib/otp-input.js";
import { PACKAGES } from "../../shared/packages.ts";

const offline = (error) => error instanceof TypeError || ["TypeError", "AbortError", "TimeoutError"].includes(error?.name);
const RESEND_MS = 60_000;

/** Stage 4 presentation around real OTP/Google handlers. No code is accepted locally. */
export function signInView({ eyebrow, title, lead = "Log masuk dengan e-mel Google yang didaftarkan untuk majlis ini.", onSignIn, emailCode, leadCode = "Masukkan e-mel pemilik majlis ini. Kami akan menghantar kod 6 digit ke e-mel itu.", onDone, error = "", intent = "signin", showPlan = false }) {
  const root = h("main", { class: "wk-ui wk-signin" });
  const read = (value) => typeof value === "function" ? value() : t(value || "");
  const model = { email: "", code: "", step: 1, intent, needNew: false, until: 0, error, detail: "" };
  let busy = false, disposed = false, timer = 0, connected = false, resendButton, otp = null;
  const stop = () => { clearInterval(timer); timer = 0; };
  const remaining = () => Math.max(0, Math.ceil((model.until - Date.now()) / 1000));
  const tick = () => {
    if (!resendButton) return;
    const left = remaining();
    resendButton.update({ disabled: busy || left > 0, label: left ? t("Hantar semula dalam {n} s", { n: left }) : t(model.needNew ? "Hantar kod baharu" : "Hantar semula") });
    if (!left) stop();
  };
  const countdown = () => { stop(); tick(); if (remaining()) timer = setInterval(tick, 1000); };
  const fail = (heading, detail = "") => { model.error = heading; model.detail = detail; };
  async function request() {
    if (busy || disposed || (model.step === 2 && remaining())) return;
    const email = model.email.trim(); model.error = "";
    if (!/^\S+@\S+\.\S+$/.test(email)) { fail("Sila masukkan e-mel yang sah."); paint("email"); return; }
    busy = true; paint();
    try {
      await emailCode.request(email);
      if (disposed) return;
      model.emailOtp = ""; model.email = email; model.step = 2; model.code = ""; model.needNew = false; model.until = Date.now() + RESEND_MS;
    } catch (e) {
      if (offline(e)) fail("Tiada sambungan internet", "Semak sambungan anda dan cuba lagi.");
      else if (e.code === "rate_limited") fail("Terlalu banyak percubaan", "Cuba lagi nanti.");
      else if (e.code === "retry_later") fail("Tunggu sebentar", "Kod baru sahaja dihantar. Cuba lagi selepas seminit.");
      else if (e.code === "invalid_email") fail("Sila masukkan e-mel yang sah.");
      else fail("Kod tidak dapat dihantar", "Cuba lagi sebentar.");
    } finally { busy = false; if (!disposed) { paint(model.step === 2 ? "code" : "email"); countdown(); } }
  }
  async function verify() {
    if (busy || disposed || model.needNew || !/^\d{6}$/.test(model.code)) return;
    busy = true; model.error = ""; paint();
    try {
      await emailCode.verify(model.email.trim(), model.emailOtp || model.code, model.emailOtp ? model.code : undefined);
      if (disposed) return;
      stop(); await onDone?.();
    } catch (e) {
      if (offline(e)) fail("Tiada sambungan internet", "Semak sambungan anda dan cuba lagi.");
      else if (e.code === "authenticator_required") {
        if (model.emailOtp) fail("Semak kod aplikasi pengesah dan cuba lagi.");
        model.emailOtp ||= model.code;
        model.code = "";
      }
      else if (e.code === "too_many_attempts") { model.needNew = true; model.until = Date.now() + RESEND_MS; fail("Kod baharu diperlukan", "Terlalu banyak cubaan dengan kod ini. Minta kod baharu."); }
      else if (e.code === "rate_limited") fail("Terlalu banyak percubaan, cuba lagi nanti", "Tunggu sebentar sebelum mencuba lagi.");
      else if (e.code === "invalid_code") { model.code = ""; fail("Kod tidak betul atau sudah tamat", "Semak kod dalam e-mel, atau minta kod baharu."); }
      else fail("Log masuk gagal", "Cuba lagi sebentar.");
    } finally { busy = false; if (!disposed) { paint("code"); countdown(); } }
  }
  function paint(focus) {
    if (disposed) return;
    const heading = emailCode && model.step === 2 ? t("Masukkan kod") : showPlan ? t(model.intent === "create" ? "Cipta majlis percuma" : "Log masuk untuk mengurus majlis") : read(title);
    const form = h("form", { class: "wk-signin-form", novalidate: true, onsubmit: (event) => { event.preventDefault(); model.step === 1 ? request() : verify(); } });
    if (emailCode) {
      if (model.step === 1) {
        otp = null;
        const email = uiField({ id: "sign-email", label: t("E-mel"), type: "email", value: model.email, disabled: busy, error: model.error && !model.detail ? t(model.error) : "", hint: t("Kami menggunakannya untuk log masuk dan kemas kini pakej."), inputProps: { autocomplete: "email", inputmode: "email", required: true }, onInput: (value) => { model.email = value; } });
        form.append(email.el, uiButton({ label: t("Hantar kod"), busyLabel: t("Sebentar…"), busy, variant: "primary", type: "submit" }));
      } else {
        const code = otp = otpInput({ id: "sign-code", label: t("Kod 6 digit"), value: model.code, disabled: busy || model.needNew, error: model.error && !model.needNew && !model.detail ? t(model.error) : "",
          onChange: (value) => { model.code = value; }, onComplete: () => verify() });
        resendButton = uiButton({ label: t("Hantar semula"), disabled: busy || remaining() > 0, variant: "quiet", onClick: request });
        form.append(model.emailOtp ? h("p", {}, t("Masukkan kod 6 digit daripada aplikasi pengesah pentadbir.")) : h("p", {}, t("Kod dihantar ke "), h("strong", {}, model.email), t(". Ia sah selama 10 minit. Semak juga folder spam.")), code.el,
          uiButton({ label: t("Log masuk"), busyLabel: t("Sebentar…"), busy, disabled: model.needNew, variant: "primary", type: "submit" }),
          h("div", { class: "wk-owner-row" }, resendButton, uiButton({ label: t("Tukar e-mel"), disabled: busy, variant: "quiet", onClick: () => { stop(); model.step = 1; model.code = ""; model.until = 0; model.needNew = false; model.error = ""; paint("email"); } })));
        tick();
      }
    } else form.append(uiButton({ label: t("Log masuk dengan Google"), busy, variant: "primary", onClick: async () => {
      if (busy) return; busy = true; model.error = ""; paint();
      try { await onSignIn(); } catch { fail("Log masuk gagal. Cuba lagi."); } finally { busy = false; paint(); }
    } }));
    const notice = uiStatus({ tone: "bad", urgent: true, title: t(model.error), message: t(model.detail) }); notice.el.hidden = !model.error;
    const body = h("div", { class: "wk-signin-body" }, eyebrow ? h("p", { class: "wk-owner-eyebrow" }, read(eyebrow)) : null,
      h("h1", { class: "wk-page-title" }, heading), model.step === 1 ? h("p", { class: "wk-owner-lead" }, read(emailCode ? leadCode : lead)) : null,
      form, notice.el,
      emailCode ? h("p", { class: "wk-owner-hint" }, t("Dengan log masuk, anda bersetuju dengan "), h("a", { href: "/terma", target: "_blank", rel: "noopener" }, t("Terma")), t(" dan "), h("a", { href: "/privasi", target: "_blank", rel: "noopener" }, t("Notis Privasi")), ".") : null,
      showPlan && model.step === 1 ? uiButton({ label: t(model.intent === "create" ? "Sudah ada majlis? Log masuk" : "Belum ada majlis? Cipta percuma"), variant: "quiet", disabled: busy, onClick: () => { model.intent = model.intent === "create" ? "signin" : "create"; paint(); } }) : null,
      h("a", { class: "wk-link", href: "/join" }, t("Tetamu? Masukkan kod majlis")));
    const p = PACKAGES.preview, paid = PACKAGES.foto;
    const plan = showPlan ? h("aside", { class: "wk-signin-plan" }, h("p", { class: "wk-owner-eyebrow" }, t("Mulakan percuma, naik taraf kemudian")), h("h2", { class: "wk-page-title" }, p.label),
      h("ul", {}, h("li", {}, t("{n} majlis", { n: p.eventSlots })), h("li", {}, t("Sehingga {n} kiriman keseluruhan", { n: p.memoryCap })), h("li", {}, t("Dinding aktif {n} hari selepas majlis", { n: p.accessDays })), h("li", {}, t("Semua bingkai, nota suara, video dan jalur gambar"))),
      h("p", {}, t("Pakej berbayar dari RM{price} mempunyai {days} hari akses bagi setiap majlis.", { price: paid.priceSen / 100, days: paid.accessDays }), " ", h("a", { href: "/harga" }, t("Lihat harga")))) : null;
    root.replaceChildren(h("header", { class: "wk-owner-header" }, h("a", { href: "/", class: "wk-owner-brand" }, brandLock()), langSwitch(() => paint())), h("div", { class: "wk-signin-columns" }, body, plan));
    if (focus === "code" && otp && model.step === 2) otp.focus(); else if (focus) root.querySelector(`#sign-${focus}`)?.focus();
  }
  root.cleanup = () => { if (disposed) return; disposed = true; stop(); observer.disconnect(); };
  // This view also serves legacy dashboard auth; clean its timer when its host replaces it.
  const observer = new MutationObserver(() => { if (root.isConnected) connected = true; else if (connected) root.cleanup(); });
  observer.observe(document.getElementById("app") || document.body, { childList: true, subtree: true });
  paint(); return root;
}
