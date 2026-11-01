import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { WALL_DEFAULTS, musicEmbed, normalizeWall, parseYouTube } from "../../src/lib/wall.js";
import { grantPackage } from "../src/lib/entitlements";
import { harness, uniq } from "./helpers";

describe("normalizeWall", () => {
  it("gives the defaults for nothing, and keeps a valid setting", () => {
    expect(normalizeWall(null)).toEqual(WALL_DEFAULTS);
    const w = { layout: "galeri", seconds: 10, showWishes: false, showQr: false, showTicker: false, musicUrl: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" };
    expect(normalizeWall(w)).toEqual(w);
  });
  it("makes the table of prints the default layout, and still accepts the older two", () => {
    expect(WALL_DEFAULTS.layout).toBe("meja");
    for (const layout of ["meja", "satu", "galeri"]) expect(normalizeWall({ layout }).layout).toBe(layout);
  });
  it("repairs bad values one by one", () => {
    expect(normalizeWall({ layout: "wow", seconds: 3, showQr: "no", musicUrl: "https://evil.example/x" })).toEqual(WALL_DEFAULTS);
    expect(normalizeWall({ seconds: 15, layout: "galeri" })).toMatchObject({ seconds: 15, layout: "galeri" });
  });
});

describe("parseYouTube", () => {
  const ID = "dQw4w9WgXcQ", LIST = "PLrAXtmErZgOeiKm4sgNOknGvNjby9efdf";
  it.each([
    [`https://www.youtube.com/watch?v=${ID}`, { kind: "video", id: ID }],
    [`https://youtu.be/${ID}`, { kind: "video", id: ID }],
    [`https://m.youtube.com/watch?v=${ID}&t=30s`, { kind: "video", id: ID }],
    [`https://www.youtube.com/embed/${ID}`, { kind: "video", id: ID }],
    [`https://www.youtube.com/playlist?list=${LIST}`, { kind: "playlist", id: LIST }],
    [`https://www.youtube.com/watch?v=${ID}&list=${LIST}`, { kind: "playlist", id: LIST }],
    [`https://music.youtube.com/playlist?list=${LIST}`, { kind: "playlist", id: LIST }]
  ])("%s", (input, expected) => expect(parseYouTube(input)).toEqual(expected));
  it.each(["", "not a url", "http://www.youtube.com/watch?v=dQw4w9WgXcQ", "https://evil.example/watch?v=dQw4w9WgXcQ", "https://www.youtube.com/watch?v=short", "https://www.youtube.com/", "javascript:alert(1)", "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ"])("refuses %j", (input) => expect(parseYouTube(input)).toBeNull());
  it("builds a no-cookie player that loops", () => {
    expect(musicEmbed({ kind: "playlist", id: LIST })).toBe(`https://www.youtube-nocookie.com/embed/videoseries?list=${LIST}&autoplay=1&loop=1&rel=0`);
    expect(musicEmbed({ kind: "video", id: ID })).toBe(`https://www.youtube-nocookie.com/embed/${ID}?autoplay=1&loop=1&playlist=${ID}&rel=0`);
    expect(musicEmbed(null)).toBe("");
  });
});

describe("wall settings through the API", () => {
  async function couple() {
    const h = harness();
    const cookie = await h.signIn(`wl-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    return { h, cookie, event };
  }
  it("are saved, shown to the wall page, and keep other settings", async () => {
    const { h, cookie, event } = await couple();
    const wall = { layout: "galeri", seconds: 10, showWishes: true, showQr: false, showTicker: true, musicUrl: "https://youtu.be/dQw4w9WgXcQ" };
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { wall } }, cookie)).status).toBe(200);
    await h.call("PATCH", `/api/events/${event.id}`, { settings: { thanks: "Terima kasih" } }, cookie);
    const cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg.wall).toEqual(wall);
    expect(cfg.thanks).toBe("Terima kasih");
  });
  it("are null until chosen, and refuse a bad shape or a non-YouTube address", async () => {
    const { h, cookie, event } = await couple();
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.wall).toBeNull();
    const ok = { layout: "satu", seconds: 7, showWishes: true, showQr: true, showTicker: true, musicUrl: "" };
    for (const bad of [{ ...ok, layout: "x" }, { ...ok, seconds: 8 }, { ...ok, musicUrl: "https://evil.example/a.mp3" }, { ...ok, musicUrl: "javascript:alert(1)" }, { ...ok, extra: 1 }, { layout: "satu" }]) {
      expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { wall: bad } }, cookie)).status, JSON.stringify(bad)).toBe(400);
    }
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { wall: ok } }, cookie)).status).toBe(200);
  });
});
