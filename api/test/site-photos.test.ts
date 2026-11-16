import { describe, expect, it } from "vitest";
import manifest from "../../src/lib/site-photos.json";
import EN from "../../src/lib/i18n-en.js";

describe("the website's photo list", () => {
  const slots = Object.entries(manifest as Record<string, { alt: string; sizes: { w: number; h: number; file: string; bytes: number }[] }>);
  it("has every slot the home page uses", () => {
    for (const slot of ["letter", "print", "tv", "strip1", "strip2", "strip3", "strip4", "bw-steps", "cake", "hands-close", "hands-stage", "park-sitting", "park-standing", "pelamin-wide", "sofa-kiss", "sofa-wide", "standing"]) expect(Object.keys(manifest), slot).toContain(slot);
  });
  it("names each file with a content hash, as a small webp the Worker will serve", () => {
    for (const [slot, m] of slots) {
      expect(m.sizes.length, slot).toBeGreaterThanOrEqual(2);
      for (const s of m.sizes) {
        expect(s.file, slot).toMatch(/^[a-z0-9-]+\.[0-9a-f]{10}\.\d+\.webp$/);
        expect(s.bytes, `${slot} ${s.w}`).toBeLessThan(720 * 1024); // even the 1920 px copy for a big screen stays modest
      }
      // A phone fetches the smallest copy (the img has a srcset), so that is the one that has to be light for mobile data.
      const smallest = m.sizes.reduce((a, b) => (b.w < a.w ? b : a));
      expect(smallest.bytes, `${slot} smallest (${smallest.w})`).toBeLessThan(180 * 1024);
    }
  });
  it("has alt text in Malay and in English for every photo", () => {
    for (const [slot, m] of slots) {
      expect(m.alt.length, slot).toBeGreaterThan(10);
      expect((EN as Record<string, string>)[m.alt], `${slot}: English alt text`).toBeTruthy();
    }
  });
});
