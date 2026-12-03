import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { THEME_PAPER, LEGACY_THEME_PRESETS, PALETTE_REFERENCES, REFERENCE_PALETTE_IDS, THEME_PRESETS as SHARED_PRESETS } from "../../shared/themes";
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
    expect(r.settings).toEqual({ welcome: "Terima kasih", time: "", location: "", welcomeScreen: false });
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
  it("keeps the same cream paper for every selectable palette and custom colour", () => {
    expect(THEME_PAPER).toBe("#F5EDE0");
    for (const theme of Object.values(THEME_PRESETS)) expect(theme.paper).toBe(THEME_PAPER);
    for (const ink of ["#264E34", "#9B4C74", "#466A91"]) expect(deriveTheme({ ink, accent: "#DB6BA3" }).paper).toBe(THEME_PAPER);
  });
});

describe("editing through the real API", () => {
  async function couple() {
    const h = harness();
    const cookie = await h.signIn(`ed-${uniq()}@example.com`);
    const { wedding: w } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
    await grantPackage(env.DB, w.id, "foto", h.clock.now); await env.DB.prepare("UPDATE entitlements SET event_slots = 2 WHERE wedding_id = ?").bind(w.id).run();
    const { event } = await h.json(await h.call("POST", `/api/weddings/${w.id}/events`, { name: "Akad" }, cookie));
    return { h, cookie, w, event };
  }

  it("saves a welcome greeting, a hashtag and a theme, and guests see them", async () => {
    const { h, cookie, w, event } = await couple();
    expect((await h.call("PATCH", `/api/events/${event.id}`, { name: "Akad Nikah", hashtag: "#AB2027", settings: { welcome: "Selamat datang" } }, cookie)).status).toBe(200);
    expect((await h.call("PATCH", `/api/weddings/${w.id}`, { partner1: "Aiman", venue: "Dewan", theme: THEME_PRESETS["palette-lover"] }, cookie)).status).toBe(200);
    const cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg).toMatchObject({ name: "Akad Nikah", hashtag: "#AB2027", welcome: "Selamat datang", venue: "Dewan", couple: { first: "Aiman" }, theme: THEME_PRESETS["palette-lover"] });
  });

  it("persists every reference palette through the API without changing saved legacy colours on unrelated edits", async () => {
    const { h, cookie, w, event } = await couple();
    for (const theme of [...Object.values(SHARED_PRESETS), ...Object.values(LEGACY_THEME_PRESETS)]) {
      expect((await h.call("PATCH", `/api/weddings/${w.id}`, { theme }, cookie)).status, theme.name).toBe(200);
      expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.theme).toEqual(theme);
      await h.call("PATCH", `/api/weddings/${w.id}`, { venue: "Updated hall" }, cookie);
      expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.theme).toEqual(theme);
    }
    expect((await h.call("PATCH", `/api/weddings/${w.id}`, { theme: { ...SHARED_PRESETS["palette-lover"], name: "unknown-palette" } }, cookie)).status).toBe(400);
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
    const { h, cookie, w, event } = await couple(); // this wedding has 2 event slots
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

import { MIN_CONTRAST, THEME_PRESETS as APP_PRESETS, contrast, deriveTheme, inkProblem, mix } from "../../src/lib/themes.js";
import { timeLabel } from "../../src/lib/when.js";

describe("the couple's own colours", () => {
  it("measures contrast the way WCAG does", () => {
    expect(contrast("#000000", "#FFFFFF")).toBeCloseTo(21, 0);
    expect(contrast("#777777", "#777777")).toBeCloseTo(1, 5);
  });
  it("accepts every built-in theme (cream text is readable on its main colour) and refuses a pale main colour", () => {
    for (const t of Object.values(APP_PRESETS) as Array<{ name: string; ink: string }>) expect(contrast(t.ink, "#F5EDE0"), t.name).toBeGreaterThanOrEqual(MIN_CONTRAST);
    for (const theme of Object.values(APP_PRESETS) as Array<{ name: string; ink: string; soft: string }>) expect(contrast(theme.ink, theme.soft), `${theme.name}: light text on a dark screen`).toBeGreaterThanOrEqual(MIN_CONTRAST);
    expect(inkProblem("#6B2119")).toBe("");
    expect(inkProblem("#F0E68C")).toMatch(/terlalu cerah/);
    expect(inkProblem("red")).toMatch(/betul/);
  });
  it("works out a full theme from two colours, which the API accepts", async () => {
    const t = deriveTheme({ ink: "#1f3a5f", accent: "#c9a227", decoration: "songket" });
    expect(t).toMatchObject({ name: "custom", ink: "#1F3A5F", accent: "#C9A227", layout: "framed", decoration: "songket" });
    expect(t.soft).toMatch(/^#[0-9A-F]{6}$/); expect(t.paper).toMatch(/^#[0-9A-F]{6}$/);
    expect(contrast(t.ink, t.paper)).toBeGreaterThan(7); // text on the page background stays readable
    expect(mix("#000000", "#FFFFFF", 0.5)).toBe("#808080");
    const h = harness();
    const cookie = await h.signIn(`cu-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
    expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, { theme: t }, cookie)).status).toBe(200);
  });
  it("offers Royal Gold and all twelve reference palettes, keeping legacy names out of the picker", () => {
    expect(Object.keys(APP_PRESETS)).toEqual(["royal-gold", ...REFERENCE_PALETTE_IDS]);
    expect(APP_PRESETS["royal-gold"]).toEqual({ name: "royal-gold", ink: "#6B2119", accent: "#B98A3E", soft: "#E0C9A0", paper: "#F5EDE0", layout: "framed", decoration: "minimal" });
    expect(Object.keys(PALETTE_REFERENCES)).toEqual([...REFERENCE_PALETTE_IDS]);
    for (const reference of Object.values(PALETTE_REFERENCES)) expect(reference.swatches).toHaveLength(9);
    for (const name of Object.keys(LEGACY_THEME_PRESETS)) expect(APP_PRESETS).not.toHaveProperty(name);
  });
});

describe("timeLabel", () => {
  it.each([["19:00", "ms", "7.00 malam"], ["09:30", "ms", "9.30 pagi"], ["13:15", "ms", "1.15 tengah hari"], ["16:45", "ms", "4.45 petang"], ["00:00", "ms", "12.00 pagi"], ["19:00", "en", "7:00 PM"], ["09:30", "en", "9:30 AM"], ["12:00", "en", "12:00 PM"], ["", "ms", ""], ["25:00", "ms", ""], ["7pm", "ms", ""]])("%s in %s", (hhmm, lang, out) => expect(timeLabel(hhmm, lang)).toBe(out));
});

describe("event time, place and welcome screen through the API", () => {
  it("are saved, shown to guests, and the place falls back to the wedding's venue", async () => {
    const h = harness();
    const cookie = await h.signIn(`tp-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15", venue: "Dewan Seri" }, cookie));
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Resepsi" }, cookie));
    let cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg).toMatchObject({ venue: "Dewan Seri", time: null, welcomeScreen: false });
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { time: "19:30", location: "Hotel Grand", welcomeScreen: true } }, cookie)).status).toBe(200);
    cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg).toMatchObject({ venue: "Hotel Grand", time: "19:30", welcomeScreen: true });
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { location: "" } }, cookie)).status).toBe(200);
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.venue).toBe("Dewan Seri");
    for (const bad of [{ time: "7pm" }, { time: "24:00" }, { location: "x".repeat(121) }, { welcomeScreen: "yes" }]) {
      expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: bad }, cookie)).status, JSON.stringify(bad)).toBe(400);
    }
  });
});

