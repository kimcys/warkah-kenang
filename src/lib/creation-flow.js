import { PACKAGES } from "../../shared/packages.ts";
import { EVENT_KINDS, EVENT_KIND_INFO, kindInfo } from "../../shared/event-kinds.ts";
import { accessExpiresAt, dateLabel, myDate } from "../../shared/access.ts";
export const CREATION_STEPS = [
  { id: "kind", label: "Jenis majlis", keys: ["kind"] },
  { id: "couple", label: "Nama", keys: ["partner1", "partner2", "partner1Full", "partner2Full"] },
  { id: "event", label: "Majlis", keys: ["eventName"] },
  { id: "date", label: "Tarikh, tempat & alamat", keys: ["weddingDate", "venue", "slug"] },
  { id: "review", label: "Semak", keys: [] },
];
/** Wedding ceremony names (kept for older callers); every kind has its own list in shared/event-kinds.ts. */
export const CEREMONY_IDEAS = EVENT_KIND_INFO.wedding.ideas;
/** Suggested event names for a kind. They only fill the name field. */
export const ideasFor = (kind) => kindInfo(kind).ideas;
export { EVENT_KINDS, EVENT_KIND_INFO, kindInfo };
// Suggestions are user-editable content, never an enum that changes other settings.
export const chooseCeremonyName = (values, name) => ({ ...values, eventName: String(name) });
export function creationAllowance(date) {
  const plan = PACKAGES.preview;
  return { plan, closes: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? dateLabel(myDate(accessExpiresAt(date, plan.accessDays))) : "" };
}
