import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { grantPackage } from "../src/lib/entitlements";
import { harness, uniq } from "./helpers";

const couple = (extra: object = {}) => ({ partner1: "Aiman", partner2: "Alyana", ...extra });

describe("weddings", () => {
  it("requires sign-in", async () => {
    const h = harness();
    expect((await h.call("POST", "/api/weddings", couple())).status).toBe(401);
    expect((await h.call("GET", "/api/weddings")).status).toBe(401);
  });

  it("creates a wedding with a generated slug and the free preview package", async () => {
    const h = harness();
    const cookie = await h.signIn(`a-${uniq()}@example.com`);
    const res = await h.call("POST", "/api/weddings", couple({ weddingDate: "2026-12-12", venue: "Dewan Seri Endon" }), cookie);
    expect(res.status).toBe(201);
    const { wedding } = await h.json(res);
    expect(wedding.slug).toMatch(/^aiman-alyana/);
    expect(wedding.entitlement).toMatchObject({ package: "preview", eventSlots: 1, photoCap: null, memoryCap: 3, accessDays: 3 });
    expect(wedding.theme.name).toBe("royal-gold");
  });

  it("gives a second couple with the same names a different slug", async () => {
    const h = harness();
    const one = await (await h.call("POST", "/api/weddings", couple(), await h.signIn(`b1-${uniq()}@example.com`))).json<any>();
    const two = await (await h.call("POST", "/api/weddings", couple(), await h.signIn(`b2-${uniq()}@example.com`))).json<any>();
    expect(one.wedding.slug).not.toBe(two.wedding.slug);
  });

  it("validates a chosen slug: reserved, malformed, taken", async () => {
    const h = harness();
    const cookie = await h.signIn(`c-${uniq()}@example.com`);
    expect((await h.call("POST", "/api/weddings", couple({ slug: "studio" }), cookie)).status).toBe(400);
    expect((await h.call("POST", "/api/weddings", couple({ slug: "-bad-" }), cookie)).status).toBe(400);
    const slug = `mine-${uniq()}`;
    expect((await h.call("POST", "/api/weddings", couple({ slug }), cookie)).status).toBe(201);
    const other = await h.signIn(`c2-${uniq()}@example.com`);
    expect((await h.call("POST", "/api/weddings", couple({ slug }), other)).status).toBe(409);
  });

  it("caps a user at three weddings", async () => {
    const h = harness();
    const cookie = await h.signIn(`d-${uniq()}@example.com`);
    for (let i = 0; i < 3; i++) expect((await h.call("POST", "/api/weddings", couple(), cookie)).status).toBe(201);
    const res = await h.call("POST", "/api/weddings", couple(), cookie);
    expect(res.status).toBe(403);
    expect(await h.json(res)).toEqual({ error: "wedding_limit" });
  });

  it("rejects any attempt to choose a package or limits", async () => {
    const h = harness();
    const cookie = await h.signIn(`e-${uniq()}@example.com`);
    for (const extra of [{ package: "foto" }, { eventSlots: 99 }, { entitlement: { photoCap: null } }]) {
      expect((await h.call("POST", "/api/weddings", couple(extra), cookie)).status).toBe(400);
    }
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", couple(), cookie));
    for (const extra of [{ package: "foto" }, { eventSlots: 99 }, { accessDays: 999 }]) {
      expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, extra, cookie)).status).toBe(400);
    }
    const row = await env.DB.prepare("SELECT package, event_slots FROM entitlements WHERE wedding_id = ?").bind(wedding.id).first();
    expect(row).toEqual({ package: "preview", event_slots: 1 });
  });

  it("lets only the owner read or change a wedding", async () => {
    const h = harness();
    const owner = await h.signIn(`f1-${uniq()}@example.com`);
    const stranger = await h.signIn(`f2-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", couple(), owner));
    expect((await h.call("GET", `/api/weddings/${wedding.id}`, undefined, stranger)).status).toBe(404);
    expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, { venue: "x" }, stranger)).status).toBe(404);
    expect((await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Reception" }, stranger)).status).toBe(404);
    const list = await h.json(await h.call("GET", "/api/weddings", undefined, stranger));
    expect(list.weddings).toEqual([]);
  });

  it("updates details and theme, and refuses bad values", async () => {
    const h = harness();
    const cookie = await h.signIn(`g-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", couple(), cookie));
    const ok = await h.call("PATCH", `/api/weddings/${wedding.id}`, { venue: "Dewan", weddingDate: "2026-12-12", theme: { name: "lover", ink: "#112233", accent: "#445566", soft: "#778899", paper: "#aabbcc", layout: "full" } }, cookie);
    expect(ok.status).toBe(200);
    expect((await h.json(ok)).wedding).toMatchObject({ venue: "Dewan", weddingDate: "2026-12-12", theme: { name: "lover", layout: "full" } });
    expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, {}, cookie)).status).toBe(400);
    expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, { weddingDate: "2026-02-31" }, cookie)).status).toBe(400);
    expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, { theme: { name: "lover", ink: "red", accent: "#000000", soft: "#000000", paper: "#000000", layout: "full" } }, cookie)).status).toBe(400);
  });
});

