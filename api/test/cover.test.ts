import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { LEGACY_THEME_PRESETS, THEME_PRESETS } from "../../src/lib/themes.js";
import { cleanup } from "../src/lib/cleanup";
import { grantPackage } from "../src/lib/entitlements";
import { harness, jpeg, uniq } from "./helpers";

type H = ReturnType<typeof harness>;

/** A wedding on 15 Jan 2027 (the test clock's day), one event, and the couple's cookie. */
async function setup(h: H) {
  const cookie = await h.signIn(`cv-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
  await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  return { cookie, wedding, event };
}

const putCover = (h: H, id: string, file: File | null, cookie?: string) => {
  const fd = new FormData();
  if (file) fd.set("file", file);
  return h.app.request(`https://kenang.test/api/events/${id}/cover`, { method: "PUT", headers: { "cf-connecting-ip": h.ip, ...(cookie ? { Cookie: cookie } : {}) }, body: fd }, env);
};
const jpg = (size = 600, name = "cover.jpg") => new File([jpeg(size)], name, { type: "image/jpeg" });
const get = (h: H, path: string, cookie?: string) => h.app.request(`https://kenang.test${path}`, { headers: { "cf-connecting-ip": h.ip, ...(cookie ? { Cookie: cookie } : {}) } }, env);

describe("event cover photo", () => {
  it("is uploaded by the owner, shown in the guest config, and served to anyone with a long cache", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.coverUrl).toBeNull();
    const res = await putCover(h, event.id, jpg(), cookie);
    expect(res.status).toBe(200);
    const url = (await h.json(res)).event.coverUrl as string;
    expect(url).toMatch(new RegExp(`^/media/${event.slug}/cover-\\d+$`));
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.coverUrl).toBe(url);
    const file = await get(h, url);
    expect(file.status).toBe(200);
    expect(file.headers.get("content-type")).toBe("image/jpeg");
    expect(file.headers.get("cache-control")).toMatch(/immutable/);
    expect((await file.arrayBuffer()).byteLength).toBe(600);
  });

  it("replacing it gives a new address, deletes the old file, and the old address stops working", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const first = (await h.json(await putCover(h, event.id, jpg(), cookie))).event.coverUrl as string;
    const firstKey = (await env.DB.prepare("SELECT cover_key FROM events WHERE id = ?").bind(event.id).first<{ cover_key: string }>())!.cover_key;
    h.clock.now += 5000;
    const second = (await h.json(await putCover(h, event.id, jpg(700), cookie))).event.coverUrl as string;
    expect(second).not.toBe(first);
    expect((await get(h, first)).status).toBe(404);
    expect((await get(h, second)).status).toBe(200);
    expect(await env.MEDIA.head(firstKey)).toBeNull();
  });

  it("can be removed", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const url = (await h.json(await putCover(h, event.id, jpg(), cookie))).event.coverUrl as string;
    expect((await h.call("DELETE", `/api/events/${event.id}/cover`, undefined, cookie)).status).toBe(200);
    expect((await get(h, url)).status).toBe(404);
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.coverUrl).toBeNull();
  });

  it("refuses files that are not images, are too large, or are missing, and strangers", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    expect((await putCover(h, event.id, new File([new Uint8Array(200)], "x.jpg", { type: "image/jpeg" }), cookie)).status).toBe(415);
    expect((await putCover(h, event.id, jpg(3 * 1024 * 1024 + 1), cookie)).status).toBe(413);
    expect((await putCover(h, event.id, null, cookie)).status).toBe(400);
    const other = await h.signIn(`o-${uniq()}@example.com`);
    expect((await putCover(h, event.id, jpg(), other)).status).toBe(404);
    expect((await putCover(h, event.id, jpg())).status).toBe(401);
    expect((await h.call("DELETE", `/api/events/${event.id}/cover`, undefined, other)).status).toBe(404);
  });

  it("stops being served once the wall has closed, and is deleted 60 days after the event", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const url = (await h.json(await putCover(h, event.id, jpg(), cookie))).event.coverUrl as string;
    const key = (await env.DB.prepare("SELECT cover_key FROM events WHERE id = ?").bind(event.id).first<{ cover_key: string }>())!.cover_key;
    const closed = Date.parse("2027-01-15T23:59:59+08:00") + 14 * 86_400_000 + 1;
    h.clock.now = closed;
    expect((await get(h, url)).status).toBe(410);
    const removal = Date.parse("2027-01-15T23:59:59+08:00") + 60 * 86_400_000;
    await cleanup(env, closed + 31 * 86_400_000);
    expect(await env.MEDIA.head(key)).not.toBeNull(); // not yet: kept until day 60, like the memories
    await cleanup(env, removal + 1);
    expect(await env.MEDIA.head(key)).toBeNull();
    expect((await env.DB.prepare("SELECT cover_key FROM events WHERE id = ?").bind(event.id).first<{ cover_key: string | null }>())!.cover_key).toBeNull();
  });

  it("is removed with a deleted event after the grace period", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    await putCover(h, event.id, jpg(), cookie);
    const key = (await env.DB.prepare("SELECT cover_key FROM events WHERE id = ?").bind(event.id).first<{ cover_key: string }>())!.cover_key;
    await h.call("DELETE", `/api/events/${event.id}`, undefined, cookie);
    await cleanup(env, h.clock.now + 29 * 86_400_000);
    expect(await env.MEDIA.head(key)).not.toBeNull();
    await cleanup(env, h.clock.now + 31 * 86_400_000);
    expect(await env.MEDIA.head(key)).toBeNull();
  });
});

