// Package definitions. Server code reads these; entitlements rows are copied from them when a package is granted.
// DEFAULTS TO TUNE BEFORE LAUNCH: preview limits, event slots, and the Penuh price (null = not for sale yet).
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
  eventSlots: number;
  /** null = unlimited */
  photoCap: number | null;
  videoMaxS: number;
  voiceMaxS: number;
  framesCap: number | null;
  accessDays: number;
  flags: PackageFlags;
}

const none: PackageFlags = { zip: false, strip3: false, video: false, reel: false, boomerang: false };
const all: PackageFlags = { zip: true, strip3: true, video: true, reel: true, boomerang: true };

export const PACKAGES: Record<PackageId, PackageDef> = {
  preview: { id: "preview", label: "Preview", priceSen: 0, eventSlots: 1, photoCap: 10, videoMaxS: 0, voiceMaxS: 15, framesCap: 1, accessDays: 3, flags: none },
  foto: { id: "foto", label: "Kenang Foto", priceSen: 7900, eventSlots: 1, photoCap: null, videoMaxS: 0, voiceMaxS: 60, framesCap: null, accessDays: 14, flags: none },
  penuh: { id: "penuh", label: "Kenang Penuh", priceSen: null, eventSlots: 2, photoCap: null, videoMaxS: 15, voiceMaxS: 60, framesCap: null, accessDays: 30, flags: all }
};

export const isPackageId = (v: string): v is PackageId => v in PACKAGES;

/** Higher is better. A payment can only move a wedding up this ladder, never down. */
export const PACKAGE_RANK: Record<PackageId, number> = { preview: 0, foto: 1, penuh: 2 };
