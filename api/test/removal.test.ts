import { env } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";
import { removalAt } from "../../shared/access";
import { REMOVE_BATCH, cleanup } from "../src/lib/cleanup";
import { grantPackage } from "../src/lib/entitlements";
import migration from "../migrations/0020_event_removal.sql?raw";
import { harness, jpeg, uniq } from "./helpers";

// The owner's rule (25 Dec 2026): the wall locks as before (3 days Percuma, 14 days Premium), but nothing is deleted until 60 days after
// the event date, for every package. Until then the couple can sign in and download everything; then the daily cleanup removes it all.

type H = ReturnType<typeof harness>;
const DAY = 86_400_000;
const EVENT_END = Date.parse("2027-01-15T23:59:59+08:00");
const REMOVES = EVENT_END + 60 * DAY;

/** A couple with one event on 15 Jan 2027 that approves everything, a guest photo with a comment and a reaction, a cover, a frame and a quiz. */
async function setup(h: H, pkg: "preview" | "foto" = "preview") {
  const email = `rm-${uniq()}@example.com`;
  const cookie = await h.signIn(email);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" }, cookie));
  if (pkg !== "preview") await grantPackage(env.DB, wedding.id, pkg, h.clock.now);
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  await h.call("PATCH", `/api/events/${event.id}`, { settings: { autoApprove: "all", thanks: "Terima kasih", quiz: [{ q: "Siapa?", options: ["A", "B"], answer: 1 }] } }, cookie);
  const clientId = crypto.randomUUID();
  const sent = await h.upload(`/api/e/${event.slug}/memories`, { type: "photo", name: "Tetamu", message: "Tahniah", clientId }, jpeg());
  expect(sent.status).toBe(201);
  const memory = (await h.json(sent)).memory;
  await h.call("POST", `/api/e/${event.slug}/memories/${memory.id}/comments`, { name: "A", text: "Cantik" });
  await h.call("PUT", `/api/e/${event.slug}/memories/${memory.id}/reaction`, { deviceId: crypto.randomUUID(), emoji: "❤️" });
  const cover = `covers/${event.id}/1.jpg`, frame = `frames/${event.id}/1.png`;
  await env.MEDIA.put(cover, "cover"); await env.MEDIA.put(frame, "frame");
  await env.DB.prepare("UPDATE events SET cover_key = ?, frame_key = ? WHERE id = ?").bind(cover, frame, event.id).run();
  await env.DB.prepare("INSERT INTO orders (id, wedding_id, sku, amount_sen, status, provider, idempotency_key, created_at, paid_at) VALUES (?, ?, 'package:foto', 7900, 'paid', 'manual', ?, ?, ?)")
    .bind(`ord-${uniq()}`, wedding.id, `idem-${uniq()}`, h.clock.now, h.clock.now).run();
  return { email, wedding, event, memory, clientId, cover, frame };
}
const memoriesOf = async (eventId: string) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(eventId).first<{ n: number }>())!.n;
const eventRow = (eventId: string) => env.DB.prepare("SELECT * FROM events WHERE id = ?").bind(eventId).first<any>();

describe("the wall locks on the package's day, as before", () => {
  it.each([["preview", 3], ["foto", 14]] as const)("%s: open to guests until %i days after the event, then 410 for them", async (pkg, days) => {
    const h = harness();
    const { event, memory, clientId } = await setup(h, pkg);
    expect(event.expiresAt).toBe(EVENT_END + days * DAY);
    expect(event.removesAt).toBe(REMOVES);
    h.clock.now = EVENT_END + days * DAY;
    expect((await h.call("GET", `/api/e/${event.slug}/memories`)).status).toBe(200);
    h.clock.now += 1000;
    expect((await h.call("GET", `/api/e/${event.slug}/memories`)).status).toBe(410);
    expect((await h.call("GET", memory.mediaUrl)).status).toBe(410);
    expect((await h.upload(`/api/e/${event.slug}/memories`, { type: "message", name: "X", message: "Lewat", clientId: crypto.randomUUID() })).status).toBe(410);
    expect((await h.call("PATCH", `/api/e/${event.slug}/memories/${memory.id}`, { clientId, message: "Ubah" })).status).toBe(410);
    expect((await h.call("DELETE", `/api/e/${event.slug}/memories/${memory.id}`, { clientId })).status).toBe(410);
    expect((await h.call("GET", `/api/e/${event.slug}/memories/${memory.id}/comments`)).status).toBe(410);
    // the event itself is still there (the couple's pages need it), with both dates
    const cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg).toMatchObject({ expiresAt: EVENT_END + days * DAY, removesAt: REMOVES, uploadsOpen: false });
  });
});

