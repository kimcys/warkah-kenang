import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { grantPackage } from "../src/lib/entitlements";
import { harness, jpeg, uniq } from "./helpers";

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

describe("how many photo places are left", () => {
  it("counts down as photos arrive, and is exact at the free package's limit of ten", async () => {
    const h = harness();
    const { ev } = await event(h);
    expect(await capacity(h, ev.slug)).toEqual({ open: true, photoCap: 10, photosLeft: 10 });
    for (let i = 0; i < 3; i++) await photo(h, ev.slug);
    expect((await capacity(h, ev.slug)).photosLeft).toBe(7);
    for (let i = 0; i < 7; i++) await photo(h, ev.slug);
    expect((await capacity(h, ev.slug)).photosLeft).toBe(0);
    expect((await photo(h, ev.slug)).status).toBe(403); // and the server agrees: that really was the limit
  });

  it("counts strips as photos, but not wishes or voice notes (they are not capped)", async () => {
    const h = harness();
    const { ev } = await event(h);
    await h.upload(`/api/e/${ev.slug}/memories`, { type: "strip", name: "A" }, jpeg());
    await h.upload(`/api/e/${ev.slug}/memories`, { type: "message", message: "hi" }, null);
    expect((await capacity(h, ev.slug)).photosLeft).toBe(9);
  });

  it("gives a place back when the couple rejects a photo, as the cap itself does", async () => {
    const h = harness();
    const { cookie, ev } = await event(h);
    const m = await h.json(await photo(h, ev.slug));
    expect((await capacity(h, ev.slug)).photosLeft).toBe(9);
    await h.call("POST", `/api/events/${ev.id}/memories/status`, { ids: [m.memory.id], status: "rejected" }, cookie);
    expect((await capacity(h, ev.slug)).photosLeft).toBe(10);
  });

  it("says unlimited (null) for a paid package", async () => {
    const h = harness();
    const { ev } = await event(h, "foto");
    expect(await capacity(h, ev.slug)).toEqual({ open: true, photoCap: null, photosLeft: null });
  });

  it("reports closed uploads, and a closed wall, without leaking anything else", async () => {
    const h = harness();
    const { cookie, ev } = await event(h);
    await h.call("PATCH", `/api/events/${ev.id}`, { acceptingUploads: false }, cookie);
    expect((await capacity(h, ev.slug)).open).toBe(false);
    await h.call("PATCH", `/api/events/${ev.id}`, { acceptingUploads: true }, cookie);
    h.clock.now = Date.parse("2027-01-15T23:59:59+08:00") + 3 * 86_400_000 + 1;
    const res = await h.call("GET", `/api/e/${ev.slug}/capacity`);
    expect(res.status).toBe(410);
    expect(Object.keys(await h.json(await h.call("GET", `/api/e/${ev.slug}/capacity`))).sort()).toEqual(["error"]);
  });

  it("404s for an event that does not exist, and is cached only briefly", async () => {
    const h = harness();
    expect((await h.call("GET", "/api/e/no-such-event/capacity")).status).toBe(404);
    const { ev } = await event(h);
    expect((await h.call("GET", `/api/e/${ev.slug}/capacity`)).headers.get("cache-control")).toBe("public, max-age=2, s-maxage=2");
  });
});
