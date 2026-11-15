import { describe, expect, it } from "vitest";
import { PACKAGES } from "../../shared/packages";
import { isValidSlug } from "../../shared/slugs";
import EN from "../../src/lib/i18n-en.js";
import { LEGAL, LEGAL_UPDATED, LEGAL_UPDATED_LABEL } from "../../src/lib/legal-content.js";
import legalSource from "../../src/screens/legal.js?raw";
import marketingSource from "../../src/screens/marketing.js?raw";

type Section = { id: string; h: string; p?: string[]; ul?: string[] };
const docs = (kind: "privacy" | "terms") => ({ ms: LEGAL[kind].ms as { title: string; intro: string; sections: Section[] }, en: LEGAL[kind].en as { title: string; intro: string; sections: Section[] } });
const allText = (d: { intro: string; sections: Section[] }) => [d.intro, ...d.sections.flatMap((s) => [s.h, ...(s.p ?? []), ...(s.ul ?? [])])].join("\n");

describe.each(["privacy", "terms"] as const)("%s text", (kind) => {
  const { ms, en } = docs(kind);
  it("has the same sections in Malay and English, none empty", () => {
    expect(en.sections.map((s) => s.id)).toEqual(ms.sections.map((s) => s.id));
    for (const d of [ms, en]) for (const s of d.sections) {
      expect(s.p?.length || s.ul?.length, `${kind}/${s.id}`).toBeGreaterThan(0);
      for (const text of [...(s.p ?? []), ...(s.ul ?? [])]) expect(text.trim().length).toBeGreaterThan(10);
    }
    expect(en.sections.map((s) => (s.p?.length ?? 0) + (s.ul?.length ?? 0))).toEqual(ms.sections.map((s) => (s.p?.length ?? 0) + (s.ul?.length ?? 0)));
  });
  it("tells people how to reach us", () => {
    expect(allText(ms)).toMatch(/hello@warkah\.com\.my/);
    expect(allText(en)).toMatch(/hello@warkah\.com\.my/);
  });
});

describe("what the legal text says matches the product", () => {
  it("states the real package prices and wall periods", () => {
    for (const lang of ["ms", "en"] as const) {
      const terms = allText(docs("terms")[lang]);
      expect(terms).toContain(`RM${PACKAGES.foto.priceSen! / 100}`);
      expect(terms).toContain(`RM${PACKAGES.foto.compareAtPriceSen! / 100}`);
      expect(terms).toContain(`${PACKAGES.preview.accessDays} `);
      expect(terms).toContain(`${PACKAGES.foto.accessDays} `);
      expect(PACKAGES.foto.accessDays).toBe(PACKAGES.penuh.accessDays); // the text gives one number for both paid packages
      expect(allText(docs("privacy")[lang])).toContain(`${PACKAGES.foto.accessDays} `);
    }
  });
  it("has a date, the owner can see which is current", () => {
    expect(LEGAL_UPDATED).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(LEGAL_UPDATED_LABEL.ms).toBeTruthy();
    expect(LEGAL_UPDATED_LABEL.en).toBeTruthy();
  });
  it("reserves the addresses of the two pages", () => {
    expect(isValidSlug("privasi")).toBe(false);
    expect(isValidSlug("terma")).toBe(false);
  });
  it("has an English line for every interface text on the legal screens and the footer", () => {
    const missing = [...(legalSource as string).matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g), ...(marketingSource as string).matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)]
      .map((m) => m[1]).filter((k) => k.length > 1 && !(k in EN));
    expect(missing).toEqual([]);
  });
});