describe("between the lock and day 60 the couple can still download everything", () => {
  it("lists every memory and serves every file to the owner, but takes no new uploads", async () => {
    const h = harness();
    const { email, event, memory } = await setup(h);
    h.clock.now = REMOVES - DAY; // the free wall closed long ago
    const cookie = await h.signIn(email); // signing in still works, weeks later
    const list = await h.call("GET", `/api/events/${event.id}/memories`, undefined, cookie);
    expect(list.status).toBe(200);
    expect((await h.json(list)).memories.map((m: any) => m.id)).toEqual([memory.id]);
    const file = await h.call("GET", memory.mediaUrl, undefined, cookie);
    expect(file.status).toBe(200);
    expect(file.headers.get("Cache-Control")).toBe("private, no-store"); // never left in a shared cache for a guest to pick up
    expect((await h.call("GET", memory.mediaUrl)).status).toBe(410); // still sealed for guests
    expect((await h.upload(`/api/events/${event.id}/memories`, { type: "message", message: "Baru" }, null, cookie)).status).toBe(410);
    const own = await h.json(await h.call("GET", `/api/events/${event.id}`, undefined, cookie));
    expect(own.event).toMatchObject({ removesAt: REMOVES, removed: false });
  });
});

describe("day 60: everything goes, once", () => {
  it("keeps the data until the end of day 60, then deletes memories, files, comments, cover, frames and quiz, and keeps the orders", async () => {
    const h = harness();
    const { email, wedding, event, memory, cover, frame } = await setup(h, "foto");
    const stray = `memories/${event.id}/interrupted.jpg`;
    await env.MEDIA.put(stray, "x");
    const fileKey = `memories/${event.id}/${memory.id}.jpg`;
    expect(await env.MEDIA.head(fileKey)).not.toBeNull();

    for (const t of [EVENT_END + 15 * DAY, EVENT_END + 45 * DAY, REMOVES]) {
      await cleanup(env, t);
      expect(await memoriesOf(event.id)).toBe(1);
      expect(await env.MEDIA.head(cover)).not.toBeNull();
      expect((await eventRow(event.id)).removed_at).toBeNull();
    }

    h.clock.now = REMOVES + 4 * 3600_000; // the job the morning after day 60
    const cookie = await h.signIn(email);
    vi.spyOn(console, "log").mockImplementation(() => {});
    const result = await cleanup(env, h.clock.now);
    expect(result.events).toBeGreaterThanOrEqual(1);
    expect(await memoriesOf(event.id)).toBe(0);
    for (const key of [fileKey, stray, cover, frame]) expect(await env.MEDIA.head(key)).toBeNull();
    expect(await env.DB.prepare("SELECT 1 FROM comments WHERE memory_id = ?").bind(memory.id).first()).toBeNull();
    expect(await env.DB.prepare("SELECT 1 FROM reactions WHERE memory_id = ?").bind(memory.id).first()).toBeNull();
    const row = await eventRow(event.id);
    expect(row).toMatchObject({ cover_key: null, frame_key: null, removed_at: h.clock.now, deleted_at: null });
    expect(JSON.parse(row.settings_json)).toMatchObject({ quiz: [], thanks: "", autoApprove: "all" });
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM orders WHERE wedding_id = ?").bind(wedding.id).first<{ n: number }>())!.n).toBe(1);
    expect(await env.DB.prepare("SELECT 1 FROM weddings WHERE id = ?").bind(wedding.id).first()).not.toBeNull();

    // its address now says it was removed; nothing under it answers any more, for guests or the couple
    const gone = await h.call("GET", `/api/e/${event.slug}`);
    expect(gone.status).toBe(404);
    expect(await h.json(gone)).toEqual({ error: "removed" });
    expect((await h.call("GET", `/api/e/${event.slug}/memories`)).status).toBe(404);
    expect((await h.call("GET", `/api/codes/${event.eventCode.replace(/^#/, "")}`)).status).toBe(404);
    expect((await h.call("GET", `/api/events/${event.id}/memories`, undefined, cookie)).status).toBe(404);
    const mine = await h.json(await h.call("GET", `/api/weddings/${wedding.id}`, undefined, cookie));
    expect(mine.wedding.events.find((e: any) => e.id === event.id)).toMatchObject({ removed: true, removesAt: REMOVES });

    // idempotent: another run, or the same run twice, finds nothing left to do and changes nothing
    const again = await cleanup(env, h.clock.now + DAY);
    expect(await eventRow(event.id)).toMatchObject({ removed_at: h.clock.now });
    expect(again.memories).toBe(0);
  });

  it("removes a big backlog in batches, and finishes it on the next runs", async () => {
    const h = harness();
    const cookie = await h.signIn(`batch-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "B", partner2: "C", weddingDate: "2020-01-01" }, cookie));
    const ids = Array.from({ length: REMOVE_BATCH + 3 }, () => `batch-${uniq()}-${uniq()}`);
    // events from 2020, made at time 0 so they come first: nothing else in this file is due by mid-2020
    await env.DB.batch(ids.map((id, i) => env.DB.prepare("INSERT INTO events (id, wedding_id, slug, name, starts_at, created_at) VALUES (?, ?, ?, 'Lama', ?, ?)").bind(id, wedding.id, id, Date.parse("2020-01-01T10:00:00+08:00"), i)));
    await env.DB.batch(ids.map((id) => env.DB.prepare("INSERT INTO memories (id, event_id, type, message, status, created_at, expire_at) VALUES (?, ?, 'message', 'x', 'approved', 0, 0)").bind(`m-${id}`, id)));
    vi.spyOn(console, "log").mockImplementation(() => {});
    const now = Date.parse("2020-06-01T00:00:00+08:00");
    const removedCount = async () => (await env.DB.prepare(`SELECT COUNT(*) AS n FROM events WHERE removed_at IS NOT NULL AND id IN (${ids.map(() => "?").join(",")})`).bind(...ids).first<{ n: number }>())!.n;
    expect((await cleanup(env, now)).events).toBe(REMOVE_BATCH);
    expect(await removedCount()).toBe(REMOVE_BATCH);
    expect((await cleanup(env, now + DAY)).events).toBe(3);
    expect(await removedCount()).toBe(ids.length);
    expect((await cleanup(env, now + 2 * DAY)).events).toBe(0);
  });
});

describe("migration 0020", () => {
  it("restamps existing memories with the removal day of their event's date, or of the wedding date", async () => {
    const h = harness();
    const cookie = await h.signIn(`mig-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "M", partner2: "N", weddingDate: "2027-05-02" }, cookie));
    await env.DB.prepare("UPDATE entitlements SET event_slots = 2 WHERE wedding_id = ?").bind(wedding.id).run();
    const own = (await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Akad", date: "2027-04-20" }, cookie))).event;
    const fallback = (await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Resepsi" }, cookie))).event;
    for (const e of [own, fallback]) await env.DB.prepare("INSERT INTO memories (id, event_id, type, message, status, created_at, expire_at) VALUES (?, ?, 'message', 'x', 'approved', 0, 1)").bind(`mig-${e.id}`, e.id).run();
    await env.DB.prepare(migration.slice(migration.indexOf("UPDATE memories"))).run();
    const stamp = async (id: string) => (await env.DB.prepare("SELECT expire_at FROM memories WHERE event_id = ?").bind(id).first<{ expire_at: number }>())!.expire_at;
    expect(await stamp(own.id)).toBe(removalAt("2027-04-20"));
    expect(await stamp(fallback.id)).toBe(removalAt("2027-05-02"));
    expect(own.removesAt).toBe(removalAt("2027-04-20"));
  });
});
