import { reducedMotion } from "../lib/motion.js";
import { h, icon } from "../lib/dom.js";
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
  // the headings get a small icon each (the wording itself is unchanged), and a list at the top jumps to a section
  const ICONS = kind === "privacy" ? ["user", "photo", "check", "eye", "share", "link", "clock", "lock", "edit", "heart", "undo"] : ["seal", "user", "check", "photo", "whatsapp", "undo", "clock", "lock", "eye", "hide", "close", "place", "whatsapp"];
  const ico = (i) => ICONS[i % ICONS.length];
  const numbered = doc.sections.map((s, i) => ({ s, i })).filter(({ s }) => s.h);
  const header = siteHeader(ctx, kind);
  const page = h("div", { class: "site-page wk-market wk-ui" },
    header,
    h("main", { class: "site-sec legal" }, h("div", { class: "site-wrap legal-wrap" },
      h("article", { class: "legal-paper" },
        h("img", { class: "legal-seal", src: "/brand/seal.webp", alt: "", width: 72, height: 72 }),
        h("h1", {}, doc.title),
        h("p", { class: "legal-date" }, `${t("Dikemas kini")}: ${LEGAL_UPDATED_LABEL[lang]}`),
        h("p", { class: "legal-intro" }, doc.intro),
        numbered.length > 2 ? h("nav", { class: "legal-toc", "aria-label": t("Kandungan") }, h("ol", {}, numbered.map(({ s, i }) => h("li", {}, h("a", { href: `#${s.id}`, onclick: (e) => { e.preventDefault(); document.getElementById(s.id)?.scrollIntoView({ behavior: reducedMotion() ? "auto" : "smooth", block: "start" }); } }, icon(ico(i)), h("span", {}, s.h)))))) : null,
        ...doc.sections.map((s, i) => h("section", { id: s.id },
          s.h ? h("h2", {}, icon(ico(i)), s.h) : null,
          ...(s.p || []).map((text) => h("p", {}, text)),
          s.ul ? h("ul", {}, s.ul.map((item) => h("li", {}, item))) : null)),
        h("p", { class: "legal-other" }, h("a", { href: other, onclick: (e) => { e.preventDefault(); ctx.go(other); } }, kind === "privacy" ? t("Baca Terma Perkhidmatan") : t("Baca Notis Privasi")))))),
    siteFooter(ctx));
  page.cleanup = () => header.cleanup?.();
  return page;
}

export const privacyPage = (ctx) => legalPage(ctx, "privacy");
export const termsPage = (ctx) => legalPage(ctx, "terms");
