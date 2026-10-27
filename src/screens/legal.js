import { h } from "../lib/dom.js";
import { getLang, t } from "../lib/i18n.js";
import { LEGAL, LEGAL_UPDATED_LABEL } from "../lib/legal-content.js";
import { setPageMeta } from "../lib/site.js";
import { siteFooter, siteHeader } from "./marketing.js";

// /privasi (privacy notice) and /terma (terms of service): the text lives in src/lib/legal-content.js in both languages; the BM | EN
// switch in the top bar chooses. They share the public site's header and footer.
function legalPage(ctx, kind) {
  const lang = getLang() === "en" ? "en" : "ms";
  const doc = LEGAL[kind][lang];
  const other = kind === "privacy" ? "/terma" : "/privasi";
  setPageMeta(`${doc.title}: Warkah Kenang`, doc.intro.slice(0, 160));
  return h("div", { class: "site-page" },
    siteHeader(ctx, kind),
    h("main", { class: "site-sec legal" }, h("div", { class: "site-wrap legal-wrap" },
      h("h1", {}, doc.title),
      h("p", { class: "legal-date" }, `${t("Dikemas kini")}: ${LEGAL_UPDATED_LABEL[lang]}`),
      h("p", { class: "legal-intro" }, doc.intro),
      ...doc.sections.map((s) => h("section", { id: s.id },
        s.h ? h("h2", {}, s.h) : null,
        ...(s.p || []).map((text) => h("p", {}, text)),
        s.ul ? h("ul", {}, s.ul.map((item) => h("li", {}, item))) : null)),
      h("p", { class: "legal-other" }, h("a", { href: other, onclick: (e) => { e.preventDefault(); ctx.go(other); } }, kind === "privacy" ? t("Baca Terma Perkhidmatan") : t("Baca Notis Privasi"))))),
    siteFooter(ctx));
}

export const privacyPage = (ctx) => legalPage(ctx, "privacy");
export const termsPage = (ctx) => legalPage(ctx, "terms");
