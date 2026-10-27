import { h } from "../lib/dom.js";
import { langLinks, t } from "../lib/i18n.js";

// Sign-in page for the couple and for Warkah staff: maroon, the wordmark, and either one Google button (Firebase events) or an
// emailed six-digit code (events in the new API).
export function signInView({ eyebrow, title, lead = t("Log masuk dengan e-mel Google yang didaftarkan untuk majlis ini."), onSignIn, emailCode, leadCode = t("Masukkan e-mel pemilik majlis ini. Kami akan menghantar kod 6 digit."), onDone, error = "" }) {
  const err = h("p", { class: "signerr", role: "alert", hidden: !error }, error);
  const fail = (message) => { err.textContent = message; err.hidden = false; };
  const actions = emailCode ? codeForm(emailCode, onDone, fail, () => (err.hidden = true)) : [
    h("button", { class: "btn cream", onclick: async () => {
      try { await onSignIn(); } catch (e) { fail(t("Log masuk gagal. Cuba lagi.")); console.error(e); }
    } }, h("span", { class: "gmark" }, "G"), t("Log masuk dengan Google"))
  ];
  return h("main", { class: "page signin" },
    h("div", { class: "signlang" }, langLinks({ dark: true })),
    h("div", { class: "signbody" },
      h("img", { class: "wordmark", src: "/brand/wordmark-cream.png", alt: "warkah" }),
      h("p", { class: "gold-eyebrow" }, eyebrow),
      h("h1", {}, title),
      h("p", { class: "lead" }, emailCode ? leadCode : lead)),
    h("div", { class: "signactions" }, ...actions, err,
      emailCode ? h("p", { class: "signlegal" }, t("Dengan log masuk, anda bersetuju dengan "), h("a", { href: "/terma", target: "_blank", rel: "noopener" }, t("Terma")), t(" dan "), h("a", { href: "/privasi", target: "_blank", rel: "noopener" }, t("Notis Privasi")), ".") : null),
    h("img", { class: "credit", src: "/brand/credit-dark.png", alt: t("Kad oleh warkah") }));
}

const messages = {
  request: { retry_later: t("Kod baru sahaja dihantar. Tunggu seminit, kemudian cuba lagi."), rate_limited: t("Terlalu banyak percubaan. Cuba lagi sebentar."), invalid_email: t("Sila masukkan e-mel yang sah.") },
  verify: { invalid_code: t("Kod tidak sah atau sudah tamat. Minta kod baharu."), too_many_attempts: t("Terlalu banyak percubaan. Minta kod baharu."), rate_limited: t("Terlalu banyak percubaan. Cuba lagi sebentar.") }
};

function codeForm({ request, verify }, onDone, fail, clear) {
  const email = h("input", { class: "signinput", type: "email", inputmode: "email", autocomplete: "email", placeholder: t("E-mel anda"), "aria-label": t("E-mel") });
  const code = h("input", { class: "signinput", type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "6", placeholder: t("Kod 6 digit"), "aria-label": t("Kod 6 digit") });
  const send = h("button", { class: "btn cream", type: "button" }, t("Hantar kod ke e-mel"));
  const confirm = h("button", { class: "btn cream", type: "button" }, t("Log masuk"));
  const back = h("button", { class: "linkbtn", type: "button" }, t("Tukar e-mel atau minta kod baharu"));
  const hint = h("p", { class: "signhint" });
  const step1 = h("div", { class: "signstep" }, email, send);
  const step2 = h("div", { class: "signstep", hidden: true }, hint, code, confirm, back);

  const busy = (btn, on, label) => { btn.disabled = on; btn.textContent = on ? t("Sebentar…") : label; };
  send.addEventListener("click", async () => {
    clear();
    const to = email.value.trim();
    if (!to) { fail(messages.request.invalid_email); return; }
    busy(send, true, "");
    try {
      await request(to);
      hint.textContent = t("Kod telah dihantar ke {to}. Semak peti masuk anda (dan folder spam).", { to });
      step1.hidden = true; step2.hidden = false; code.value = ""; code.focus();
    } catch (e) { console.error(e); fail(messages.request[e.code] || t("Kod tidak dapat dihantar. Cuba lagi.")); }
    busy(send, false, t("Hantar kod ke e-mel"));
  });
  confirm.addEventListener("click", async () => {
    clear();
    busy(confirm, true, "");
    try { await verify(email.value.trim(), code.value.trim()); await onDone(); return; } catch (e) { console.error(e); fail(messages.verify[e.code] || t("Log masuk gagal. Cuba lagi.")); }
    busy(confirm, false, t("Log masuk"));
  });
  back.addEventListener("click", () => { clear(); step2.hidden = true; step1.hidden = false; email.focus(); });
  return [step1, step2];
}
