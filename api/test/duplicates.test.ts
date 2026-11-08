import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { createApiStore } from "../../src/lib/api-store.js";
import { grantPackage } from "../src/lib/entitlements";
import { LIMITS } from "../../shared/limits";
import { harness, jpeg, uniq } from "./helpers";

type H = ReturnType<typeof harness>;

async function event(h: H) {
  const cookie = await h.signIn(`dup-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
  const { event: ev } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  await h.call("PATCH", `/api/events/${ev.id}`, { settings: { autoApprove: "all" } }, cookie);
  return { cookie, ev, wedding };
}
const count = async (eventId: string) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(eventId).first<{ n: number }>())!.n;
const files = async (eventId: string) => (await env.MEDIA.list({ prefix: `memories/${eventId}/` })).objects.length;
const send = (h: H, slug: string, fields: Record<string, string>, withFile = true) => h.upload(`/api/e/${slug}/memories`, fields, withFile ? jpeg() : null);
const ID = () => crypto.randomUUID();

describe("a send that got through but looked failed, then retried", () => {
  it("is stored ONCE when the retry carries the same id, and the retry is told it was already received", async () => {
    const h = harness();
    const { ev } = await event(h);
    const clientId = ID();
    const first = await send(h, ev.slug, { type: "photo", name: "Siti", clientId });
    const retry = await send(h, ev.slug, { type: "photo", name: "Siti", clientId });
    expect(first.status).toBe(201);
    expect(retry.status).toBe(200);
    const a = await h.json(first);
    const b = await h.json(retry);
    expect(b.memory.id).toBe(a.memory.id);
    expect(b.duplicate).toBe(true);
    expect(a.duplicate).toBeUndefined();
    expect(await count(ev.id)).toBe(1);
    expect(await files(ev.id)).toBe(1); // and no second file was left behind
  });

  it("is stored once however many copies arrive, even all at the same moment", async () => {
    const h = harness();
    const { ev } = await event(h);
    const clientId = ID();
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => send(h, ev.slug, { type: "photo", name: "Siti", clientId })));
    const bodies = await Promise.all(results.map((r) => h.json(r)));
    expect(new Set(bodies.map((x) => x.memory.id)).size).toBe(1);
    expect(results.map((r) => r.status).sort()).toContain(201);
    expect(await count(ev.id)).toBe(1);
    expect(await files(ev.id)).toBe(1);
  });

  it("still treats different ids as different memories, and sends with no id exactly as before", async () => {
    const h = harness();
    const { ev, wedding } = await event(h);
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    await send(h, ev.slug, { type: "photo", name: "A", clientId: ID() });
    await send(h, ev.slug, { type: "photo", name: "A", clientId: ID() });
    await send(h, ev.slug, { type: "photo", name: "A" });
    await send(h, ev.slug, { type: "photo", name: "A" });
    expect(await count(ev.id)).toBe(4);
  });

  it("scopes an id to its event, so the same id in two events is two memories", async () => {
    const h = harness();
    const one = await event(h);
    const two = await event(h);
    const clientId = ID();
    expect((await send(h, one.ev.slug, { type: "message", message: "hi", clientId }, false)).status).toBe(201);
    expect((await send(h, two.ev.slug, { type: "message", message: "hi", clientId }, false)).status).toBe(201);
  });

  it("works for written wishes as well as files", async () => {
    const h = harness();
    const { ev } = await event(h);
    const clientId = ID();
    await send(h, ev.slug, { type: "message", name: "Ali", message: "Tahniah", clientId }, false);
    await send(h, ev.slug, { type: "message", name: "Ali", message: "Tahniah", clientId }, false);
    expect(await count(ev.id)).toBe(1);
  });

  it("hands back the original even after the wall has filled up, rather than refusing a memory that is already there", async () => {
    const h = harness();
    const { ev } = await event(h);
    await env.DB.prepare("UPDATE entitlements SET photo_cap = 1 WHERE wedding_id = (SELECT wedding_id FROM events WHERE id = ?)").bind(ev.id).run();
    const clientId = ID();
    expect((await send(h, ev.slug, { type: "photo", name: "A", clientId })).status).toBe(201); // takes the only slot
    expect((await send(h, ev.slug, { type: "photo", name: "B", clientId: ID() })).status).toBe(403); // a different photo is refused...
    expect((await send(h, ev.slug, { type: "photo", name: "A", clientId })).status).toBe(200); // ...but the retry of the first is not
    const limits = LIMITS as { maxMemoriesPerEvent: number };
    const original = limits.maxMemoriesPerEvent;
    limits.maxMemoriesPerEvent = 1;
    try {
      expect((await send(h, ev.slug, { type: "photo", name: "A", clientId })).status).toBe(200); // nor when the event hits its hard ceiling
    } finally {
      limits.maxMemoriesPerEvent = original;
    }
  });

  it("rejects an id that is not a plausible id", async () => {
    const h = harness();
    const { ev } = await event(h);
    for (const clientId of ["short", "has spaces in it", "x".repeat(65), "bad;chars;here"]) {
      expect((await send(h, ev.slug, { type: "photo", name: "A", clientId })).status, clientId).toBe(400);
    }
  });
});

describe("a comment that got through but looked failed, then retried", () => {
  const post = (h: H, slug: string, id: string, body: object) => h.call("POST", `/api/e/${slug}/memories/${id}/comments`, body);

  async function memory(h: H) {
    const { ev } = await event(h);
    const m = await h.json(await send(h, ev.slug, { type: "message", message: "hi" }, false));
    return { slug: ev.slug, id: m.memory.id as string };
  }
  const comments = async (id: string) => (await env.DB.prepare("SELECT COUNT(*) AS n FROM comments WHERE memory_id = ?").bind(id).first<{ n: number }>())!.n;

  it("is stored once, and the retry gets the original comment back", async () => {
    const h = harness();
    const m = await memory(h);
    const clientId = ID();
    const first = await post(h, m.slug, m.id, { name: "Ali", text: "Cantik!", clientId });
    const retry = await post(h, m.slug, m.id, { name: "Ali", text: "Cantik!", clientId });
    expect([first.status, retry.status]).toEqual([201, 200]);
    const a = await h.json(first);
    const b = await h.json(retry);
    expect(b.comment.id).toBe(a.comment.id);
    expect(b.duplicate).toBe(true);
    expect(await comments(m.id)).toBe(1);
  });

  it("stores once when copies arrive together, and keeps comments without an id as separate comments", async () => {
    const h = harness();
    const m = await memory(h);
    const clientId = ID();
    await Promise.all([1, 2, 3, 4].map(() => post(h, m.slug, m.id, { name: "Ali", text: "Cantik!", clientId })));
    expect(await comments(m.id)).toBe(1);
    await post(h, m.slug, m.id, { name: "Ali", text: "Cantik!" });
    await post(h, m.slug, m.id, { name: "Ali", text: "Cantik!" });
    expect(await comments(m.id)).toBe(3);
  });

  it("rejects an implausible id", async () => {
    const h = harness();
    const m = await memory(h);
    expect((await post(h, m.slug, m.id, { name: "A", text: "b", clientId: "no" })).status).toBe(400);
  });
});

describe("the store: a send whose answer is lost on the way back", () => {
  it("is not stored twice when the phone sends it again, because it reuses its id", async () => {
    const h = harness();
    const { ev } = await event(h);
    let lose = true;
    const lossy = (async (url: string, init: RequestInit = {}) => {
      const res = await h.app.request(url, { ...init, headers: { ...(init.headers as object), "cf-connecting-ip": h.ip } }, env); // the server DOES process it
      if (lose && init.method === "POST") { lose = false; throw new TypeError("Failed to fetch"); } // but the phone never hears back
      return res;
    }) as unknown as typeof fetch;
    const store = createApiStore({ base: "https://kenang.test", fetch: lossy, storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} } });
    const memoryToSend = { type: "photo", name: "Siti", clientId: ID() };
    await expect(store.addMemory(ev.slug, memoryToSend, new Blob([jpeg(100)], { type: "image/jpeg" }))).rejects.toBeInstanceOf(TypeError);
    expect(await count(ev.id)).toBe(1); // it did get through
    await expect(store.addMemory(ev.slug, memoryToSend, new Blob([jpeg(100)], { type: "image/jpeg" }))).resolves.toBeTruthy();
    expect(await count(ev.id)).toBe(1); // and the retry did not add another
  });
});
