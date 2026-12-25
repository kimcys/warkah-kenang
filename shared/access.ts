const DAY = 24 * 60 * 60 * 1000;

/** Same rule as src/lib/expiry.js: end of the majlis day in Malaysia time, plus the package's access days. */
export function accessExpiresAt(dateYmd: string, accessDays: number): number {
  return Date.parse(`${dateYmd}T23:59:59+08:00`) + accessDays * DAY;
}

/**
 * Every event's data is removed this many days after its date, whatever the package: the wall locks first (the package's accessDays), then the
 * couple can still sign in and download everything until the end of this day, Malaysia time. The daily cleanup (api/src/lib/cleanup.ts) then
 * deletes the memories, files, cover, frames and quiz, and marks the event removed.
 */
export const REMOVAL_DAYS = 60;

/** End of the day the event's data is removed, Malaysia time: the same rule as accessExpiresAt, with REMOVAL_DAYS. */
export function removalAt(dateYmd: string): number {
  return accessExpiresAt(dateYmd, REMOVAL_DAYS);
}

/** YYYY-MM-DD in Malaysia time (UTC+8). */
export function myDate(ms: number): string {
  return new Date(ms + 8 * 3_600_000).toISOString().slice(0, 10);
}

export function dateLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-");
  return `${d}.${m}.${y}`;
}

/**
 * When guests may upload, relative to the majlis day (Malaysia time): the day before with a small ceiling, the day itself and the two
 * days after without one. Outside that the wall stays viewable (until the package's access window ends) but nothing new is accepted.
 * The couple's own uploads are not bound by this. Change the numbers here and everything (server, guest app, emails) follows.
 */
export const UPLOAD_WINDOW = { daysBefore: 1, earlyCap: 10, daysAfter: 2 } as const;

export type UploadPhase = "not_yet" | "early" | "open" | "ended";

/** The phase at `now` for an event on `dateYmd`. An event with no date has no schedule and is always "open". */
export function uploadWindow(dateYmd: string | null, now: number): { phase: UploadPhase; opensAt: number | null; closesAt: number | null } {
  if (!dateYmd) return { phase: "open", opensAt: null, closesAt: null };
  const day = Date.parse(`${dateYmd}T00:00:00+08:00`);
  const opensAt = day - UPLOAD_WINDOW.daysBefore * DAY;
  const closesAt = Date.parse(`${dateYmd}T23:59:59+08:00`) + UPLOAD_WINDOW.daysAfter * DAY;
  const phase: UploadPhase = now < opensAt ? "not_yet" : now < day ? "early" : now <= closesAt ? "open" : "ended";
  return { phase, opensAt, closesAt };
}
