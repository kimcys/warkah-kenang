import { PACKAGES, PACKAGE_RANK } from "../../shared/packages.ts";

// Public facts come from the same definitions as billing. Personalized offers still come
// from GET /api/billing/weddings/:id. Reference prices below are shared display metadata.
export const ALL_PRICING = Object.values(PACKAGES).map((p) => ({
  id: p.id, name: p.label, priceRM: p.priceSen === null ? null : p.priceSen / 100,
  availableForSale: p.availableForSale, compareAtRM: p.compareAtPriceSen == null ? null : p.compareAtPriceSen / 100,
  events: p.eventSlots, memoryCap: p.memoryCap, photoCap: p.photoCap, voiceS: p.voiceMaxS, videoS: p.videoMaxS,
  days: p.accessDays, frames: p.framesCap, ...p.flags
}));
export const PRICING = ALL_PRICING.filter(p => p.availableForSale);
export const FREE_PLAN = PRICING.find((p) => p.id === "preview");
export const PAID_PLANS = PRICING.filter((p) => p.id !== "preview");

/** Public example only: valid upgrades match billing.quote; other moves are not offers. */
export function upgradePriceRM(from, to) {
  const current = PACKAGES[from], target = PACKAGES[to];
  if (!current || !target || !target.availableForSale || target.priceSen == null || target.priceSen <= 0 || PACKAGE_RANK[to] <= PACKAGE_RANK[from]) return null;
  return (target.priceSen - (current.priceSen ?? 0)) / 100;
}
