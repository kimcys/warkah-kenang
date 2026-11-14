// Package definitions. Server code reads these; entitlements rows are copied from them when a package is granted.
// Internal ids stay "preview" | "foto" | "penuh" because existing events and orders refer to them; only `label` is shown to people.
// accessDays is PER EVENT: each event is open for that many days after its own date, so two events months apart do not share one window.
// The free event has every feature, with one shared allowance across all memory types.
export type PackageId = "preview" | "foto" | "penuh";

export interface PackageFlags {
  zip: boolean;
  strip3: boolean;
  video: boolean;
  reel: boolean;
  boomerang: boolean;
}

export interface PackageDef {
  id: PackageId;
  label: string;
  /** Sen (RM x 100). null = cannot be bought yet. */
  priceSen: number | null;
  /** Availability for new sales only; never invalidates existing orders/entitlements. */
  availableForSale: boolean;
  /** Display reference price, never used to quote or fulfill a payment. */
  compareAtPriceSen: number | null;
  eventSlots: number;
  /** null = unlimited */
  photoCap: number | null;
  /** Total retained memories per event, including pending, hidden, private and couple uploads. null = no package cap. */
  memoryCap: number | null;
  videoMaxS: number;
  voiceMaxS: number;
  framesCap: number | null;
  accessDays: number;
  flags: PackageFlags;
}

// Current plans and historical purchases retain the same supported feature flags.
const all: PackageFlags = { zip: true, strip3: true, video: true, reel: true, boomerang: true };

export const PACKAGES: Record<PackageId, PackageDef> = {
  preview: { id: "preview", label: "Percuma", priceSen: 0, availableForSale: true, compareAtPriceSen: null, eventSlots: 1, photoCap: null, memoryCap: 3, videoMaxS: 15, voiceMaxS: 60, framesCap: null, accessDays: 3, flags: all },
  foto: { id: "foto", label: "Warkah Premium", priceSen: 7900, availableForSale: true, compareAtPriceSen: 9900, eventSlots: 1, photoCap: null, memoryCap: null, videoMaxS: 15, voiceMaxS: 60, framesCap: null, accessDays: 14, flags: all },
  penuh: { id: "penuh", label: "Warkah Dua Majlis", priceSen: 14900, availableForSale: false, compareAtPriceSen: null, eventSlots: 2, photoCap: null, memoryCap: null, videoMaxS: 15, voiceMaxS: 60, framesCap: null, accessDays: 14, flags: all }
};

export const isPackageId = (v: string): v is PackageId => v in PACKAGES;

/** Higher is better. A payment can only move a wedding up this ladder, never down. */
export const PACKAGE_RANK: Record<PackageId, number> = { preview: 0, foto: 1, penuh: 2 };

/** Derived from the package id so an old free entitlement cannot bypass the shared allowance. */
export const memoryCapFor = (id: string): number | null => isPackageId(id) ? PACKAGES[id].memoryCap : null;
