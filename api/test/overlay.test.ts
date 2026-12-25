import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { parsePng } from "../src/lib/media";
import { cleanup } from "../src/lib/cleanup";
import { grantPackage } from "../src/lib/entitlements";
import { harness, jpeg, uniq } from "./helpers";

type H = ReturnType<typeof harness>;

/** The first bytes of a PNG: signature, IHDR, optionally a tRNS chunk, then padding. Enough for the server's header checks. */
function pngBytes({ w = 1000, h = 1250, colorType = 6, trns = false }: { w?: number; h?: number; colorType?: number; trns?: boolean } = {}) {
  const chunk = (type: string, data: number[]) => {
    const len = data.length;
    return [(len >>> 24) & 255, (len >>> 16) & 255, (len >>> 8) & 255, len & 255, ...[...type].map((c) => c.charCodeAt(0)), ...data, 0, 0, 0, 0];
  };
  const u32 = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
  const ihdr = chunk("IHDR", [...u32(w), ...u32(h), 8, colorType, 0, 0, 0]);
  const body = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...ihdr, ...(trns ? chunk("tRNS", [0, 0]) : []), ...chunk("IDAT", [0, 0, 0, 0]), ...chunk("IEND", [])];
  return new Uint8Array(body);
}
const file = (bytes: Uint8Array, name = "frame.png") => new File([bytes], name, { type: "image/png" });

