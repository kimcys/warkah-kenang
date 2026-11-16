import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { grantPackage } from "../src/lib/entitlements";
import { harness, jpeg, ogg, uniq } from "./helpers";

type H = ReturnType<typeof harness>;
async function event(h: H, pkg: "preview" | "foto" = "preview") {
  const cookie = await h.signIn(`cap-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
  if (pkg !== "preview") await grantPackage(env.DB, wedding.id, pkg, h.clock.now);
  const { event: ev } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  return { cookie, ev };
}
const capacity = async (h: H, slug: string) => h.json(await h.call("GET", `/api/e/${slug}/capacity`));
const photo = (h: H, slug: string) => h.upload(`/api/e/${slug}/memories`, { type: "photo", name: "A" }, jpeg());

describe("the shared free-event allowance", () => {
  it("counts three mixed memories and refuses a fourth of any type", async () => {
    const h = harness(), { ev } = await event(h);
    expect(await capacity(h, ev.slug)).toEqual({ open: true, phase: "open", photoCap: null, photosLeft: null, memoryCap: 3, memoriesLeft: 3 });
    await photo(h, ev.slug);
    await h.upload(`/api/e/${ev.slug}/memories`, { type: "message", message: "hi" }, null);
    await h.upload(`/api/e/${ev.slug}/memories`, { type: "voice", name: "A", private: "1" }, ogg());
    expect((await capacity(h, ev.slug)).memoriesLeft).toBe(0);
    const blocked = await photo(h, ev.slug); expect(blocked.status).toBe(403); expect(await h.json(blocked)).toEqual({error:"memory_limit"});
  });
  it("counts a rendered photo strip as one memory", async () => {
    const h = harness(), { ev } = await event(h);
    await h.upload(`/api/e/${ev.slug}/memories`, { type: "strip", name: "A" }, jpeg());
    expect((await capacity(h, ev.slug)).memoriesLeft).toBe(2);
  });
  it("includes pending and hidden memories; only explicit deletion frees a place", async () => {
    const h = harness(), { cookie, ev } = await event(h);
    const m = await h.json(await photo(h, ev.slug));
    await h.call("POST", `/api/events/${ev.id}/memories/status`, { ids: [m.memory.id], status: "rejected" }, cookie);
    expect((await capacity(h, ev.slug)).memoriesLeft).toBe(2);
    await h.call("DELETE", `/api/events/${ev.id}/memories/${m.memory.id}`, undefined, cookie);
    expect((await capacity(h, ev.slug)).memoriesLeft).toBe(3);
  });
  it("keeps the paid response compatible and without a package cap", async () => {
    const h = harness(), { ev } = await event(h, "foto");
    expect(await capacity(h, ev.slug)).toEqual({ open: true, phase: "open", photoCap: null, photosLeft: null });
  });
  it("reports the upload switch and expiry independently of the allowance", async () => {
    const h = harness(), { cookie, ev } = await event(h);
    await h.call("PATCH", `/api/events/${ev.id}`, { acceptingUploads: false }, cookie);
    expect((await capacity(h, ev.slug)).open).toBe(false);
    h.clock.now = Date.parse("2027-01-15T23:59:59+08:00") + 3 * 86_400_000 + 1;
    expect((await h.call("GET", `/api/e/${ev.slug}/capacity`)).status).toBe(410);
  });
  it("404s for missing events and only briefly caches capacity", async () => {
    const h = harness(); expect((await h.call("GET", "/api/e/no-such-event/capacity")).status).toBe(404);
    const { ev } = await event(h);
    expect((await h.call("GET", `/api/e/${ev.slug}/capacity`)).headers.get("cache-control")).toBe("public, max-age=2, s-maxage=2");
  });
});
