import { h, icon } from "../lib/dom.js";
import { langSwitch, t } from "../lib/i18n.js";
import { brandLock } from "../lib/brand.js";
import { uiButton, uiField, uiStatus } from "../lib/ui.js";
import { otpInput } from "../lib/otp-input.js";
import { PACKAGES } from "../../shared/packages.ts";

/** Google's four-colour "G", as its sign-in branding asks for. */
function googleMark() {
  const mark = h("span", { class: "wk-google-mark", "aria-hidden": "true" });
  mark.innerHTML = '<svg viewBox="0 0 48 48" width="20" height="20"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  return mark;
}

/** A Google sign-in that did not finish comes back with ?google=<reason>: the message to show once, taken out of the address. */
export function googleProblem() {
  const url = new URL(location.href);
  const reason = url.searchParams.get("google");
  if (!reason) return "";
  url.searchParams.delete("google");
  history.replaceState(history.state, "", url.pathname + url.search + url.hash);
  // a heading and what to do, so it shows in the notice and not as a problem with the email box
  return {
    cancelled: { title: "Log masuk Google dibatalkan", detail: "Cuba lagi atau guna e-mel." },
    staff: { title: "Akaun kakitangan", detail: "Akaun kakitangan log masuk dengan kod e-mel dan aplikasi pengesah." },
    unavailable: { title: "Log masuk Google tidak tersedia sekarang", detail: "Guna e-mel." },
    rate_limited: { title: "Terlalu banyak percubaan", detail: "Cuba lagi nanti." }
  }[reason] || { title: "Log masuk Google tidak berjaya", detail: "Cuba lagi atau guna e-mel." };
}

const offline = (error) => error instanceof TypeError || ["TypeError", "AbortError", "TimeoutError"].includes(error?.name);
const RESEND_MS = 60_000;

