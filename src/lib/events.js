// Event configs: one JSON file per client in events/. Later these are read from Firestore (events/<slug>/kenang)
// so a new client needs no redeploy; the files are the seed + the demo.
const files = import.meta.glob("../../events/*.json", { eager: true, import: "default" });
const events = Object.fromEntries(Object.values(files).map((e) => [e.slug, e]));

export function getEvent(slug) {
  return events[slug] || null;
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
// Package limits (Company Profile s.08): ZIP download, 3-photo strips, video and boomerang belong to Kenang Penuh; an event can still override it in `features`.
export const feature = (event, name) => ({ ...FEATURE_DEFAULTS, zip: event.package === "penuh", strip3: event.package === "penuh", video: event.package === "penuh", ...(event.features || {}) })[name];

/** Guests who cannot scan the QR type the event code (or the hashtag) instead. */
export function findByCode(code) {
  const c = String(code || "").trim().replace(/^#/, "").toLowerCase();
  if (!c) return null;
  return Object.values(events).find((e) => e.eventCode?.toLowerCase() === c || e.hashtag?.replace(/^#/, "").toLowerCase() === c) || null;
}

export const kenangUrl = (slug) => `${location.origin}/${slug}`;
