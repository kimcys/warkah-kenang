// Guest URLs are /<slug>, so a slug must never collide with an app route.
// "assets" and "brand" are folders of the built app (Vite output and public/), so an event of that name would collide with files.
export const RESERVED_SLUGS = ["api", "media", "site", "papan", "app", "studio", "w", "join", "assets", "brand", "admin", "login", "upgrade", "help", "terms", "privacy", "harga", "pricing", "demo", "privasi", "terma", "panduan", "guides", "tools"] as const;

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,40}$/;

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug) && !(RESERVED_SLUGS as readonly string[]).includes(slug);
}
