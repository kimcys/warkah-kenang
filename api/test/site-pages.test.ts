import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/index";
import { harness, uniq } from "./helpers";

// A stand-in for the static files: the saved pages under /_pre/, the shell at "/", and a plain 404 for anything else
// (not_found_handling = "none" in wrangler.toml; the Worker asks for the shell itself).
// Like the real one, it answers a browser that already has the file (If-None-Match: the file's ETag) with an empty 304.
const ETAG = '"v1"';
const assets = {
  fetch: async (input: Request | string) => {
    const path = new URL(typeof input === "string" ? input : input.url).pathname;
    const revalidating = typeof input !== "string" && input.headers.get("If-None-Match") === ETAG;
    const html = (body: string) => revalidating ? new Response(null, { status: 304, headers: { ETag: ETAG } }) : new Response(body, { headers: { "Content-Type": "text/html", "X-Robots-Tag": "noindex", ETag: ETAG } });
    if (path === "/robots.txt") return new Response("User-agent: *", { headers: { "Content-Type": "text/plain" } });
    if (path.startsWith("/_pre/")) return ["/_pre/home", "/_pre/harga", "/_pre/privasi", "/_pre/terma", "/_pre/terma/bayaran-balik", "/_pre/help"].includes(path) ? html(`saved ${path}`) : new Response("", { status: 404 });
    if (path === "/") return html("shell");
    // like public/_headers, which also gives a missing file under /assets/ a year's caching
    return new Response("", { status: 404, headers: path.startsWith("/assets/") ? { "Cache-Control": "public, max-age=31536000, immutable" } : {} });
  }
};
const app = createApp({ email: () => ({ send: async () => ({ id: "x" }) }), payments: () => { throw new Error("no payments here"); }, now: () => 1_800_000_000_000 });
const get = (path: string, headers: Record<string, string> = {}) => app.request(`https://kenang.test${path}`, { headers }, { ...env, ASSETS: assets as unknown as Fetcher });

describe("the site's own pages", () => {
  it("answers the public pages with the build's saved copy, open to search engines", async () => {
    for (const [path, saved] of [["/", "/_pre/home"], ["/harga", "/_pre/harga"], ["/harga/", "/_pre/harga"], ["/privasi", "/_pre/privasi"], ["/terma", "/_pre/terma"], ["/terma/bayaran-balik", "/_pre/terma/bayaran-balik"], ["/help", "/_pre/help"]]) {
      const res = await get(path);
      expect(res.status).toBe(200);
      expect(await res.text()).toBe(`saved ${saved}`);
      expect(res.headers.get("X-Robots-Tag")).toBeNull();
    }
  });

  it("serves a guest wall as the app, kept out of search results", async () => {
    const h = harness();
    const cookie = await h.signIn(`couple-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" }, cookie));
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    for (const path of [`/${event.slug}`, `/${event.slug}/wall`]) {
      const res = await get(path);
      expect(res.status).toBe(200);
      expect(await res.text()).toBe("shell");
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex");
    }
  });

  it("answers an address with no event with a real 404 (the app still draws its own page)", async () => {
    const res = await get(`/tiada-majlis-${uniq()}`);
    expect(res.status).toBe(404);
    expect(await res.text()).toBe("shell");
    expect(res.headers.get("X-Robots-Tag")).toBe("noindex");
  });

  it("keeps the app's own pages out of search results", async () => {
    for (const path of ["/app", "/app/akaun", "/demo", "/demo/wall", "/w/aiman-alyana", "/join"]) {
      const res = await get(path);
      expect(res.status).toBe(200);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex");
    }
  });

  it("never serves a saved copy under its own address, and leaves files and the API alone", async () => {
    expect((await get("/_pre/home")).status).toBe(404);
    const robots = await get("/robots.txt");
    expect(await robots.text()).toBe("User-agent: *");
    expect(robots.headers.get("X-Robots-Tag")).toBeNull();
    const api = await get("/api/tiada");
    expect(api.status).toBe(404);
    expect(await api.json()).toEqual({ error: "not_found" });
  });

  it("answers a missing file with a plain 404, never the app's shell (a shell under /assets/ would be cached as the file)", async () => {
    for (const path of ["/assets/nope-12345678.js", "/nope.png", "/marketing-media/nope.webp"]) {
      const res = await get(path);
      expect(res.status, path).toBe(404);
      expect(await res.text(), path).not.toBe("shell");
      expect(res.headers.get("Cache-Control"), path).toBe("no-store");
    }
  });

  it("lets a browser keep its copy of a page (304) when the page is the same, so a refresh is never blank", async () => {
    const h = harness();
    const cookie = await h.signIn(`couple-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" }, cookie));
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    const screens = ["", "/create", "/wall", "/quiz", "/admin", "/slideshow", "/keepsake", "/report", "/standee"];
    for (const path of [...screens.map((s) => `/${event.slug}${s}`), "/app", "/app/akaun", "/demo"]) {
      const res = await get(path, { "If-None-Match": ETAG });
      expect(res.status, path).toBe(304);
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex");
    }
    for (const path of ["/", "/harga", "/privasi"]) {
      const res = await get(path, { "If-None-Match": ETAG });
      expect(res.status, path).toBe(304);
      expect(res.headers.get("X-Robots-Tag")).toBeNull();
    }
  });

  it("sends the whole page with a 404 even when the browser asks If-None-Match (a 304 cannot become a 404 with no body)", async () => {
    for (const path of [`/tiada-majlis-${uniq()}`, `/tiada-majlis-${uniq()}/wall`]) {
      const res = await get(path, { "If-None-Match": ETAG });
      expect(res.status).toBe(404);
      expect(await res.text()).toBe("shell");
      expect(res.headers.get("X-Robots-Tag")).toBe("noindex");
    }
  });

  it("answers an unknown guide or an unknown screen of a real event with a 404", async () => {
    const h = harness();
    const cookie = await h.signIn(`couple-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" }, cookie));
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    for (const path of ["/panduan/nope", `/${event.slug}/nope`, `/${event.slug}/wall/extra`]) {
      const res = await get(path);
      expect(res.status, path).toBe(404);
      expect(await res.text()).toBe("shell");
      const again = await get(path, { "If-None-Match": ETAG });
      expect(again.status, path).toBe(404);
      expect(await again.text()).toBe("shell");
    }
    expect((await get("/panduan")).status).toBe(200);
  });
});
