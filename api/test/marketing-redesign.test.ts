import { describe, expect, it } from "vitest";
import { billingPlan, offerPrice, upgradeRequestMessage } from "../../src/lib/billing-view.js";
import { PRICING } from "../../src/lib/pricing.js";
import { offersFor } from "../src/lib/billing";
import EN from "../../src/lib/i18n-en.js";
import { setLang } from "../../src/lib/i18n.js";
import { offerLines } from "../../src/lib/billing-view.js";
import home from "../../src/screens/home-v2.js?raw";
import marketing from "../../src/screens/marketing.js?raw";
import experience from "../../src/lib/marketing-experience.js?raw";
import billing from "../../src/screens/billing.js?raw";

describe("marketing and upgrade source of truth", () => {
  it("preserves explicit API overrides and null caps without mutating either source", () => {
    const base = PRICING[0], override = { eventSlots: 2, memoryCap: null, accessDays: 20, flags: { video: false } };
    const adapted = billingPlan(override, base);
    expect(adapted).toMatchObject({ events: 2, memoryCap: null, days: 20, video: false, voiceS: base.voiceS });
    expect(base.memoryCap).toBe(3); expect(override).not.toHaveProperty("days");
    expect(billingPlan({}, base)).toEqual(base);
  });
  it("adapts every actual offer while preserving exact helper messages and API amount", () => {
    for (const current of PRICING) for (const offer of offersFor(current.id)) {
      const plan = billingPlan(offer, PRICING.find(p => p.id === offer.package));
      expect(plan).toMatchObject({ events: offer.eventSlots, days: offer.accessDays, photoCap: offer.photoCap, videoS: offer.videoMaxSeconds });
      const text = upgradeRequestMessage({ names: "林美玲 & Faris", offer, weddingId: "owned-id", eventSlug: "owned-event", origin: "http://localhost:5186" });
      expect(text).toContain(`(${offerPrice(offer).pay}${offerPrice(offer).isDifference ? ", beza harga" : ""})`);
      expect(text.endsWith("Pautan majlis: http://localhost:5186/owned-event\nID: owned-id")).toBe(true);
      expect(upgradeRequestMessage({ names: "Couple", eventSlug: undefined, offer, weddingId: "owned-id", origin: "http://localhost:5186" })).not.toContain("Pautan majlis:");
    }
  });
  it("translates feature labels at render time rather than module import", () => {
    setLang("en"); expect(offerLines(offersFor("preview")[0]).join(" ")).toContain("Photo Strips"); setLang("ms");
    expect(offerLines(offersFor("preview")[0]).join(" ")).toContain("Photo Strip 1 hingga 6 gambar");
  });
  it("includes English copy for all new page and sample text", () => {
    const missing = [...`${home}\n${marketing}\n${experience}\n${billing}`.matchAll(/\bt\("((?:[^"\\]|\\.)*)"/g)].map(m => m[1]).filter(k => k.length > 1 && !(k in EN));
    expect(missing).toEqual([]);
    for (const k of ["Main ilustrasi", "Henti ilustrasi", "Apa yang berubah"]) expect(EN).toHaveProperty(k);
  });
});
