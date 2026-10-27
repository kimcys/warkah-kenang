const DAY = 24 * 60 * 60 * 1000;

/** Same rule as src/lib/expiry.js: end of the majlis day in Malaysia time, plus the package's access days. */
export function accessExpiresAt(dateYmd: string, accessDays: number): number {
  return Date.parse(`${dateYmd}T23:59:59+08:00`) + accessDays * DAY;
}

/** YYYY-MM-DD in Malaysia time (UTC+8). */
export function myDate(ms: number): string {
  return new Date(ms + 8 * 3_600_000).toISOString().slice(0, 10);
}

export function dateLabel(ymd: string): string {
  const [y, m, d] = ymd.split("-");
  return `${d}.${m}.${y}`;
}
