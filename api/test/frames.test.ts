import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { DEFAULT_FRAMES, NEW_EVENT_FRAMES, FRAME_IDS, effectiveFrames } from "../../shared/frames";
import * as app from "../../src/lib/frame-list.js";
import { grantPackage } from "../src/lib/entitlements";
import { harness, uniq } from "./helpers";

type H = ReturnType<typeof harness>;
async function setup(h: H, pkg: "preview" | "foto" | "penuh") {
  const cookie = await h.signIn(`fr-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
  if (pkg !== "preview") await grantPackage(env.DB, wedding.id, pkg, h.clock.now);
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  return { cookie, event };
}
const config = async (h: H, slug: string) => (await h.json(await h.call("GET", `/api/e/${slug}`))).event;

describe("frame list rule", () => {
  it("is the same in the app and the API", () => {
    expect(app.FRAME_IDS).toEqual([...FRAME_IDS]);
    expect(app.DEFAULT_FRAMES).toEqual([...DEFAULT_FRAMES]);
    expect(app.NEW_EVENT_FRAMES).toEqual([...NEW_EVENT_FRAMES]);
    for (const [chosen, cap] of [[undefined, null], [undefined, 1], [["marun", "none", "marun", "bogus"], null], [["songket", "polaroid", "kertas"], 2], [[], 3], [["bogus"], null]] as const) {
      expect(app.effectiveFrames(chosen as string[] | undefined, cap), JSON.stringify([chosen, cap])).toEqual(effectiveFrames(chosen as string[] | undefined, cap));
    }
  });
  it("uses the default list when nothing valid is chosen, drops duplicates and unknown ids, and applies the cap", () => {
    expect(effectiveFrames(undefined, null)).toEqual([...DEFAULT_FRAMES]);
    expect(effectiveFrames(["bogus"], null)).toEqual([...DEFAULT_FRAMES]);
    expect(effectiveFrames(["marun", "marun", "none", "x"], null)).toEqual(["marun", "none"]);
    expect(effectiveFrames(["songket", "polaroid", "kertas"], 2)).toEqual(["songket", "polaroid"]);
    expect(effectiveFrames(undefined, 1)).toEqual(["polaroid"]);
    expect(effectiveFrames(["marun"], 0)).toEqual(["marun"]); // a cap never leaves a guest with nothing
  });
});

describe("an event's camera frames", () => {
  it("start with the full frame selection on paid and free packages", async () => {
    const h = harness();
    const paid = await setup(h, "foto");
    expect((await config(h, paid.event.slug)).frameIds).toEqual([...NEW_EVENT_FRAMES]);
    expect((await config(h, paid.event.slug)).framesCap).toBeNull();
    const free = await setup(h, "preview");
    expect((await config(h, free.event.slug)).frameIds).toEqual([...NEW_EVENT_FRAMES]);
    expect((await config(h, free.event.slug)).framesCap).toBeNull();
  });

  it("preserves missing legacy defaults and accepts explicit new catalogue adoption without changing other settings", async () => {
    const h = harness(); const { cookie, event } = await setup(h, "preview");
    await env.DB.prepare("UPDATE events SET settings_json = ? WHERE id = ?").bind(JSON.stringify({ thanks: "Original", autoApprove: "off" }), event.id).run();
    expect((await config(h, event.slug)).frameIds).toEqual([...DEFAULT_FRAMES]);
    await h.call("PATCH", `/api/events/${event.id}`, { settings: { thanks: "Kept" } }, cookie);
    expect((await config(h, event.slug)).frameIds).toEqual([...DEFAULT_FRAMES]);
    const frames = ["custom", "strip-pos-udara-v1", "strip-film", "strip-polaroid-v1", "none"];
    // Custom PNG ownership requirements are tested elsewhere; adopt a mixed list without inventing an overlay here.
    frames.shift(); frames.unshift("polaroid");
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames } }, cookie)).status).toBe(200);
    expect((await config(h, event.slug)).frameIds).toEqual(frames);
    const record = (await h.json(await h.call("GET", `/api/events/${event.id}`, undefined, cookie))).event;
    expect(record.settings.thanks).toBe("Kept"); expect(record.settings.autoApprove).toBe("off");
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames: ["strip-pos-udara-v1"] } }, cookie)).status).toBe(400);
  });

  it("are chosen and ordered by the couple, and guests get exactly that list", async () => {
    const h = harness();
    const { cookie, event } = await setup(h, "foto");
    const frames = ["songket", "marun", "strip-cream", "none"];
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames } }, cookie)).status).toBe(200);
    expect((await config(h, event.slug)).frameIds).toEqual(frames);
    expect((await h.json(await h.call("GET", `/api/events/${event.id}`, undefined, cookie))).event.settings.frames).toEqual(frames);
    // saving other settings does not disturb the choice
    await h.call("PATCH", `/api/events/${event.id}`, { settings: { thanks: "Terima kasih" } }, cookie);
    expect((await config(h, event.slug)).frameIds).toEqual(frames);
  });

  it("refuse unknown, duplicate, empty and strip-only lists", async () => {
    const h = harness();
    const { cookie, event } = await setup(h, "penuh");
    for (const frames of [["bogus"], ["polaroid", "polaroid"], [], ["strip-cream", "strip-maroon"]]) {
      expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames } }, cookie)).status, JSON.stringify(frames)).toBe(400);
    }
  });

  it("allow free couples to select multiple frames like paid couples", async () => {
    const h = harness();
    const { cookie, event } = await setup(h, "preview");
    const two = await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames: ["polaroid", "marun"] } }, cookie);
    expect(two.status).toBe(200);
    expect((await config(h, event.slug)).frameIds).toEqual(["polaroid", "marun"]);
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames: ["marun"] } }, cookie)).status).toBe(200);
    expect((await config(h, event.slug)).frameIds).toEqual(["marun"]);
  });

  it("a stranger cannot change them", async () => {
    const h = harness();
    const { event } = await setup(h, "foto");
    const other = await h.signIn(`o-${uniq()}@example.com`);
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { frames: ["none"] } }, other)).status).toBe(404);
  });
});

import { createApiStore } from "../../src/lib/api-store.js";

describe("the couple's dashboard loads its event fresh", () => {
  it("asks the server again (no browser cache) only when `fresh` is set", async () => {
    const h = harness();
    const { event } = await setup(h, "foto");
    const seen: Array<string | undefined> = [];
    const fetchSpy = async (url: string, init: RequestInit = {}) => {
      seen.push(init.cache);
      return h.app.request(url, { ...init, headers: { ...(init.headers as Record<string, string>), "cf-connecting-ip": h.ip } }, env);
    };
    const store = createApiStore({ base: "https://kenang.test", fetch: fetchSpy as unknown as typeof fetch, storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } });
    await store.loadEventConfig(event.slug);
    await store.loadEventConfig(event.slug, { fresh: true });
    expect(seen).toEqual([undefined, "no-store"]);
  });
});
