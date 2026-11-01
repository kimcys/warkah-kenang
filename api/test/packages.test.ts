import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { PACKAGES, PACKAGE_RANK } from "../../shared/packages";
import { grantPackage } from "../src/lib/entitlements";
import { harness, uniq } from "./helpers";

describe("package definitions", () => {
  it("uses the Warkah and Kenang names", () => {
    expect(Object.values(PACKAGES).map((p) => p.label)).toEqual(["Kenang Percuma", "Warkah Satu Majlis", "Warkah Dua Majlis"]);
  });

  it("prices the mid package at RM79 and the highest at RM149", () => {
    expect(PACKAGES.preview.priceSen).toBe(0);
    expect(PACKAGES.foto.priceSen).toBe(7900);
    expect(PACKAGES.penuh.priceSen).toBe(14900);
  });

  it("lets the mid and highest packages upload 15 second video, and the free one none", () => {
    expect(PACKAGES.preview.videoMaxS).toBe(0);
    expect(PACKAGES.foto.videoMaxS).toBe(15);
    expect(PACKAGES.penuh.videoMaxS).toBe(15);
    expect(PACKAGES.foto.flags.video).toBe(true);
    expect(PACKAGES.penuh.flags.video).toBe(true);
    expect(PACKAGES.preview.flags.video).toBe(false);
  });

  it("gives both paid packages every feature, and the free one none of boomerang, ZIP and the highlight reel", () => {
    for (const flag of ["boomerang", "zip", "reel"] as const) {
      expect(PACKAGES.preview.flags[flag], flag).toBe(false);
      expect(PACKAGES.foto.flags[flag], flag).toBe(true);
      expect(PACKAGES.penuh.flags[flag], flag).toBe(true);
    }
  });

  it("gives both paid packages the 3-photo strip, and the free one neither", () => {
    expect(PACKAGES.preview.flags.strip3).toBe(false);
    expect(PACKAGES.foto.flags.strip3).toBe(true);
    expect(PACKAGES.penuh.flags.strip3).toBe(true);
  });

  it("gives every paid package 14 days per event, and the highest package two events", () => {
    expect(PACKAGES.foto.accessDays).toBe(14);
    expect(PACKAGES.penuh.accessDays).toBe(14);
    expect(PACKAGES.foto.eventSlots).toBe(1);
    expect(PACKAGES.penuh.eventSlots).toBe(2);
  });

  it("orders the ladder free < mid < highest, with prices rising with rank", () => {
    const byRank = Object.values(PACKAGES).sort((a, b) => PACKAGE_RANK[a.id] - PACKAGE_RANK[b.id]);
    expect(byRank.map((p) => p.priceSen!)).toEqual([...byRank.map((p) => p.priceSen!)].sort((a, b) => a - b));
  });
});

describe("what a couple sees", () => {
  const couple = { partner1: "Aiman", partner2: "Alyana" };

  async function weddingWithPackage(h: ReturnType<typeof harness>, pkg: "foto" | "penuh") {
    const cookie = await h.signIn(`pk-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { ...couple, weddingDate: "2027-01-10" }, cookie));
    await grantPackage(env.DB, wedding.id, pkg, h.clock.now);
    return { cookie, wedding };
  }

  it("shows the one-event paid package with every feature on to guests", async () => {
    const h = harness();
    const { cookie, wedding } = await weddingWithPackage(h, "foto");
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    const cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg).toMatchObject({ package: "foto", videoMaxSeconds: 15, voiceMaxSeconds: 60, accessDays: 14 });
    expect(cfg.features).toMatchObject({ video: true, boomerang: true, strip3: true, zip: true, reel: true });
  });

  it("gives each of two events its own 14 day window, even months apart", async () => {
    const h = harness();
    const { cookie, wedding } = await weddingWithPackage(h, "penuh");
    const akad = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Akad", date: "2027-01-10" }, cookie));
    const reception = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Resepsi", date: "2027-04-10" }, cookie));
    expect(akad.event.date).toBe("2027-01-10");
    expect(reception.event.date).toBe("2027-04-10");

    const day = 86_400_000;
    const endOf = (ymd: string) => Date.parse(`${ymd}T23:59:59+08:00`);
    expect(akad.event.accessDays).toBe(14);
    expect(akad.event.expiresAt).toBe(endOf("2027-01-10") + 14 * day);
    expect(reception.event.expiresAt).toBe(endOf("2027-04-10") + 14 * day);
    expect(reception.event.expiresAt - akad.event.expiresAt).toBe(endOf("2027-04-10") - endOf("2027-01-10"));

    // Guests see the same separate windows.
    const a = (await h.json(await h.call("GET", `/api/e/${akad.event.slug}`))).event;
    const r = (await h.json(await h.call("GET", `/api/e/${reception.event.slug}`))).event;
    expect(a.expiresAt).toBe(akad.event.expiresAt);
    expect(r.expiresAt).toBe(reception.event.expiresAt);

    // Once the first event has ended, only the first closes; the second is still open.
    h.clock.now = a.expiresAt + 1;
    expect((await h.json(await h.call("GET", `/api/e/${akad.event.slug}`))).event.uploadsOpen).toBe(false);
    expect((await h.json(await h.call("GET", `/api/e/${reception.event.slug}`))).event.uploadsOpen).toBe(true);
  });

  it("still gives each event its own window when the two are only a few days apart", async () => {
    const h = harness();
    const { cookie, wedding } = await weddingWithPackage(h, "penuh");
    const one = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Akad", date: "2027-01-10" }, cookie));
    const two = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Resepsi", date: "2027-01-13" }, cookie));
    expect(two.event.expiresAt - one.event.expiresAt).toBe(3 * 86_400_000);
  });

  it("lists every event with its own expiry on the wedding", async () => {
    const h = harness();
    const { cookie, wedding } = await weddingWithPackage(h, "penuh");
    await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Akad", date: "2027-01-10" }, cookie);
    await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Resepsi", date: "2027-04-10" }, cookie);
    const list = (await h.json(await h.call("GET", `/api/weddings/${wedding.id}`, undefined, cookie))).wedding;
    expect(list.entitlement.label).toBe("Warkah Dua Majlis");
    expect(list.events.map((e: any) => e.expiresAt)).toEqual([...list.events.map((e: any) => e.expiresAt)].sort());
    expect(new Set(list.events.map((e: any) => e.expiresAt)).size).toBe(2);
  });

  it("changing an event's date moves only that event's window", async () => {
    const h = harness();
    const { cookie, wedding } = await weddingWithPackage(h, "penuh");
    const one = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Akad", date: "2027-01-10" }, cookie));
    const two = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Resepsi", date: "2027-04-10" }, cookie));
    const moved = await h.json(await h.call("PATCH", `/api/events/${two.event.id}`, { date: "2027-05-01" }, cookie));
    expect(moved.event.expiresAt).toBe(Date.parse("2027-05-01T23:59:59+08:00") + 14 * 86_400_000);
    const unchanged = await h.json(await h.call("GET", `/api/events/${one.event.id}`, undefined, cookie));
    expect(unchanged.event.expiresAt).toBe(one.event.expiresAt);
  });
});
