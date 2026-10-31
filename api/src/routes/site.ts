import { Hono } from "hono";
import type { AppEnv } from "../lib/session";
import { serveObject } from "../lib/media";

// The website's own photos (the home page's pictures of a real couple, used with their permission) live in R2 under site/, not in the
// repo and not in the app bundle. Each file name carries a hash of its content, so it is cached for good (a changed photo is a new name).
export const siteRoutes = new Hono<AppEnv>();

const NAME = /^[a-z0-9][a-z0-9._-]{2,80}\.webp$/;

siteRoutes.get("/:file", async (c) => {
  const file = c.req.param("file");
  if (!NAME.test(file)) return c.json({ error: "not_found" }, 404);
  const res = await serveObject(c.env.MEDIA, `site/${file}`, c.req.raw, "public, max-age=31536000, immutable");
  return res ?? c.json({ error: "not_found" }, 404);
});
