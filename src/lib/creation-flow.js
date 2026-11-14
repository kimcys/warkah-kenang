import { PACKAGES } from "../../shared/packages.ts";
import { accessExpiresAt, dateLabel, myDate } from "../../shared/access.ts";
export const CREATION_STEPS = [
  { id: "couple", label: "Pasangan", keys: ["partner1", "partner2", "partner1Full", "partner2Full"] },
  { id: "event", label: "Majlis", keys: ["eventName"] },
  { id: "date", label: "Tarikh, tempat & alamat", keys: ["weddingDate", "venue", "slug"] },
  { id: "review", label: "Semak", keys: [] },
];
export const CEREMONY_IDEAS = ["Majlis Akad Nikah", "Majlis Resepsi", "Majlis Bertandang", "Akad & Resepsi", "Pertunangan", "Merisik", "Guo Da Li 过大礼", "Tea Ceremony 敬茶", "Wedding Banquet 喜宴", "Gatecrashing", "Nichayathartham", "Mehendi", "Sangeet", "Wedding Ceremony", "Reception", "Civil Ceremony", "Church Wedding", "Sikh Wedding"];
// Suggestions are user-editable content, never an enum that changes other settings.
export const chooseCeremonyName = (values, name) => ({ ...values, eventName: String(name) });
export function creationAllowance(date) {
  const plan = PACKAGES.preview;
  return { plan, closes: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? dateLabel(myDate(accessExpiresAt(date, plan.accessDays))) : "" };
}
