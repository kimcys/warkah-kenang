import "../styles/guides.css";
import { h } from "../lib/dom.js";
import { guideArticle, guideIndex, inLang, wishesTool } from "../lib/guides-kit.js";
import { GUIDES, MASCOT, WISH_SETS } from "../lib/guides-content.js";
import { guideSeo, guidesIndexSeo } from "../lib/seo-site.js";
import { siteFooter, siteHeader } from "./marketing.js";
import { t } from "../lib/i18n.js";

// /panduan and /panduan/<slug>: Warkah Kenang's guides and tools (the content: src/lib/guides-content.js; the layout and the tools:
// src/lib/guides-kit.js, shared with Warkah Kad). Returns null for an address that is not one of them.
const TOOLS = { wishes: () => wishesTool({ sets: WISH_SETS }) };

function frame(ctx, main) {
  const header = siteHeader(ctx, "panduan"), footer = siteFooter(ctx);
  const page = h("div", { class: "site-page wk-market wk-ui wk-clean" }, header, h("main", { id: "main" }, main), footer);
  page.cleanup = () => { header.cleanup?.(); footer.cleanup?.(); };
  return page;
}

export function guidesPage(ctx, slug) {
  if (!slug) {
    guidesIndexSeo(GUIDES, t);
    return frame(ctx, guideIndex({ go: ctx.go, items: GUIDES, mascot: MASCOT }));
  }
  const item = GUIDES.find((g) => g.slug === slug);
  if (!item) return null;
  guideSeo(item, inLang(item));
  const related = GUIDES.filter((g) => g !== item).slice(0, 3);
  return frame(ctx, guideArticle({ go: ctx.go, item, tools: TOOLS, related }));
}
