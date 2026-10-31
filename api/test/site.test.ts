import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { isValidSlug } from "../../shared/slugs";
import { harness } from "./helpers";

describe("the website's photos in R2", () => {
  it("serves a photo from site/ with a permanent cache and the right type", async () => {
    await env.MEDIA.put("site/letter.abc1234567.640.webp", new Uint8Array([82, 73, 70, 70]), { httpMetadata: { contentType: "image/webp" } });
    const h = harness();
    const res = await h.call("GET", "/site/letter.abc1234567.640.webp");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/webp");
    expect(res.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });
  it("only serves webp files under site/: nothing else in the bucket can be reached through it", async () => {
    await env.MEDIA.put("memories/secret/file.webp", new Uint8Array([1]), { httpMetadata: { contentType: "image/webp" } });
    await env.MEDIA.put("site/readme.txt", new Uint8Array([1]));
    const h = harness();
    for (const path of ["/site/missing.abc.640.webp", "/site/readme.txt", "/site/..%2Fmemories%2Fsecret%2Ffile.webp", "/site/UPPER.webp", "/site/a.webp"]) {
      expect((await h.call("GET", path)).status, path).toBe(404);
    }
  });
  it("keeps 'site' out of the event links a couple can choose", () => {
    expect(isValidSlug("site")).toBe(false);
  });
});
