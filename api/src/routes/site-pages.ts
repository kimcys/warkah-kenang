// The site's own pages, after every API route has had its turn (app.notFound in index.ts).
//  - The public pages (home, pricing, the policies) are answered with the copy the build saved with headless Chromium
//    (scripts/prerender.mjs in the repo root, into dist/_pre/), so search engines and link previews read the whole page; the app
//    then starts over it as usual.
//  - A guest wall (/<slug>, /<slug>/<screen>) is the app's shell, kept out of search results: it holds the guests' names, photos
//    and wishes. An address with no event behind it gets the same shell with a real 404, so it is never indexed as a page.
//  - The account and the other app paths are the shell, kept out of search results. (/studio, the legacy Firebase Studio, is not
//    part of the edge build, so it is a 404 here.)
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
const APP_PATHS = new Set(["app", "join", "papan", "w", "demo", "panduan"]);
// the screens under /<slug>/ (src/main.js); any other second part is not a page (the app draws "not found" over a 404)
export const EVENT_SCREENS = new Set(["create", "wall", "quiz", "admin", "slideshow", "standee", "keepsake", "report"]);
const SERVER_PATHS = ["/api/", "/media/", "/site/", "/marketing-samples/"];

const withRobots = (res: Response, status = res.status) => {
  const out = new Response(res.body, { status, headers: res.headers });
  out.headers.set("X-Robots-Tag", "noindex");
  return out;
};

// A browser that has the page already asks "If-None-Match" and the static files answer 304 with no body. That answer may go back
// as it is only while the status stays what the browser expects (200); a status we change (an unknown address becomes 404) must
// carry the page itself, or the browser shows a blank page. So that one is fetched again without the conditional headers.
const CONDITIONAL = ["If-None-Match", "If-Modified-Since", "If-Match", "If-Unmodified-Since", "If-Range"];
const unconditional = (req: Request, url: string = req.url) => {
  const headers = new Headers(req.headers);
  for (const h of CONDITIONAL) headers.delete(h);
  return new Request(url, { method: req.method, headers });
};
// a 304 carries no Content-Type of its own; an address whose last part has an extension is a file, the rest are the app's shell
const looksLikeFile = (path: string) => /\.[a-z0-9]{1,8}$/i.test(path.split("/").pop() || "");

export async function sitePage(c: Context<AppEnv>): Promise<Response> {
  const url = new URL(c.req.url);
  const path = url.pathname;
  const assets = c.env.ASSETS;
  if (!assets || SERVER_PATHS.some((p) => path.startsWith(p)) || (c.req.method !== "GET" && c.req.method !== "HEAD")) return c.json({ error: "not_found" }, 404);
  if (path === "/_pre" || path.startsWith("/_pre/")) return c.text("Tidak dijumpai", 404);
  const saved = PRERENDERED[path.replace(/\/+$/, "") || "/"];
  if (saved) {
    const res = await assets.fetch(new Request(new URL(saved + url.search, url), { method: c.req.method, headers: c.req.raw.headers }));
    if (res.ok || res.status === 304) {   // 304: the browser's copy is still the saved page
      const out = new Response(res.body, res);
      out.headers.delete("X-Robots-Tag");
      out.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
      return out;
    }
  }
  // not_found_handling is "none" (api/wrangler.toml): a missing file is a plain 404, never the app's shell with 200 (under /assets/ that
  // shell was cached for a year as if it were the file). So an address that is not a file asks for the shell by name: "/" is index.html.
  let shellReq: Request = c.req.raw;
  let res = await assets.fetch(c.req.raw);
  if (res.status === 404 && !looksLikeFile(path)) {
    shellReq = new Request(new URL("/", url), { method: c.req.method, headers: c.req.raw.headers });
    res = await assets.fetch(shellReq);
  }
  const notModified = res.status === 304;
  const type = res.headers.get("Content-Type") || "";
  if (!(type.startsWith("text/html") || (notModified && !type && !looksLikeFile(path)))) {   // a file (a 304 for a file goes back as it is)
    if (res.status !== 404) return res;
    // a missing file: public/_headers gives every /assets/ answer a year's caching, a 404 too, and a 404 must not be kept
    const missing = new Response(res.body, res);
    missing.headers.set("Cache-Control", "no-store");
    return missing;
  }
  const parts = path.split("/").filter(Boolean);
  const [first = "", screen] = parts;
  const notFound = async () => withRobots(notModified ? await assets.fetch(unconditional(shellReq)) : res, 404);
  // a guide that does not exist (every guide is one of the saved pages)
  if (first === "panduan" && parts.length > 1 && !PRERENDERED[`/${parts.join("/")}`]) return notFound();
  if (!first || APP_PATHS.has(first)) return withRobots(res);
  if (parts.length > 2 || (screen !== undefined && !EVENT_SCREENS.has(screen))) return notFound();
  const event = await c.env.DB.prepare("SELECT 1 AS ok FROM events WHERE slug = ? AND deleted_at IS NULL AND removed_at IS NULL").bind(first.toLowerCase()).first<{ ok: number }>();
  if (event) return withRobots(res);   // 200, or the 304 the browser asked for
  return notFound();   // the app draws its own "not found" (or "removed") page over the 404, so the 404 must carry the shell
}
