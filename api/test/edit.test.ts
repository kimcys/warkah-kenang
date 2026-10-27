import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { THEME_PRESETS as SHARED_PRESETS } from "../../shared/themes";
import { THEME_PRESETS } from "../../src/lib/themes.js";
import { editError, validateEventEdit, validateWeddingEdit } from "../../src/lib/edit-form.js";
import { grantPackage } from "../src/lib/entitlements";
import { harness, uniq } from "./helpers";

const TODAY = "2026-10-27";
const saved = { weddingDate: "2026-01-01", date: "2026-01-01" };
const wedding = { partner1: "Aiman", partner2: "Alyana", partner1Full: "", partner2Full: "", weddingDate: "2027-01-15", venue: "", address: "" };

describe("validateWeddingEdit", () => {
  it("accepts good details and turns empty optional fields into null", () => {
    const r = validateWeddingEdit(wedding, { weddingDate: "2027-01-15" }, TODAY);
    expect(r.ok).toBe(true);
    expect(r.payload).toMatchObject({ partner1: "Aiman", partner1Full: null, venue: null, address: null, weddingDate: "2027-01-15" });
  });
  it("needs both names and a date", () => {
    const r = validateWeddingEdit({ ...wedding, partner1: " ", weddingDate: "" }, saved, TODAY);
    expect(Object.keys(r.errors).sort()).toEqual(["partner1", "weddingDate"]);
  });
  it("lets an unchanged past date stay, but refuses a newly chosen past date", () => {
    expect(validateWeddingEdit({ ...wedding, weddingDate: "2026-01-01" }, saved, TODAY).ok).toBe(true);
    expect(validateWeddingEdit({ ...wedding, weddingDate: "2026-02-01" }, saved, TODAY).errors.weddingDate).toMatch(/lepas/);
  });
  it("limits lengths", () => {
    expect(validateWeddingEdit({ ...wedding, venue: "x".repeat(121) }, saved, TODAY).errors.venue).toMatch(/120/);
  });
});

describe("validateEventEdit", () => {
  const ev = { name: "Resepsi", date: "", hashtag: "", welcome: "" };
  it("normalises the hashtag and keeps the welcome in settings", () => {
    const r = validateEventEdit({ ...ev, hashtag: "AimanAlyana", welcome: "  Terima kasih  " }, saved, TODAY);
    expect(r.ok).toBe(true);
    expect(r.payload).toEqual({ name: "Resepsi", date: null, hashtag: "#AimanAlyana" });
    expect(r.settings).toEqual({ welcome: "Terima kasih" });
  });
  it("refuses a bad hashtag, an empty name and a too-long welcome", () => {
    const r = validateEventEdit({ name: "", date: "", hashtag: "a b", welcome: "x".repeat(281) }, saved, TODAY);
    expect(Object.keys(r.errors).sort()).toEqual(["hashtag", "name", "welcome"]);
  });
  it("describes failures in Malay", () => {
    expect(editError({ code: "invalid_input" })).toMatch(/semak/);
    expect(editError(new Error("network"))).toMatch(/sambungan/);
  });
});

describe("theme presets", () => {
  it("are the same in the app and the API", () => expect(THEME_PRESETS).toEqual(SHARED_PRESETS));
});

