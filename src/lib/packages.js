import { PACKAGES } from "../../shared/packages.ts";
// App names, prices and default features come from the same definitions as the API.
// The ids "foto" and "penuh" stay as they are (existing events store them); only the names people see changed.
export const PACKAGE_INFO = Object.fromEntries(["foto", "penuh"].map((id) => {
  const p = PACKAGES[id];
  return [id, { name: p.label, price: p.priceSen == null ? "" : `RM${p.priceSen / 100}`, blurb: id === "foto" ? "Satu majlis, semua ciri" : "Dua majlis, semua ciri", days: p.accessDays }];
}));

/** Defaults for legacy events; API entitlement flags and explicit event overrides take precedence. */
export function packageFeatures(event) {
  const flags = PACKAGES[event.package]?.flags || PACKAGES.preview.flags;
  const overrides = event.features || {};
  return { ...flags, boomerang: overrides.video === false ? false : flags.boomerang || overrides.video === true, ...overrides };
}

// Names for every package id, including the free tier, which exists only in the new API.
const NAMES = Object.fromEntries(Object.values(PACKAGES).map((p) => [p.id, p.label]));
export const packageName = (id) => NAMES[id] || NAMES.foto;