describe("one link for the whole wedding", () => {
  it("lists the wedding's open events, newest plan first by date, and hides deleted ones", async () => {
    const h = harness();
    const cookie = await h.signIn(`hub-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" }, cookie));
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now); await env.DB.prepare("UPDATE entitlements SET event_slots = 2 WHERE wedding_id = ?").bind(wedding.id).run();
    const a = (await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Resepsi", date: "2027-01-16" }, cookie))).event;
    const b = (await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Akad", date: "2027-01-14" }, cookie))).event;
    await h.call("PATCH", `/api/events/${b.id}`, { settings: { time: "10:00", location: "Masjid" } }, cookie);
    const res = await h.json(await h.call("GET", `/api/w/${wedding.slug}`));
    expect(res.wedding).toMatchObject({ slug: wedding.slug, partner1: "Aiman", partner2: "Alyana" });
    expect(res.events.map((e: { name: string }) => e.name)).toEqual(["Akad", "Resepsi"]);
    expect(res.events[0]).toMatchObject({ slug: b.slug, time: "10:00", venue: "Masjid", closed: false });
    await h.call("DELETE", `/api/events/${a.id}`, undefined, cookie);
    expect((await h.json(await h.call("GET", `/api/w/${wedding.slug}`))).events).toHaveLength(1);
    expect((await h.call("GET", "/api/w/no-such-wedding")).status).toBe(404);
  });
});