describe("editing through the real API", () => {
  async function couple() {
    const h = harness();
    const cookie = await h.signIn(`ed-${uniq()}@example.com`);
    const { wedding: w } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
    await grantPackage(env.DB, w.id, "penuh", h.clock.now);
    const { event } = await h.json(await h.call("POST", `/api/weddings/${w.id}/events`, { name: "Akad" }, cookie));
    return { h, cookie, w, event };
  }

  it("saves a welcome greeting, a hashtag and a theme, and guests see them", async () => {
    const { h, cookie, w, event } = await couple();
    expect((await h.call("PATCH", `/api/events/${event.id}`, { name: "Akad Nikah", hashtag: "#AB2027", settings: { welcome: "Selamat datang" } }, cookie)).status).toBe(200);
    expect((await h.call("PATCH", `/api/weddings/${w.id}`, { partner1: "Aiman", venue: "Dewan", theme: THEME_PRESETS.lover }, cookie)).status).toBe(200);
    const cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg).toMatchObject({ name: "Akad Nikah", hashtag: "#AB2027", welcome: "Selamat datang", venue: "Dewan", couple: { first: "Aiman" }, theme: { name: "lover", ink: "#7A1F3D" } });
  });

  it("keeps other settings when only the welcome is saved, and refuses a too-long one", async () => {
    const { h, cookie, event } = await couple();
    await h.call("PATCH", `/api/events/${event.id}`, { settings: { autoApprove: "all" } }, cookie);
    await h.call("PATCH", `/api/events/${event.id}`, { settings: { welcome: "Hai" } }, cookie);
    const cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg).toMatchObject({ autoApprove: "all", welcome: "Hai" });
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { welcome: "x".repeat(281) } }, cookie)).status).toBe(400);
  });

  it("deletes an event: the guest link stops, the list drops it, and the slot is not given back", async () => {
    const { h, cookie, w, event } = await couple(); // penuh has 2 slots
    expect((await h.call("DELETE", `/api/events/${event.id}`, undefined, cookie)).status).toBe(200);
    expect((await h.call("GET", `/api/e/${event.slug}`)).status).toBe(404);
    expect((await h.json(await h.call("GET", `/api/weddings/${w.id}`, undefined, cookie))).wedding.events).toHaveLength(0);
    expect((await h.call("POST", `/api/weddings/${w.id}/events`, { name: "Dua" }, cookie)).status).toBe(201);
    expect((await h.call("POST", `/api/weddings/${w.id}/events`, { name: "Tiga" }, cookie)).status).toBe(403);
  });

  it("does not let someone else edit or delete", async () => {
    const { h, event, w } = await couple();
    const other = await h.signIn(`o-${uniq()}@example.com`);
    expect((await h.call("PATCH", `/api/events/${event.id}`, { name: "x" }, other)).status).toBe(404);
    expect((await h.call("PATCH", `/api/weddings/${w.id}`, { venue: "x" }, other)).status).toBe(404);
    expect((await h.call("DELETE", `/api/events/${event.id}`, undefined, other)).status).toBe(404);
  });
});

import { COVER_ASPECT, cropRect, dragCentre } from "../../src/lib/crop.js";

describe("cropRect", () => {
  const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);
  it("fills the cover shape from the middle of a wide or a tall picture", () => {
    const wide = cropRect({ imgW: 4000, imgH: 1000 });
    near(wide.sw / wide.sh, COVER_ASPECT); near(wide.sh, 1000); near(wide.sx, (4000 - wide.sw) / 2);
    const tall = cropRect({ imgW: 1000, imgH: 4000 });
    near(tall.sw / tall.sh, COVER_ASPECT); near(tall.sw, 1000); near(tall.sy, (4000 - tall.sh) / 2);
  });
  it("zooms in and never leaves the picture", () => {
    const z = cropRect({ imgW: 2000, imgH: 2000, zoom: 2, cx: 0, cy: 1 });
    near(z.sw, cropRect({ imgW: 2000, imgH: 2000 }).sw / 2);
    expect(z.sx).toBe(0);
    near(z.sy + z.sh, 2000);
    near(cropRect({ imgW: 2000, imgH: 2000, zoom: 99 }).sw, cropRect({ imgW: 2000, imgH: 2000, zoom: 3 }).sw); // capped
  });
  it("dragging moves the crop the opposite way, and slack past an edge is not stored", () => {
    const base = { imgW: 3000, imgH: 1000, zoom: 1, cx: 0.5, cy: 0.5 };
    const right = dragCentre(base, 100, 0, 300); // finger right, picture follows: the crop moves left
    expect(right.cx).toBeLessThan(0.5);
    const far = dragCentre(base, -100000, 0, 300);
    const back = dragCentre({ ...base, ...far }, 30, 0, 300);
    expect(back.cx).toBeLessThan(far.cx);
  });
});
