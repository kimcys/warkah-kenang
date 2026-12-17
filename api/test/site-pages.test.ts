import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/index";
import { harness, uniq } from "./helpers";

// A stand-in for the static files: the saved pages under /_pre/, the shell for anything else (like not_found_handling = SPA).
const assets = {
  fetch: async (input: Request | string) => {
    const path = new URL(typeof input === "string" ? input : input.url).pathname;
    const html = (body: string) => new Response(body, { headers: { "Content-Type": "text/html", "X-Robots-Tag": "noindex" } });
    if (path === "/robots.txt") return new Response("User-agent: *", { headers: { "Content-Type": "text/plain" } });
    if (path.startsWith("/_pre/")) return ["/_pre/home", "/_pre/harga", "/_pre/privasi", "/_pre/terma", "/_pre/terma/bayaran-balik", "/_pre/help"].includes(path) ? html(`saved ${path}`) : new Response("", { status: 404 });
    return html("shell");
  }
};
const app = createApp({ email: () => ({ send: async () => ({ id: "x" }) }), payments: () => { throw new Error("no payments here"); }, now: () => 1_800_000_000_000 });
const get = (path: string) => app.request(`https://kenang.test${path}`, {}, { ...env, ASSETS: assets as unknown as Fetcher });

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
    for (const path of ["/app", "/app/akaun", "/studio", "/demo", "/demo/wall", "/w/aiman-alyana", "/join"]) {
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
});
