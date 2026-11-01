// What the public pricing page shows. Keep in step with shared/packages.ts (the API's source of truth); a test checks they match.
// priceRM is what is charged (and must match the API); listRM is the regular price shown struck through next to the launch price (null = no strike-through).
// Only the numbers live here. The words are written in src/screens/marketing.js so they can be translated.
export const PRICING = [
  { id: "preview", name: "Kenang Percuma", priceRM: 0, listRM: null, events: 1, photoCap: 10, voiceS: 15, videoS: 0, days: 3, frames: 1, boomerang: false, strip3: false, zip: false, reel: false },
  { id: "foto", name: "Warkah Satu Majlis", priceRM: 79, listRM: 89, events: 1, photoCap: null, voiceS: 60, videoS: 15, days: 14, frames: null, boomerang: true, strip3: true, zip: true, reel: true },
  { id: "penuh", name: "Warkah Dua Majlis", priceRM: 149, listRM: 169, events: 2, photoCap: null, voiceS: 60, videoS: 15, days: 14, frames: null, boomerang: true, strip3: true, zip: true, reel: true }
];

/** The wedding-wide cost of moving up: an upgrade pays the difference, so Satu Majlis to Dua Majlis is RM70. */
export const upgradePriceRM = (from, to) => Math.max(0, PRICING.find((p) => p.id === to).priceRM - PRICING.find((p) => p.id === from).priceRM);