describe("page decoration", () => {
  it("is part of the theme: saved, shown to guests, minimal by default, and unknown names are refused", async () => {
    const h = harness();
    const { cookie, wedding, event } = await setup(h);
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.theme.decoration).toBe("minimal");
    for (const decoration of ["botanical", "paper", "songket", "minimal"]) {
      expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, { theme: { ...THEME_PRESETS["palette-lover"], decoration } }, cookie)).status).toBe(200);
      expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.theme).toMatchObject({ name: "palette-lover", decoration });
    }
    expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, { theme: { ...THEME_PRESETS["palette-lover"], decoration: "glitter" } }, cookie)).status).toBe(400);
  });

  it("an older theme without a decoration still works", async () => {
    const h = harness();
    const { cookie, wedding, event } = await setup(h);
    const { decoration: _omit, ...old } = LEGACY_THEME_PRESETS.glasshouse;
    expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, { theme: old }, cookie)).status).toBe(200);
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.theme.decoration).toBe("minimal");
  });
});

import { keyCrop, pinchZoom, wheelZoom, MAX_ZOOM } from "../../src/lib/crop.js";
describe("cover crop gestures", () => {
  it("pinch zooms with the distance between two fingers, within the limits", () => {
    expect(pinchZoom(1, 100, 200)).toBe(2);
    expect(pinchZoom(2, 100, 50)).toBe(1);
    expect(pinchZoom(2, 100, 900)).toBe(MAX_ZOOM);
    expect(pinchZoom(1.5, 0, 50)).toBe(1.5);
  });
  it("wheel zooms in when scrolling up and out when scrolling down, within the limits", () => {
    expect(wheelZoom(1.5, -100)).toBeGreaterThan(1.5);
    expect(wheelZoom(1.5, 100)).toBeLessThan(1.5);
    expect(wheelZoom(1, 500)).toBe(1);
    expect(wheelZoom(MAX_ZOOM, -500)).toBe(MAX_ZOOM);
  });
  it("moves with the arrow keys and zooms with plus and minus; other keys do nothing", () => {
    expect(keyCrop({ zoom: 1, cx: 0.5, cy: 0.5 }, "ArrowLeft")!.cx).toBeLessThan(0.5);
    expect(keyCrop({ zoom: 1, cx: 0.5, cy: 0.5 }, "ArrowDown")!.cy).toBeGreaterThan(0.5);
    expect(keyCrop({ zoom: 1, cx: 0, cy: 0 }, "ArrowLeft")!.cx).toBe(0);
    expect(keyCrop({ zoom: 1, cx: 0.5, cy: 0.5 }, "+")!.zoom).toBeCloseTo(1.1);
    expect(keyCrop({ zoom: 1, cx: 0.5, cy: 0.5 }, "-")!.zoom).toBe(1);
    expect(keyCrop({ zoom: 1, cx: 0.5, cy: 0.5 }, "x")).toBeNull();
  });
});
