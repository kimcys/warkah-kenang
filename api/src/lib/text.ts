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

/** "#AimanAlyana" from the first word of each name. */
export function hashtagFor(p1: string, p2: string): string {
  const word = (s: string) => {
    const w = strip(s).split(/\s+/)[0]?.replace(/[^A-Za-z0-9]/g, "") ?? "";
    return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  };
  return `#${word(p1)}${word(p2)}`;
}
