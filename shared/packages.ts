// Package definitions. Server code reads these; entitlements rows are copied from them when a package is granted.
// Internal ids stay "preview" | "foto" | "penuh" because existing events and orders refer to them; only `label` is shown to people.
// accessDays is PER EVENT: each event is open for that many days after its own date, so two events months apart do not share one window.
// TO TUNE BEFORE LAUNCH: the preview limits (photoCap, voiceMaxS, accessDays).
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
const video: PackageFlags = { ...none, video: true };
// the mid package adds the 3-photo strip to video; boomerang, the ZIP and the highlight reel stay with the top package
const mid: PackageFlags = { ...video, strip3: true };
const all: PackageFlags = { zip: true, strip3: true, video: true, reel: true, boomerang: true };

export const PACKAGES: Record<PackageId, PackageDef> = {
  preview: { id: "preview", label: "Kenang Percuma", priceSen: 0, eventSlots: 1, photoCap: 10, videoMaxS: 0, voiceMaxS: 15, framesCap: 1, accessDays: 3, flags: none },
  foto: { id: "foto", label: "Kenang Warkah", priceSen: 7900, eventSlots: 1, photoCap: null, videoMaxS: 15, voiceMaxS: 60, framesCap: null, accessDays: 14, flags: mid },
  penuh: { id: "penuh", label: "Kenang Warkah Penuh", priceSen: 14900, eventSlots: 2, photoCap: null, videoMaxS: 15, voiceMaxS: 60, framesCap: null, accessDays: 14, flags: all }
};

export const isPackageId = (v: string): v is PackageId => v in PACKAGES;

/** Higher is better. A payment can only move a wedding up this ladder, never down. */
export const PACKAGE_RANK: Record<PackageId, number> = { preview: 0, foto: 1, penuh: 2 };
