// The site's own pages, after every API route has had its turn (app.notFound in index.ts).
//  - The public pages (home, pricing, the policies) are answered with the copy the build saved with headless Chromium
//    (scripts/prerender.mjs in the repo root, into dist/_pre/), so search engines and link previews read the whole page; the app
//    then starts over it as usual.
//  - A guest wall (/<slug>, /<slug>/<screen>) is the app's shell, kept out of search results: it holds the guests' names, photos
//    and wishes. An address with no event behind it gets the same shell with a real 404, so it is never indexed as a page.
//  - The account, studio and the other app paths are the shell, kept out of search results.
//  - /_pre/ itself is never served under its own name (one address per page).
import type { Context } from "hono";
import type { AppEnv } from "../lib/session";

export const PRERENDERED: Record<string, string> = {
  "/": "/_pre/home",
  "/harga": "/_pre/harga",
  "/privasi": "/_pre/privasi",
  "/terma": "/_pre/terma",
  "/terma/bayaran-balik": "/_pre/terma/bayaran-balik",
  "/help": "/_pre/help",
  // Panduan & alat (src/lib/guides-content.js)
  "/panduan": "/_pre/panduan",
  "/panduan/idea-ucapan-tetamu": "/_pre/panduan/idea-ucapan-tetamu",
  "/panduan/kumpul-gambar-tetamu": "/_pre/panduan/kumpul-gambar-tetamu",
  "/panduan/letak-kod-qr-majlis": "/_pre/panduan/letak-kod-qr-majlis",
  "/panduan/ucapan-perkahwinan": "/_pre/panduan/ucapan-perkahwinan"
};
// first path segments that are the app's own pages, never an event (the rest of RESERVED_SLUGS has no page and is a 404)
const APP_PATHS = new Set(["app", "studio", "join", "papan", "w", "demo", "panduan"]);
const SERVER_PATHS = ["/api/", "/media/", "/site/", "/marketing-samples/"];

const withRobots = (res: Response, status = res.status) => {
  const out = new Response(res.body, { status, headers: res.headers });
  out.headers.set("X-Robots-Tag", "noindex");
  return out;
};

export async function sitePage(c: Context<AppEnv>): Promise<Response> {
  const url = new URL(c.req.url);
  const path = url.pathname;
  const assets = c.env.ASSETS;
  if (!assets || SERVER_PATHS.some((p) => path.startsWith(p)) || (c.req.method !== "GET" && c.req.method !== "HEAD")) return c.json({ error: "not_found" }, 404);
  if (path === "/_pre" || path.startsWith("/_pre/")) return c.text("Tidak dijumpai", 404);
  const saved = PRERENDERED[path.replace(/\/+$/, "") || "/"];
  if (saved) {
    const res = await assets.fetch(new Request(new URL(saved + url.search, url), { method: c.req.method, headers: c.req.raw.headers }));
    if (res.ok) {
      const out = new Response(res.body, res);
      out.headers.delete("X-Robots-Tag");
      out.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
      return out;
    }
  }
  const res = await assets.fetch(c.req.raw);
  if (!(res.headers.get("Content-Type") || "").startsWith("text/html")) return res;   // a file
  const [first = ""] = path.split("/").filter(Boolean);
  if (!first || APP_PATHS.has(first)) return withRobots(res);
  const event = await c.env.DB.prepare("SELECT 1 AS ok FROM events WHERE slug = ? AND deleted_at IS NULL").bind(first.toLowerCase()).first<{ ok: number }>();
  return withRobots(res, event ? 200 : 404);   // the app draws its own "not found" page over the 404
}