async function setup(h: H) {
  const cookie = await h.signIn(`ov-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
  await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  return { cookie, event };
}
const put = (h: H, id: string, f: File | null, cookie?: string) => {
  const fd = new FormData();
  if (f) fd.set("file", f);
  return h.app.request(`https://kenang.test/api/events/${id}/frame-overlay`, { method: "PUT", headers: { "cf-connecting-ip": h.ip, ...(cookie ? { Cookie: cookie } : {}) }, body: fd }, env);
};
const get = (h: H, path: string) => h.app.request(`https://kenang.test${path}`, { headers: { "cf-connecting-ip": h.ip } }, env);
const config = async (h: H, slug: string) => (await h.json(await h.call("GET", `/api/e/${slug}`))).event;

describe("parsePng", () => {
  it("reads size and whether it can be transparent", () => {
    expect(parsePng(pngBytes())).toEqual({ width: 1000, height: 1250, colorType: 6, hasAlpha: true });
    expect(parsePng(pngBytes({ colorType: 2 }))).toMatchObject({ hasAlpha: false });
    expect(parsePng(pngBytes({ colorType: 4 }))).toMatchObject({ hasAlpha: true });
    expect(parsePng(pngBytes({ colorType: 3 }))).toMatchObject({ hasAlpha: false });
    expect(parsePng(pngBytes({ colorType: 3, trns: true }))).toMatchObject({ hasAlpha: true });
    expect(parsePng(new Uint8Array(100))).toBeNull();
    expect(parsePng(jpeg(100) as unknown as Uint8Array)).toBeNull();
  });
});

describe("a couple's own camera frame", () => {
  it("is uploaded, offered to guests once chosen, and served with a long cache", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    expect((await config(h, event.slug)).frameOverlayUrl).toBeNull();
    const res = await put(h, event.id, file(pngBytes()), cookie);
    expect(res.status).toBe(200);
    const url = (await h.json(res)).event.frameOverlayUrl as string;
    expect(url).toMatch(new RegExp(`^/media/${event.slug}/frame-\\d+-[a-f0-9-]{36}$`));
    const served = await get(h, url);
    expect(served.status).toBe(200);
    expect(served.headers.get("content-type")).toBe("image/png");
    expect(served.headers.get("cache-control")).toMatch(/immutable/);
    // not offered until the couple turns it on
    expect((await config(h, event.slug)).frameIds).not.toContain("custom");
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames: ["custom", "polaroid"] } }, cookie)).status).toBe(200);
    expect((await config(h, event.slug)).frameIds).toEqual(["custom", "polaroid"]);
  });

  it("cannot be chosen before it exists", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const res = await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames: ["custom"] } }, cookie);
    expect(res.status).toBe(400);
    expect(await h.json(res)).toMatchObject({ error: "no_overlay" });
  });

  it("is refused when it is not a PNG, the wrong shape, not transparent, or too big", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const cases: Array<[string, File, number, string?]> = [
      ["a jpeg", jpeg(500), 415],
      ["wrong shape", file(pngBytes({ w: 1000, h: 1000 })), 400, "bad_dimensions"],
      ["too small", file(pngBytes({ w: 400, h: 500 })), 400, "bad_dimensions"],
      ["no transparency", file(pngBytes({ colorType: 2 })), 400, "needs_transparency"],
      ["too big", file(new Uint8Array(1_500_001)), 413]
    ];
    for (const [label, f, status, error] of cases) {
      const res = await put(h, event.id, f, cookie);
      expect(res.status, label).toBe(status);
      if (error) expect((await h.json(res)).error, label).toBe(error);
    }
    expect((await put(h, event.id, null, cookie)).status).toBe(400);
    const other = await h.signIn(`o-${uniq()}@example.com`);
    expect((await put(h, event.id, file(pngBytes()), other)).status).toBe(404);
    expect((await put(h, event.id, file(pngBytes()))).status).toBe(401);
  });

  it("replacing gives a new address and retains an inaccessible historical file; removing takes it out of the chosen frames", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const first = (await h.json(await put(h, event.id, file(pngBytes()), cookie))).event.frameOverlayUrl as string;
    const firstKey = (await env.DB.prepare("SELECT frame_key FROM events WHERE id = ?").bind(event.id).first<{ frame_key: string }>())!.frame_key;
    h.clock.now += 5000;
    const second = (await h.json(await put(h, event.id, file(pngBytes({ w: 800, h: 1000 })), cookie))).event.frameOverlayUrl as string;
    expect(second).not.toBe(first);
    expect((await get(h, first)).status).toBe(404);
    expect(await env.MEDIA.head(firstKey)).not.toBeNull();
    await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames: ["custom", "marun"] } }, cookie);
    expect((await h.call("DELETE", `/api/events/${event.id}/frame-overlay`, undefined, cookie)).status).toBe(200);
    expect((await get(h, second)).status).toBe(404);
    expect((await config(h, event.slug)).frameIds).toEqual(["marun"]);
    // removing the only single-photo frame falls back to the defaults rather than leaving none
    await put(h, event.id, file(pngBytes()), cookie);
    await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames: ["custom", "strip-cream"] } }, cookie);
    await h.call("DELETE", `/api/events/${event.id}/frame-overlay`, undefined, cookie);
    expect((await config(h, event.slug)).frameIds.length).toBeGreaterThan(1);
  });

  it("stops being served when the wall closes and is deleted 60 days after the event", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const url = (await h.json(await put(h, event.id, file(pngBytes()), cookie))).event.frameOverlayUrl as string;
    const key = (await env.DB.prepare("SELECT frame_key FROM events WHERE id = ?").bind(event.id).first<{ frame_key: string }>())!.frame_key;
    const closed = Date.parse("2027-01-15T23:59:59+08:00") + 14 * 86_400_000 + 1;
    h.clock.now = closed;
    expect((await get(h, url)).status).toBe(410);
    await cleanup(env, closed + 31 * 86_400_000);
    expect(await env.MEDIA.head(key)).not.toBeNull(); // kept with the memories until the removal day
    await cleanup(env, Date.parse("2027-01-15T23:59:59+08:00") + 60 * 86_400_000 + 1);
    expect(await env.MEDIA.head(key)).toBeNull();
    expect((await env.DB.prepare("SELECT frame_key FROM events WHERE id = ?").bind(event.id).first<{ frame_key: string | null }>())!.frame_key).toBeNull();
  });
});