/** Stage 4 presentation around real OTP/Google handlers. No code is accepted locally. */
export function signInView({ eyebrow, title, lead = "Log masuk dengan e-mel Google yang didaftarkan untuk majlis ini.", onSignIn, emailCode, google = null, leadCode = "Masukkan e-mel pemilik majlis ini. Kami akan menghantar kod 6 digit ke e-mel itu.", onDone, error = "", intent = "signin", showPlan = false }) {
  const root = h("main", { class: "wk-ui wk-signin" });
  const read = (value) => typeof value === "function" ? value() : t(value || "");
  // error: a heading, or { title, detail } (a Google sign-in that did not finish)
  const model = { email: "", code: "", step: 1, intent, needNew: false, until: 0, error: error?.title ?? error, detail: error?.detail ?? "" };
  let busy = false, disposed = false, timer = 0, connected = false, resendButton, otp = null, googleOn = false, leaving = false;
  // "Continue with Google" above the email form, once the Worker says the Google client is configured.
  if (emailCode && google) google.available().then((on) => { googleOn = on; if (on && !disposed) paint(); });
  // coming Back from Google's page restores this page from the browser's cache, button still busy
  const restored = (e) => { if (e.persisted && leaving) { leaving = false; paint(); } };
  addEventListener("pageshow", restored);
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
    let onField = false;   // whether the error is shown under the email or code field
    const heading = emailCode && model.step === 2 ? t("Masukkan kod") : showPlan ? t(model.intent === "create" ? "Cipta majlis percuma" : "Log masuk") : read(title);
    const form = h("form", { class: "wk-signin-form", novalidate: true, onsubmit: (event) => { event.preventDefault(); model.step === 1 ? request() : verify(); } });
    if (emailCode) {
      if (model.step === 1) {
        otp = null;
        if (googleOn) {
          const go = h("button", { type: "button", class: "wk-btn wk-btn-google", disabled: busy || leaving },
            googleMark(), h("span", {}, t(leaving ? "Sebentar…" : "Teruskan dengan Google")));
          go.addEventListener("click", () => { if (busy || leaving) return; leaving = true; paint(); google.start(); });
          form.append(go, h("p", { class: "wk-signin-or" }, h("span", {}, t("atau dengan e-mel"))));
        }
        onField = Boolean(model.error && !model.detail);
        const email = uiField({ id: "sign-email", label: t("E-mel"), type: "email", value: model.email, disabled: busy, error: onField ? t(model.error) : "", inputProps: { autocomplete: "email", inputmode: "email", placeholder: "nama@contoh.com", required: true }, onInput: (value) => { model.email = value; } });
        form.append(email.el, uiButton({ label: t("Hantar kod"), busyLabel: t("Sebentar…"), busy, variant: "primary", type: "submit" }));
      } else {
        onField = Boolean(model.error && !model.needNew && !model.detail);
        const code = otp = otpInput({ id: "sign-code", label: t("Kod 6 digit"), value: model.code, disabled: busy || model.needNew, error: onField ? t(model.error) : "",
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
    // an error already shown under its field (a wrong code, an email that does not own the event) is not repeated in the box below
    const notice = uiStatus({ tone: "bad", urgent: true, title: t(model.error), message: t(model.detail) }); notice.el.hidden = !model.error || onField;
    const body = h("div", { class: "wk-signin-body" }, eyebrow ? h("p", { class: "wk-owner-eyebrow" }, read(eyebrow)) : null,
      h("h1", { class: "wk-page-title" }, heading), model.step === 1 ? h("p", { class: "wk-owner-lead" }, googleOn ? t("Gunakan Google atau dapatkan kod 6 digit melalui e-mel.") : read(emailCode ? leadCode : lead)) : null,
      form, notice.el,
      emailCode ? h("p", { class: "wk-owner-hint" }, t("Dengan log masuk, anda bersetuju dengan "), h("a", { href: "/terma", target: "_blank", rel: "noopener" }, t("Terma")), t(" dan "), h("a", { href: "/privasi", target: "_blank", rel: "noopener" }, t("Notis Privasi")), ".") : null,
      showPlan && model.step === 1 ? h("button", { type: "button", class: "wk-link", disabled: busy, onclick: () => { model.intent = model.intent === "create" ? "signin" : "create"; paint(); } }, t(model.intent === "create" ? "Sudah ada majlis? Log masuk" : "Belum ada majlis? Cipta percuma")) : null,
      h("a", { class: "wk-link", href: "/join" }, t("Tetamu? Masukkan kod majlis")));
    const p = PACKAGES.preview;
    const benefit = (text) => h("li", {}, icon("check"), text);
    const plan = showPlan ? h("aside", { class: "wk-signin-plan" },
      h("img", { src: "/brand/seal.webp", alt: "", width: 72, height: 72 }),
      h("h2", {}, t("Mulakan percuma, naik taraf kemudian")),
      h("ul", {}, benefit(t("{n} majlis", { n: p.eventSlots })), benefit(t("Sehingga {n} kiriman keseluruhan", { n: p.memoryCap })), benefit(t("Dinding aktif {n} hari selepas majlis", { n: p.accessDays }))),
      h("a", { href: "/harga" }, t("Lihat harga"))) : null;
    root.replaceChildren(h("header", { class: "wk-owner-header" }, h("a", { href: "/", class: "wk-owner-brand" }, brandLock()), langSwitch(() => paint())), h("div", { class: "wk-signin-columns" }, body, plan));
    if (focus === "code" && otp && model.step === 2) otp.focus(); else if (focus) root.querySelector(`#sign-${focus}`)?.focus();
  }
  root.cleanup = () => { if (disposed) return; disposed = true; stop(); observer.disconnect(); removeEventListener("pageshow", restored); };
  // This view also serves legacy dashboard auth; clean its timer when its host replaces it.
  const observer = new MutationObserver(() => { if (root.isConnected) connected = true; else if (connected) root.cleanup(); });
  observer.observe(document.getElementById("app") || document.body, { childList: true, subtree: true });
  paint(); return root;
}
