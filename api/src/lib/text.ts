const strip = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "");

export function slugify(s: string): string {
  return strip(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

const SLUG_CHARS = "abcdefghijklmnopqrstuvwxyz0123456789";
export function randomSuffix(n = 4): string {
  const r = crypto.getRandomValues(new Uint8Array(n));
  return [...r].map((b) => SLUG_CHARS[b % SLUG_CHARS.length]).join("");
}

// No 0/O/1/I/L: event codes are typed by hand from a printed card.
const CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export function generateEventCode(n = 6): string {
  const r = crypto.getRandomValues(new Uint8Array(n));
  return [...r].map((b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

/**
 * The event's hashtag, at most 30 letters and digits after the "#" (what the edit form accepts).
 *  - Two names (a wedding): "#AimanAlyana", from the first word of each name.
 *  - One name (a birthday, an open house, a company): every word of it, so "Hari Jadi Sofea" is "#HariJadiSofea", not "#Hari".
 */
export function hashtagFor(p1: string, p2: string): string {
  const words = (s: string) => strip(s ?? "").split(/\s+/).map((w) => w.replace(/[^A-Za-z0-9]/g, "")).filter(Boolean);
  const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  const a = words(p1), b = words(p2);
  const parts = a.length && b.length ? [a[0], b[0]] : a.length ? a : b;
  let tag = "";
  for (const w of parts.map(cap)) {
    if (tag && (tag + w).length > 30) break;   // whole words only
    tag = (tag + w).slice(0, 30);
  }
  return `#${tag}`;
}
