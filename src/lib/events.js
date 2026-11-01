// Event configs. The demo ships inside the app (events/*.json); every real client lives in Firestore at
// events/<slug>/settings/event, created from the /studio page, so a new couple needs no deploy.
import { getStore } from "./store.js";
import { controlBorder } from "./themes.js";

const files = import.meta.glob("../../events/*.json", { eager: true, import: "default" });
const events = Object.fromEntries(Object.values(files).map((e) => [e.slug, e]));
const bundled = new Set(Object.keys(events));

/** Synchronous lookup: bundled events, or one already fetched by loadEvent(). */
export function getEvent(slug) {
  return events[slug] || null;
}

/** Bundled event, else the public config (cached for this visit; `fresh` asks the server again, for the couple's own dashboard). null when there is no such event. */
export async function loadEvent(slug, { fresh = false } = {}) {
  if (events[slug] && (bundled.has(slug) || !fresh)) return events[slug];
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

export function applyTheme(event) {
  const t = event.theme;
  const r = document.documentElement.style;
  r.setProperty("--ink", t.ink);
  r.setProperty("--accent", t.accent);
  r.setProperty("--soft", t.soft);
  r.setProperty("--paper", t.paper);
  r.setProperty("--ctl-border", controlBorder(t.ink, t.paper));
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t.ink);
  document.title = `${event.couple.first} & ${event.couple.second} · Kenangan`;
}

const FEATURE_DEFAULTS = { filters: true, stickers: true, nameOnPhoto: true, reactions: true, prompts: true, share: true, slideshow: true };
// Package limits: every feature (video 15 s, 3-photo strips, boomerang, ZIP, highlight reel) is in both paid packages; they differ only in the number of events.
// An event can still override any of them in `features`. Switching video on or off by hand still carries boomerang with it, as before.
export const feature = (event, name) => {
  const top = event.package === "penuh";
  const f = event.features || {};
  return { ...FEATURE_DEFAULTS, zip: top, strip3: top || event.package === "foto", video: top || event.package === "foto", reel: top, boomerang: top ? f.video !== false : f.video === true, ...f }[name];
};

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
