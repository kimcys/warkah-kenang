// A demo photo collection is a local presentation context, not another server event.
export const DEMO_SLUG = "demo";
export const DEFAULT_DEMO_VARIANT = "suit-dress";
export const DEMO_VARIANTS = {
  "suit-dress": { label: "Suit + dress", culture: "malay", populated: true }
};
export const isDemoVariant = value => Object.prototype.hasOwnProperty.call(DEMO_VARIANTS, value || "");
export function currentDemoVariant() {
  const requested = new URLSearchParams(globalThis.location?.search || "").get("event");
  if (isDemoVariant(requested)) return requested;
  try {
    const saved = globalThis.localStorage?.getItem("kenang-demo-variant");
    if (isDemoVariant(saved)) return saved;
  } catch { /* The URL still carries selection when storage is unavailable. */ }
  return DEFAULT_DEMO_VARIANT;
}
export function rememberDemoVariant(value) {
  if (!isDemoVariant(value)) return false;
  try { localStorage.setItem("kenang-demo-variant", value); return true; } catch { return false; }
}
/** Legacy unassigned content belongs to the original collection, never every culture. */
export function demoVariantOf(value) {
  const memory = value?.memory || value || {};
  // Preserve explicitly assigned historical contexts even when retired from the current selector.
  // Retrying their immutable queues must never adopt the currently selected pack.
  for (const variant of [memory.demoVariant, value?.demoVariant, memory.variant, value?.variant]) if (["suit-dress","baju-melayu-dress","chinese","indian"].includes(variant)) return variant;
  for (const variant of [DEFAULT_DEMO_VARIANT, "baju-melayu-dress"]) {
    if (String(memory.mediaUrl || "").startsWith(`/demo-media/malay/${variant}/`) || String(memory.id || "").startsWith(`demo-sample-${variant}-`)) return variant;
  }
  if (memory.id === "demo-sample-suit-wish-v2") return "suit-dress";
  return DEFAULT_DEMO_VARIANT;
}
export const matchesDemoVariant = (value, variant) => demoVariantOf(value) === variant;
export const demoContextKey = (slug, variant = currentDemoVariant()) => slug === DEMO_SLUG ? `${slug}:${variant}` : slug;
/** Preserve query flags and explicit collection choices; leave other events alone. */
export function demoPath(path, variant = currentDemoVariant()) {
  const origin = globalThis.location?.origin || "https://local.invalid";
  try {
    const url = new URL(path, origin);
    if (url.origin !== origin || url.pathname.split("/")[1] !== DEMO_SLUG) return path;
    if (!isDemoVariant(url.searchParams.get("event"))) url.searchParams.set("event", isDemoVariant(variant) ? variant : DEFAULT_DEMO_VARIANT);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch { return path; }
}
