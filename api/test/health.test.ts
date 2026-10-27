import { SELF } from "cloudflare:test";
import { expect, it } from "vitest";

it("reports healthy when D1 answers", async () => {
  const res = await SELF.fetch("https://example.com/api/health");
  expect(res.status).toBe(200);
  expect(await res.json()).toEqual({ ok: true });
});

it("returns a JSON 404 for unknown API paths", async () => {
  const res = await SELF.fetch("https://example.com/api/nope");
  expect(res.status).toBe(404);
  expect(await res.json()).toEqual({ error: "not_found" });
});

it("never lets a shared cache keep an API answer unless the route says so, and sets nosniff", async () => {
  const res = await SELF.fetch("https://example.com/api/health");
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  const nf = await SELF.fetch("https://example.com/api/nope");
  expect(nf.headers.get("cache-control")).toBe("no-store");
});
