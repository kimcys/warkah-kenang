import { describe, expect, it } from "vitest";
import { PACKAGES } from "../../shared/packages";
import EN from "../../src/lib/i18n-en.js";
import marketingSource from "../../src/screens/marketing.js?raw";
import { PRICING, upgradePriceRM } from "../../src/lib/pricing.js";

describe("the public pricing page", () => {
  it("shows the numbers the API sells at", () => {
    for (const p of PRICING) {
      const def = PACKAGES[p.id as keyof typeof PACKAGES];
      expect(p.name, p.id).toBe(def.label);
      expect(p.priceRM * 100, p.id).toBe(def.priceSen);
      expect(p).toMatchObject({ events: def.eventSlots, frames: def.framesCap, photoCap: def.photoCap, voiceS: def.voiceMaxS, videoS: def.videoMaxS, days: def.accessDays });
      expect(p).toMatchObject({ boomerang: def.flags.boomerang, strip3: def.flags.strip3, zip: def.flags.zip, reel: def.flags.reel });
    }
    expect(PRICING.map((p) => p.id)).toEqual(Object.keys(PACKAGES));
  });

  it("says an upgrade pays the difference", () => {
    expect(upgradePriceRM("foto", "penuh")).toBe(70);
    expect(upgradePriceRM("preview", "foto")).toBe(79);
  });

  it("has an English line for every text on the public pages", () => {
    const src = marketingSource as string;
    const missing = [...src.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).filter((k) => k.length > 1 && !(k in EN));
    expect(missing).toEqual([]);
  });
});
