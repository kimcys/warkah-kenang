// Guest URLs are /<slug>, so a slug must never collide with an app route.
export const RESERVED_SLUGS = ["api", "media", "app", "studio", "w", "join", "assets", "admin", "login", "upgrade", "help", "terms", "privacy"] as const;

const SLUG_RE = /^[a-z0-9][a-z0-9-]{1,40}$/;

export function isValidSlug(slug: string): boolean {
  return SLUG_RE.test(slug) && !(RESERVED_SLUGS as readonly string[]).includes(slug);
}
