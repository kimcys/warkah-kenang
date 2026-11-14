import { accountEventPath, dashboardPath, eventEditorPath, eventLinksPath, eventToolPath, ownedEvent, DASHBOARD_SECTIONS } from "./dashboard-navigation.js";

export const EDITOR_TABS = ["details", "look", "events", "preview"];
export const editorTab = (value, fallback = "details") => EDITOR_TABS.includes(value) ? value : fallback;

/** Event switching keeps the section, and can only target an event in the owner's response. */
export function ownerDestination(weddings, slug, section = "ringkasan", { tab = "ringkasan", editTab = "details" } = {}) {
  const found = ownedEvent(weddings, slug);
  if (!found) return null;
  if (DASHBOARD_SECTIONS.some(([id]) => id === section)) return dashboardPath(slug, section);
  if (section === "editor") return `${eventEditorPath(weddings, slug, tab)}&editTab=${editorTab(editTab)}`;
  if (section === "links") return eventLinksPath(slug);
  if (["standee", "keepsake", "report"].includes(section)) return eventToolPath(slug, section, tab);
  return accountEventPath(slug);
}

export function rememberOwnerEvent(slug) {
  try { sessionStorage.setItem("kenang-account-event", slug); } catch { /* URL remains the authority */ }
}