describe("events", () => {
  async function newWedding(h: ReturnType<typeof harness>, extra: object = {}) {
    const cookie = await h.signIn(`ev-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", couple({ weddingDate: "2026-12-12", ...extra }), cookie));
    return { cookie, wedding };
  }

  it("creates an event with a slug, a hand-typeable code and a hashtag", async () => {
    const h = harness();
    const { cookie, wedding } = await newWedding(h);
    const res = await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Reception" }, cookie);
    expect(res.status).toBe(201);
    const { event } = await h.json(res);
    expect(event.slug).toMatch(/^aiman-alyana-reception/);
    expect(event.eventCode).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
    expect(event.hashtag).toBe("#AimanAlyana");
    expect(event.date).toBe("2026-12-12");
    expect(event.acceptingUploads).toBe(true);
  });

  it("allows one event on preview, and deleting it does not give the slot back", async () => {
    const h = harness();
    const { cookie, wedding } = await newWedding(h);
    const first = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Reception" }, cookie));
    const blocked = await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Akad" }, cookie);
    expect(blocked.status).toBe(403);
    expect(await h.json(blocked)).toEqual({ error: "event_limit" });
    expect((await h.call("DELETE", `/api/events/${first.event.id}`, undefined, cookie)).status).toBe(200);
    expect((await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Akad" }, cookie)).status).toBe(403);
  });

  it("never lets simultaneous requests exceed the slots", async () => {
    const h = harness();
    const { cookie, wedding } = await newWedding(h);
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now); await env.DB.prepare("UPDATE entitlements SET event_slots = 2 WHERE wedding_id = ?").bind(wedding.id).run(); // 2 slots; only billing code can do this
    const results = await Promise.all(["A", "B", "C", "D"].map((n) => h.call("POST", `/api/weddings/${wedding.id}/events`, { name: `Event ${n}` }, cookie)));
    const statuses = results.map((r) => r.status).sort();
    expect(statuses.filter((s) => s === 201)).toHaveLength(2);
    expect(statuses.filter((s) => s === 403)).toHaveLength(2);
    const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM events WHERE wedding_id = ?").bind(wedding.id).first<{ n: number }>();
    expect(count?.n).toBe(2);
  });

  it("validates chosen slugs and reports a taken one", async () => {
    const h = harness();
    const { cookie, wedding } = await newWedding(h);
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now); await env.DB.prepare("UPDATE entitlements SET event_slots = 2 WHERE wedding_id = ?").bind(wedding.id).run();
    expect((await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "X", slug: "api" }, cookie)).status).toBe(400);
    const slug = `ev-${uniq()}`;
    expect((await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "X", slug }, cookie)).status).toBe(201);
    const other = await newWedding(h);
    expect((await h.call("POST", `/api/weddings/${other.wedding.id}/events`, { name: "Y", slug }, other.cookie)).status).toBe(409);
  });

  it("merges settings, validates them, and keeps the quiz answer in range", async () => {
    const h = harness();
    const { cookie, wedding } = await newWedding(h);
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Reception" }, cookie));
    const ok = await h.call("PATCH", `/api/events/${event.id}`, { settings: { autoApprove: "text", prompts: ["Nasihat"] }, acceptingUploads: false }, cookie);
    expect(ok.status).toBe(200);
    const patched = (await h.json(ok)).event;
    expect(patched.acceptingUploads).toBe(false);
    expect(patched.settings).toMatchObject({ autoApprove: "text", prompts: ["Nasihat"], thanks: "" });
    const more = await h.json(await h.call("PATCH", `/api/events/${event.id}`, { settings: { thanks: "Terima kasih" } }, cookie));
    expect(more.event.settings).toMatchObject({ autoApprove: "text", thanks: "Terima kasih" });
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { autoApprove: "everything" } }, cookie)).status).toBe(400);
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { quiz: [{ q: "Q?", options: ["a", "b"], answer: 2 }] } }, cookie)).status).toBe(400);
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { quiz: [{ q: "Q?", options: ["a", "b"], answer: 1 }] } }, cookie)).status).toBe(200);
    // the dashboard sends the "note shown after answering" with a question; guests get it back only once they have answered
    const withNote = await h.call("PATCH", `/api/events/${event.id}`, { settings: { quiz: [{ q: "Di mana kami berjumpa?", options: ["Kolej", "Pejabat"], answer: 1, note: "Di pejabat!" }] } }, cookie);
    expect(withNote.status).toBe(200);
    const guestView = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(guestView.quiz).toEqual([{ q: "Di mana kami berjumpa?", options: ["Kolej", "Pejabat"] }]);
    expect(await h.json(await h.call("POST", `/api/e/${event.slug}/quiz/0/answer`, { choice: 0 }))).toEqual({ right: false, answer: 1, note: "Di pejabat!" });
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { owners: ["x@y.com"] } }, cookie)).status).toBe(400);
  });

  it("hides another couple's event", async () => {
    const h = harness();
    const a = await newWedding(h);
    const b = await newWedding(h);
    const { event } = await h.json(await h.call("POST", `/api/weddings/${a.wedding.id}/events`, { name: "Reception" }, a.cookie));
    expect((await h.call("GET", `/api/events/${event.id}`, undefined, b.cookie)).status).toBe(404);
    expect((await h.call("PATCH", `/api/events/${event.id}`, { name: "Hacked" }, b.cookie)).status).toBe(404);
    expect((await h.call("DELETE", `/api/events/${event.id}`, undefined, b.cookie)).status).toBe(404);
  });
});

describe("public event config", () => {
  async function setup(h: ReturnType<typeof harness>) {
    const cookie = await h.signIn(`pub-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", couple({ partner1Full: "Aiman Ismail", weddingDate: "2026-12-12", venue: "Dewan" }), cookie));
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Reception" }, cookie));
    return { cookie, wedding, event };
  }

  it("serves the shape the guest app expects, with no private data", async () => {
    const h = harness();
    const { event } = await setup(h);
    const res = await h.call("GET", `/api/e/${event.slug}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("max-age");
    const cfg = (await h.json(res)).event;
    expect(cfg).toMatchObject({
      slug: event.slug,
      couple: { first: "Aiman", second: "Alyana", firstFull: "Aiman Ismail", secondFull: "Alyana" },
      date: "2026-12-12",
      dateLabel: "12.12.2026",
      package: "preview",
      voiceMaxSeconds: 60,
      videoMaxSeconds: 30,
      photoCap: null, memoryCap: 3,
      eventCode: event.eventCode,
      thanks: "",
      autoApprove: "off",
      features: { reactions: true, video: true, zip: true }
    });
    const text = JSON.stringify(cfg);
    expect(text).not.toMatch(/@example\.com/);
    expect(text).not.toMatch(/owner|user_id|order/i);
  });

  it("computes the access window like src/lib/expiry.js and closes uploads after it", async () => {
    const h = harness();
    const { event } = await setup(h);
    const cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg.expiresAt).toBe(Date.parse("2026-12-12T23:59:59+08:00") + 3 * 86_400_000);
    h.clock.now = cfg.expiresAt + 1;
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.uploadsOpen).toBe(false);
  });

  it("reflects the package: Premium has video and zip", async () => {
    const h = harness();
    const { event, wedding } = await setup(h);
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    const cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg).toMatchObject({ package: "foto", videoMaxSeconds: 30, voiceMaxSeconds: 60, photoCap: null, features: { video: true, zip: true, strip3: true, reel: true } });
  });

  it("404s for unknown and deleted events", async () => {
    const h = harness();
    const { event, cookie } = await setup(h);
    expect((await h.call("GET", "/api/e/does-not-exist")).status).toBe(404);
    await h.call("DELETE", `/api/events/${event.id}`, undefined, cookie);
    expect((await h.call("GET", `/api/e/${event.slug}`)).status).toBe(404);
  });

  it("finds an event by code, ignoring case and a leading #, and rate limits guessing", async () => {
    const h = harness();
    const { event } = await setup(h);
    const found = await h.call("GET", `/api/codes/${event.eventCode.toLowerCase()}`);
    expect(found.status).toBe(200);
    expect(await h.json(found)).toEqual({ slug: event.slug });
    expect((await h.call("GET", "/api/codes/ZZZZZZ")).status).toBe(404);
    let last = 0;
    for (let i = 0; i < 32; i++) last = (await h.call("GET", `/api/codes/GUESS${i}`)).status;
    expect(last).toBe(429);
  });
});

describe("response caching", () => {
  it("keeps the short public cache on the event config and the wall list, but not on private routes", async () => {
    const h = harness();
    const cookie = await h.signIn(`cache-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", couple({ weddingDate: "2027-01-15" }), cookie));
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    expect((await h.call("GET", `/api/e/${event.slug}`)).headers.get("cache-control")).toContain("s-maxage=30");
    expect((await h.call("GET", `/api/e/${event.slug}/memories`)).headers.get("cache-control")).toContain("s-maxage=3");
    expect((await h.call("GET", "/api/weddings", undefined, cookie)).headers.get("cache-control")).toBe("no-store");
    expect((await h.call("GET", "/api/auth/me", undefined, cookie)).headers.get("cache-control")).toBe("no-store");
  });
});

describe("an incomplete stored theme", () => {
  it("is filled in from the default, so the guest page always has its colours", async () => {
    const h = harness();
    const cookie = await h.signIn(`theme-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", couple({ weddingDate: "2027-01-15" }), cookie));
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    const full = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.theme;
    for (const stored of ['{}', '{"name":"lover"}', 'not json']) {
      await env.DB.prepare("UPDATE weddings SET theme_json = ? WHERE id = ?").bind(stored, wedding.id).run();
      const theme = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event.theme;
      for (const key of ["name", "ink", "accent", "soft", "paper", "layout"]) expect(theme[key], `${stored} -> ${key}`).toBeTruthy();
      if (stored === '{"name":"lover"}') expect(theme.name).toBe("lover"); // what is set is kept
    }
    expect(full).toMatchObject({ name: "royal-gold", layout: "framed" });
  });
});
