// One owner-navigation model. Public guest routes are explicit previews; management stays on its selected event.
export const DASHBOARD_SECTIONS = [
  ["ringkasan", "Ringkasan", "grid"], ["persediaan", "Persediaan", "check"], ["semakan", "Semakan", "images"],
  ["kuiz", "Kuiz", "quiz"], ["muat", "Muat turun", "download"], ["tetapan", "Tetapan", "edit"]
];
export const dashboardReturnTab = (tab) => DASHBOARD_SECTIONS.some(([id]) => id === tab) ? tab : "persediaan";
export const dashboardPath = (slug, tab = "ringkasan") => `/${encodeURIComponent(slug)}/admin?tab=${dashboardReturnTab(tab)}`;
export const accountEventPath = (slug) => `/app?event=${encodeURIComponent(slug)}`;
export const eventLinksPath = (slug) => `/app/links/${encodeURIComponent(slug)}`;
export const guestPreviewPath = (slug) => `/${encodeURIComponent(slug)}?preview=1&welcome=1`;
export const wallPreviewPath = (slug) => `/${encodeURIComponent(slug)}/wall?preview=1`;
export const screenPreviewPath = (slug, tab = "ringkasan", returnTo = "dashboard") => `/${encodeURIComponent(slug)}/slideshow?preview=1&returnTab=${dashboardReturnTab(tab)}${["app", "links"].includes(returnTo) ? `&returnTo=${returnTo}` : ""}`;
export const eventToolPath = (slug, screen, tab = "ringkasan", returnTo = "dashboard") => `/${encodeURIComponent(slug)}/${screen}?returnTab=${dashboardReturnTab(tab)}&returnTo=${["app", "links"].includes(returnTo) ? returnTo : "dashboard"}`;
export const selectedEventIndex = (entries, slug) => Math.max(0, entries.findIndex(({ e }) => e.slug === slug));
export const ownedEvent = (weddings, slug) => {
  const w = weddings?.find((w) => (w.events || []).some((event) => event.slug === slug));
  return w ? { w, e: w.events.find((event) => event.slug === slug) } : null;
};
/** @param {string} slug @param {{returnTo?: string | null, returnTab?: string | null, setup?: boolean}} options */
export function managementReturnPath(slug, { returnTo, returnTab, setup = false } = {}) {
  if (returnTo === "app") return accountEventPath(slug);
  if (returnTo === "links") return eventLinksPath(slug);
  return dashboardPath(slug, setup ? "persediaan" : returnTab || "ringkasan");
}
export function eventEditorPath(weddings, slug, tab = "persediaan", returnTo = "dashboard") {
  const found = ownedEvent(weddings, slug);
  if (!found) return null;
  return `/app/edit/${encodeURIComponent(found.w.id)}?event=${encodeURIComponent(slug)}&returnTab=${dashboardReturnTab(tab)}${["app", "links"].includes(returnTo) ? `&returnTo=${returnTo}` : ""}`;
}
