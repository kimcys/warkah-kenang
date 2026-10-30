// "19:00" as people say it: "7.00 malam" in Malay, "7:00 PM" in English.
export function timeLabel(hhmm, lang = "ms") {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(hhmm ?? ""));
  if (!m) return "";
  const h = Number(m[1]);
  const twelve = h % 12 || 12;
  if (lang === "en") return `${twelve}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
  const period = h < 12 ? "pagi" : h < 15 ? "tengah hari" : h < 19 ? "petang" : "malam";
  return `${twelve}.${m[2]} ${period}`;
}

const DAYS = { ms: ["Ahad", "Isnin", "Selasa", "Rabu", "Khamis", "Jumaat", "Sabtu"], en: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] };
const MONTHS = {
  ms: ["Januari", "Februari", "Mac", "April", "Mei", "Jun", "Julai", "Ogos", "September", "Oktober", "November", "Disember"],
  en: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
};

/** "2026-10-28" as "Rabu, 28 Oktober" (Malay) or "Wednesday, 28 October" (English). Empty when there is no valid date. */
export function longDate(iso, lang = "ms") {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ""));
  if (!m) return "";
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const day = new Date(Date.UTC(y, mo - 1, d));
  if (day.getUTCFullYear() !== y || day.getUTCMonth() !== mo - 1 || day.getUTCDate() !== d) return "";
  const l = lang === "en" ? "en" : "ms";
  return `${DAYS[l][day.getUTCDay()]}, ${d} ${MONTHS[l][mo - 1]}`;
}

/** True when the ISO date is today in Malaysia (UTC+8), whatever time zone the phone is set to. */
export function isToday(iso, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso ?? ""))) return false;
  return new Date(now + 8 * 3_600_000).toISOString().slice(0, 10) === iso;
}
