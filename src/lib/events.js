import { displayNames } from "./names.js";
import { packageFeatures } from "./packages.js";
import { DEFAULT_DEMO_VARIANT, DEMO_VARIANTS, currentDemoVariant } from "./demo-samples.js";
import { demoPath } from "./demo-context.js";
// Event configs. The demo ships inside the app (events/*.json); every real client lives in Firestore at
// events/<slug>/settings/event, created from the /studio page, so a new couple needs no deploy.
import { getStore } from "./store.js";
import { controlBorder, THEME_PAPER } from "./themes.js";

const files = import.meta.glob("../../events/*.json", { eager: true, import: "default" });
const events = Object.fromEntries(Object.values(files).map((e) => [e.slug, e]));
const bundled = new Set(Object.keys(events));

export function demoVariant() {
  return currentDemoVariant();
}

/** Synchronous lookup: bundled events, or one already fetched by loadEvent(). */
export function getEvent(slug) {
  return events[slug] || null;
}

/** Bundled event, else the public config (cached for this visit; `fresh` asks the server again, for the couple's own dashboard). null when there is no such event. */
export async function loadEvent(slug, { fresh = false } = {}) {
  if (events[slug] && (bundled.has(slug) || !fresh)) {
    if (slug === "demo") {
      const variant = demoVariant();
      const variantData = DEMO_VARIANTS[variant];
      const s = getStore().getSettings(slug), open = s.uploadsOpen;
      const overlay = await Promise.resolve(getStore().getFrameOverlayInfo?.(slug)).catch(() => null);
      const isMalay = variantData?.culture === "malay";
      return { ...events[slug], demoVariant: variant, demoCulture: variantData?.culture || "malay", demoVariantLabel: variantData?.label,
        demoPhotosAvailable: Boolean(variantData.populated),
        ...(isMalay ? { name: variantData.label, coverUrl: `/demo-media/malay/${variant}/hero.webp` } : { name: variantData.label, coverUrl: null }),
        ...(typeof open === "boolean" ? { uploadsOpen: open } : {}),
        ...(s.frames ? { frameIds: s.frames } : {}), ...(s.wall ? { wall: s.wall } : {}), ...(overlay || { frameOverlayUrl: null }) };
    }
    return events[slug];
  }
  if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug)) return null;
  try {
    const config = await getStore().loadEventConfig(slug, { fresh });
    if (config) events[slug] = config;
    return config || null;
  } catch (err) {
    console.error(err);
    return null;
  }
}

/** The wax seal is a maroon picture; this filter turns it to the couple's main colour (hue, saturation and lightness are matched to the maroon of #6B2119). */
export function sealFilter(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ""));
  if (!m) return "none";
  const n = parseInt(m[1], 16); const r = (n >> 16) / 255; const g = ((n >> 8) & 255) / 255; const b = (n & 255) / 255;
  const max = Math.max(r, g, b); const min = Math.min(r, g, b); const l = (max + min) / 2; const d = max - min;
  const sat = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = Math.round(((h * 60) + 360) % 360);
  const maroonHue = 4; const maroonSat = 0.64; const maroonL = 0.26;
  return `hue-rotate(${h - maroonHue}deg) saturate(${Math.max(0.15, Math.min(2.2, sat / maroonSat)).toFixed(2)}) brightness(${Math.max(0.45, Math.min(2.4, l / maroonL)).toFixed(2)})`;
}

const THEME_PROPS = ["--ink", "--accent", "--soft", "--paper", "--ctl-border", "--c-maroon", "--c-gold", "--c-cream", "--body-bg", "--seal-filter"];
/** Back to the Warkah colours, for the pages that are not a couple's own (home, pricing, the couple's account). */
export function resetTheme() {
  if (typeof document === "undefined") return;
  const r = document.documentElement.style;
  THEME_PROPS.forEach((p) => r.removeProperty(p));
  delete document.body.dataset.deco;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#6B2119");
}

/** The CSS custom properties a guest page gets from a palette. Older saved themes may have tinted paper; presentation always uses the shared cream. */
export function themeVars(theme) {
  const t = { ...theme, paper: THEME_PAPER };
  // the rest of the palette (wax, buttons, rules, the page around the card) follows the same colours
  return { "--ink": t.ink, "--accent": t.accent, "--soft": t.soft, "--paper": t.paper, "--c-maroon": t.ink, "--c-gold": t.accent, "--c-cream": t.paper,
    "--body-bg": THEME_PAPER, "--seal-filter": sealFilter(t.ink), "--ctl-border": controlBorder(t.ink, t.paper) };
}

export function applyTheme(event) {
  const t = { ...event.theme, paper: THEME_PAPER };
  const r = document.documentElement.style;
  for (const [prop, value] of Object.entries(themeVars(event.theme))) r.setProperty(prop, value);
  delete document.body.dataset.deco;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t.ink);
  document.title = `${displayNames(event.couple.first, event.couple.second)} · Kenangan`;
}

const FEATURE_DEFAULTS = { filters: true, stickers: true, nameOnPhoto: true, reactions: true, prompts: true, share: true, slideshow: true };
// Package limits: every feature (video 30 s, 3-photo strips, boomerang, ZIP, highlight reel) is in both paid packages; they differ only in the number of events.
// An event can still override any of them in `features`. Switching video on or off by hand still carries boomerang with it, as before.
export const feature = (event, name) => ({ ...FEATURE_DEFAULTS, ...packageFeatures(event) })[name];

/** Guests who cannot scan the QR type the event code (or the hashtag) instead. */
export async function findByCode(code) {
  const c = String(code || "").trim().replace(/^#/, "").toLowerCase();
  if (!c) return null;
  const match = Object.values(events).find((e) => e.eventCode?.toLowerCase() === c || (bundled.has(e.slug) && e.hashtag?.replace(/^#/, "").toLowerCase() === c));
  if (match) return match;
  try {
    const slug = await getStore().findCode(c);
    return slug ? await loadEvent(slug) : null;
  } catch { return null; }
}

export const kenangUrl = (slug) => `${location.origin}${demoPath(`/${slug}`)}`;
