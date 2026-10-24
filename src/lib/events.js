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
