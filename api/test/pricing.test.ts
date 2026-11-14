import { describe, expect, it } from "vitest";
import { PACKAGES } from "../../shared/packages";
import EN from "../../src/lib/i18n-en.js";
import marketingSource from "../../src/screens/marketing.js?raw";
import homeSource from "../../src/screens/home-v2.js?raw";
import { PAID_PLANS, FREE_PLAN, PRICING, upgradePriceRM } from "../../src/lib/pricing.js";

describe("the public pricing page", () => {
  it("shows the numbers the API sells at", () => {
    for (const p of PRICING) {
      const def = PACKAGES[p.id as keyof typeof PACKAGES];
      expect(p.name, p.id).toBe(def.label);
      expect(p.priceRM === null ? null : p.priceRM * 100, p.id).toBe(def.priceSen);
      expect(p).toMatchObject({ events: def.eventSlots, frames: def.framesCap, photoCap: def.photoCap, voiceS: def.voiceMaxS, videoS: def.videoMaxS, days: def.accessDays });
      expect(p).toMatchObject({ boomerang: def.flags.boomerang, strip3: def.flags.strip3, zip: def.flags.zip, reel: def.flags.reel });
    }
    expect(PRICING.map((p) => p.id)).toEqual(["preview","foto"]);
  });

  it("says an upgrade pays the difference", () => {
    expect(upgradePriceRM("foto", "penuh")).toBeNull();
    expect(upgradePriceRM("preview", "foto")).toBe(79);
  });

  it("has an English line for every text on the public pages", () => {
    const src = `${marketingSource}\n${homeSource}`;
    const missing = [...src.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).filter((k) => k.length > 1 && !(k in EN));
    expect(missing).toEqual([]);
  });
});


import { quote, offersFor } from "../src/lib/billing";
import { packageFeatures, PACKAGE_INFO } from "../../src/lib/packages.js";

describe("consistent public package claims", () => {
  it("both paid plans have identical feature limits and differ in event count and price", () => {
    const limits = (p: typeof PAID_PLANS[number]) => ({ photoCap: p.photoCap, voiceS: p.voiceS, videoS: p.videoS, days: p.days, frames: p.frames, video: p.video, zip: p.zip, reel: p.reel, strip3: p.strip3, boomerang: p.boomerang });
    expect(PAID_PLANS.map((p) => p.events)).toEqual([1]);
    expect(PAID_PLANS[0].compareAtRM).toBe(99);
    expect(limits(PAID_PLANS[0])).toMatchObject({voiceS:60,videoS:15,days:14,zip:true});
    expect(FREE_PLAN).toMatchObject({ events: 1, memoryCap: 3, photoCap: null, voiceS: 60, videoS: 15, days: 3, frames: null, zip: true, reel: true, boomerang: true, strip3: true });
    expect(PRICING.every((p) => !("listRM" in p))).toBe(true);
  });

  it("uses only upgrade differences supported by billing and its offers", () => {
    for (const from of PRICING) for (const to of PRICING) {
      const result = quote(from.id, to.id);
      expect(upgradePriceRM(from.id, to.id)).toBe(result.ok ? result.amountSen / 100 : null);
    }
    for (const p of PRICING) for (const offer of offersFor(p.id)) expect(upgradePriceRM(p.id, offer.package)).toBe(offer.amountSen / 100);
    expect(upgradePriceRM("missing", "foto")).toBeNull();
  });

  it("allows the shared paid features in legacy defaults while preserving event entitlement overrides", () => {
    for (const id of ["foto", "penuh"] as const) {
      expect(packageFeatures({ package: id })).toMatchObject(PACKAGES[id].flags);
      expect(PACKAGE_INFO[id]).toMatchObject({ name: PACKAGES[id].label, price: `RM${PACKAGES[id].priceSen! / 100}`, days: PACKAGES[id].accessDays });
    }
    expect(packageFeatures({ package: "preview" })).toMatchObject(PACKAGES.preview.flags);
    expect(packageFeatures({ package: "foto", features: { zip: false, reel: false, video: false } })).toMatchObject({ zip: false, reel: false, video: false, boomerang: false });
    expect(packageFeatures({ package: "foto", features: { video: false, boomerang: true } }).boomerang).toBe(true);
    expect(packageFeatures({ package: "foto", features: PACKAGES.preview.flags })).toMatchObject(PACKAGES.preview.flags);
  });
});
