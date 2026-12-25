import BUSINESS from "../../shared/business.json";
import { PRICING } from "./pricing.js";
import { seo, faqData } from "./seo.js";

// Warkah Kenang's facts for search engines: who runs it, what it sells and for how much. The address is always the live one, so a
// staging copy or a laptop never claims to be the canonical page. The organisation is the same one Warkah Kad names (same @id).
export const SITE = { origin: BUSINESS.origin, name: "Warkah Kenang", image: "/brand/share.png" };

const ORG = {
  "@type": "Organization", "@id": "https://warkah.com.my/#org", name: "Warkah", legalName: BUSINESS.name,
  url: "https://warkah.com.my/", logo: SITE.origin + "/brand/primary.png", email: BUSINESS.email,
  address: { "@type": "PostalAddress", addressLocality: "Cyberjaya", addressRegion: "Selangor", addressCountry: "MY" },
  sameAs: BUSINESS.social.map((s) => s.url)
};
const WEBSITE = { "@type": "WebSite", "@id": SITE.origin + "/#site", url: SITE.origin + "/", name: SITE.name, inLanguage: "ms-MY", publisher: { "@id": ORG["@id"] } };
const prices = PRICING.map((p) => p.priceRM).filter((n) => n != null);
const APP = {
  "@type": "WebApplication", "@id": SITE.origin + "/#app", name: "Warkah Kenang", url: SITE.origin + "/",
  applicationCategory: "LifestyleApplication", operatingSystem: "Web", inLanguage: "ms-MY", provider: { "@id": ORG["@id"] },
  description: "Buku tetamu digital dan dinding kenangan majlis: tetamu imbas kod QR dan hantar gambar, video, ucapan dan nota suara tanpa aplikasi.",
  offers: { "@type": "AggregateOffer", priceCurrency: "MYR", lowPrice: Math.min(...prices), highPrice: Math.max(...prices), offerCount: PRICING.length,
    offers: PRICING.map((p) => ({ "@type": "Offer", name: p.name, price: p.priceRM, priceCurrency: "MYR",
      description: p.priceRM ? `Sekali bayar untuk satu majlis, dinding dibuka ${p.days} hari.` : `Satu majlis, ${p.days} hari.` })) }
};
const short = (text) => (text.length > 158 ? text.slice(0, 157).replace(/\s+\S*$/, "") + "…" : text);
const faqOn = (root) => (root ? faqData(root.querySelectorAll(".fq-item"), ".fq-q", ".fq-body") : null);

/** The home page; `root` holds its FAQ. */
export function homeSeo(root, t) {
  seo(SITE, {
    path: "/",
    title: t("Buku Tetamu Digital & Dinding Kenangan QR · Warkah Kenang"),
    description: t("Buku tetamu digital untuk majlis kahwin dan acara: tetamu imbas kod QR, hantar gambar, video, ucapan dan nota suara tanpa aplikasi. Mula percuma."),
    data: [ORG, WEBSITE, APP, faqOn(root)].filter(Boolean)
  });
}

/** The pricing page; `root` holds its FAQ. */
export function pricingSeo(root, t, price) {
  seo(SITE, {
    path: "/harga",
    title: t("Harga Buku Tetamu Digital · Warkah Kenang"),
    description: t("Percuma atau Warkah Premium RM{price}, sekali bayar untuk satu majlis. Cuba demo tanpa pendaftaran.", { price }),
    data: [ORG, WEBSITE, APP, faqOn(root)].filter(Boolean)
  });
}

/** A policy page (/privasi, /terma, /terma/bayaran-balik, /help). */
export function policySeo(path, title, intro) {
  seo(SITE, { path, title: `${title} · Warkah Kenang`, description: short(intro), data: [ORG, WEBSITE,
    { "@type": "WebPage", "@id": SITE.origin + path, url: SITE.origin + path, name: title, inLanguage: "ms-MY", isPartOf: { "@id": WEBSITE["@id"] } }] });
}

const crumbs = (...items) => ({ "@type": "BreadcrumbList", itemListElement: items.map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE.origin + path })) });

/** /panduan: the list of guides and tools. */
export function guidesIndexSeo(guides, t = (s) => s) {
  const path = "/panduan";
  seo(SITE, { path, title: t("Panduan & Alat Buku Tetamu Digital · Warkah Kenang"),
    description: t("Alat percuma dan panduan ringkas untuk majlis: idea ucapan tetamu, cara kumpul gambar tetamu, di mana letak kod QR dan 30 ucapan perkahwinan."),
    data: [ORG, WEBSITE, { "@type": "CollectionPage", "@id": SITE.origin + path, url: SITE.origin + path, name: "Panduan & alat", inLanguage: "ms-MY", isPartOf: { "@id": WEBSITE["@id"] },
      hasPart: guides.map((g) => ({ "@type": g.tool ? "WebPage" : "Article", name: g.ms.title, url: `${SITE.origin}${path}/${g.slug}` })) },
      crumbs(["Warkah Kenang", "/"], ["Panduan & alat", path])] });
}

/** One guide or tool under /panduan; `d` is its text in the language on screen. */
export function guideSeo(item, d) {
  const path = `/panduan/${item.slug}`, url = SITE.origin + path;
  const page = item.tool
    ? { "@type": "WebPage", "@id": url, url, name: d.title, description: d.description, inLanguage: "ms-MY", isPartOf: { "@id": WEBSITE["@id"] } }
    : { "@type": "Article", "@id": url, url, headline: d.title, description: d.description, inLanguage: "ms-MY", image: new URL(item.pic, SITE.origin).href,
      author: { "@id": ORG["@id"] }, publisher: { "@id": ORG["@id"] }, mainEntityOfPage: url, isPartOf: { "@id": WEBSITE["@id"] } };
  seo(SITE, { path, title: `${d.title} · Warkah Kenang`, description: d.description, data: [ORG, WEBSITE, page, crumbs(["Warkah Kenang", "/"], ["Panduan & alat", "/panduan"], [d.title, path])] });
}
