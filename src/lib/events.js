// Event configs. The demo ships inside the app (events/*.json); every real client lives in Firestore at
// events/<slug>/settings/event, created from the /studio page, so a new couple needs no deploy.
import { getStore } from "./store.js";

const files = import.meta.glob("../../events/*.json", { eager: true, import: "default" });
const events = Object.fromEntries(Object.values(files).map((e) => [e.slug, e]));

/** Synchronous lookup: bundled events, or one already fetched by loadEvent(). */
export function getEvent(slug) {
  return events[slug] || null;
}

/** Bundled event, else the public config from Firestore (cached for this visit). null when there is no such event. */
export async function loadEvent(slug) {
  if (events[slug]) return events[slug];
  if (!/^[a-z0-9][a-z0-9-]{1,40}$/.test(slug)) return null;
  try {
    const config = await getStore().loadEventConfig(slug);
    if (config) events[slug] = config;
    return config || null;
  } catch (err) {
    console.error(err);
    return null;
  }
}

export function applyTheme(event) {
  const t = event.theme;
  const r = document.documentElement.style;
  r.setProperty("--ink", t.ink);
  r.setProperty("--accent", t.accent);
  r.setProperty("--soft", t.soft);
  r.setProperty("--paper", t.paper);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t.ink);
  document.title = `${event.couple.first} & ${event.couple.second} · Kenangan`;
}

const FEATURE_DEFAULTS = { filters: true, stickers: true, nameOnPhoto: true, reactions: true, prompts: true, share: true, slideshow: true };
// Package limits (Company Profile s.08): ZIP download, 3-photo strips, video, boomerang and the highlight reel belong to Kenang Penuh; an event can still override it in `features`.
export const feature = (event, name) => ({ ...FEATURE_DEFAULTS, zip: event.package === "penuh", strip3: event.package === "penuh", video: event.package === "penuh", reel: event.package === "penuh", ...(event.features || {}) })[name];

/** Guests who cannot scan the QR type the event code (or the hashtag) instead. */
export async function findByCode(code) {
  const c = String(code || "").trim().replace(/^#/, "").toLowerCase();
  if (!c) return null;
  const bundled = Object.values(events).find((e) => e.eventCode?.toLowerCase() === c || e.hashtag?.replace(/^#/, "").toLowerCase() === c);
  if (bundled) return bundled;
  try {
    const slug = await getStore().findCode(c);
    return slug ? await loadEvent(slug) : null;
  } catch { return null; }
}

export const kenangUrl = (slug) => `${location.origin}/${slug}`;
