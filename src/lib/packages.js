import { PACKAGES } from "../../shared/packages.ts";
// App names, prices and default features come from the same definitions as the API.
// The id "foto" stays as it is (existing events store it); only the name people see changed.
export const PACKAGE_INFO = Object.fromEntries(["foto"].map((id) => {
  const p = PACKAGES[id];
  return [id, { name: p.label, price: p.priceSen == null ? "" : `RM${p.priceSen / 100}`, blurb: "Satu majlis, semua ciri", days: p.accessDays }];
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
// Studio has no enforced API free allowance. Retain legacy packages, sell only
// the supported paid product.
export const studioPackageAllowed = (next, current) => next === current || (next !== "preview" && Boolean(PACKAGES[next]?.availableForSale));
