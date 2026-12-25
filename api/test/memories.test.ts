import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { LIMITS } from "../../shared/limits";
import { cleanup } from "../src/lib/cleanup";
import { grantPackage } from "../src/lib/entitlements";
import { syncExpiry } from "../src/lib/events";
import { GUEST_RATE } from "../src/routes/memories";
import { harness, jpeg, mp4, ogg, png, uniq, webm } from "./helpers";

type H = ReturnType<typeof harness>;

/** A wedding on 15 Jan 2027, one event, the couple signed in. The test clock is 15 Jan 2027, so the window is open. */
async function setup(h: H, pkg: "preview" | "foto" = "preview", settings: object = {}) {
  const cookie = await h.signIn(`mem-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" }, cookie));
  if (pkg !== "preview") await grantPackage(env.DB, wedding.id, pkg, h.clock.now);
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  if (Object.keys(settings).length) await h.call("PATCH", `/api/events/${event.id}`, { settings }, cookie);
  return { cookie, wedding, event };
}

const guestPost = (h: H, slug: string, fields: Record<string, string>, file?: File | null) => h.upload(`/api/e/${slug}/memories`, fields, file);
const photo = (h: H, slug: string, extra: Record<string, string> = {}, file: File = jpeg()) => guestPost(h, slug, { type: "photo", name: "Siti", ...extra }, file);
const objects = async (eventId: string) => (await env.MEDIA.list({ prefix: `memories/${eventId}/` })).objects.length;
const approveAll = (h: H, cookie: string, eventId: string, ids: string[]) => h.call("POST", `/api/events/${eventId}/memories/status`, { ids, status: "approved" }, cookie);

describe("guest upload", () => {
  it("stores a photo as pending, with the file in R2, and keeps it off the public list", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const res = await photo(h, event.slug, { message: "Tahniah!", prompt: "Nasihat" });
    expect(res.status).toBe(201);
    const { memory } = await h.json(res);
    expect(memory).toMatchObject({ type: "photo", name: "Siti", message: "Tahniah!", prompt: "Nasihat", status: "pending", source: "guest", private: false });
    expect(memory.mediaUrl).toBe(`/media/${event.slug}/${memory.id}`);
    expect(await objects(event.id)).toBe(1);

    expect((await h.json(await h.call("GET", `/api/e/${event.slug}/memories`))).memories).toEqual([]);
    const mine = await h.json(await h.call("GET", `/api/events/${event.id}/memories`, undefined, cookie));
    expect(mine.memories.map((m: any) => m.id)).toEqual([memory.id]);
    expect(mine.counts).toEqual({ pending: 1, approved: 0, rejected: 0 });
  });

  it("follows the couple's auto-approve setting", async () => {
    const all = harness();
    const a = await setup(all, "preview", { autoApprove: "all" });
    expect((await all.json(await photo(all, a.event.slug))).memory.status).toBe("approved");

    const text = harness();
    const t = await setup(text, "preview", { autoApprove: "text" });
    expect((await text.json(await guestPost(text, t.event.slug, { type: "message", message: "Doa" }))).memory.status).toBe("approved");
    expect((await text.json(await photo(text, t.event.slug))).memory.status).toBe("pending");
  });

  it("takes a written message without a file, and refuses an empty one or one with a file", async () => {
    const h = harness();
    const { event } = await setup(h);
    expect((await guestPost(h, event.slug, { type: "message", message: "Semoga bahagia" })).status).toBe(201);
    expect((await guestPost(h, event.slug, { type: "message", message: "   " })).status).toBe(400);
    expect((await guestPost(h, event.slug, { type: "message", message: "x" }, jpeg())).status).toBe(400);
  });

  it("refuses unknown events, closed uploads, and an event past its window", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    expect((await photo(h, "no-such-event")).status).toBe(404);
    await h.call("PATCH", `/api/events/${event.id}`, { acceptingUploads: false }, cookie);
    const closed = await photo(h, event.slug);
    expect(closed.status).toBe(403);
    expect(await h.json(closed)).toEqual({ error: "uploads_closed" });
    await h.call("PATCH", `/api/events/${event.id}`, { acceptingUploads: true }, cookie);
    h.clock.now = Date.parse("2027-01-15T23:59:59+08:00") + 3 * 86_400_000 + 1;
    expect((await photo(h, event.slug)).status).toBe(410);
  });

  it("checks the file itself, not the label the browser gave it", async () => {
    const h = harness();
    const { event } = await setup(h);
    const lie = new File([new TextEncoder().encode("<script>alert(1)</script> not an image at all")], "x.jpg", { type: "image/jpeg" });
    expect((await photo(h, event.slug, {}, lie)).status).toBe(415);
    expect((await photo(h, event.slug, {}, mp4("video/mp4"))).status).toBe(415); // a video sent as a photo
    expect((await photo(h, event.slug, {}, new File([jpeg()], "a.jpg", { type: "text/html" }))).status).toBe(415); // true bytes, wrong claim
    expect((await guestPost(h, event.slug, { type: "voice" }, jpeg())).status).toBe(415);
    expect(await objects(event.id)).toBe(0);
  });

  it("accepts the formats the app produces", async () => {
    const h = harness();
    const { event } = await setup(h, "foto");
    expect((await photo(h, event.slug, {}, png())).status).toBe(201);
    expect((await guestPost(h, event.slug, { type: "strip" }, jpeg())).status).toBe(201);
    expect((await guestPost(h, event.slug, { type: "voice" }, webm("audio/webm"))).status).toBe(201);
    expect((await guestPost(h, event.slug, { type: "voice" }, mp4("audio/mp4"))).status).toBe(201);
    expect((await guestPost(h, event.slug, { type: "voice" }, ogg())).status).toBe(201);
    expect((await guestPost(h, event.slug, { type: "video" }, webm("video/webm"))).status).toBe(201);
    expect((await guestPost(h, event.slug, { type: "boomerang" }, mp4("video/mp4"))).status).toBe(201);
    expect((await guestPost(h, event.slug, { type: "voice" }, webm("video/webm"))).status).toBe(415); // voice must be declared audio
  });

  it("enforces size limits per kind and requires a file for media types", async () => {
    const h = harness();
    const { event } = await setup(h, "foto");
    const big = (n: number) => new File([new Uint8Array(n)], "a.jpg", { type: "image/jpeg" });
    expect((await photo(h, event.slug, {}, jpeg(LIMITS.imageBytes + 1))).status).toBe(413);
    expect((await guestPost(h, event.slug, { type: "voice" }, ogg(LIMITS.audioBytes + 1))).status).toBe(413);
    expect((await guestPost(h, event.slug, { type: "video" }, mp4("video/mp4", LIMITS.videoBytes + 1))).status).toBe(413);
    expect((await guestPost(h, event.slug, { type: "video" }, mp4("video/mp4", LIMITS.videoBytes))).status).toBe(201);
    expect((await guestPost(h, event.slug, { type: "photo" }, null)).status).toBe(400);
    expect((await guestPost(h, event.slug, { type: "photo" }, big(0))).status).toBe(400);
  });

  it("validates fields", async () => {
    const h = harness();
    const { event } = await setup(h);
    expect((await photo(h, event.slug, { name: "x".repeat(LIMITS.name + 1) })).status).toBe(400);
    expect((await photo(h, event.slug, { message: "x".repeat(LIMITS.message + 1) })).status).toBe(400);
    expect((await guestPost(h, event.slug, { type: "hologram" }, jpeg())).status).toBe(400);
    expect((await guestPost(h, event.slug, { name: "no type" }, jpeg())).status).toBe(400);
    const json = await h.call("POST", `/api/e/${event.slug}/memories`, { type: "photo" });
    expect(json.status).toBe(400);
  });

  it("allows video, boomerang and voice on the free event as well as paid packages", async () => {
    const h = harness();
    const free = await setup(h, "preview");
    const denied = await guestPost(h, free.event.slug, { type: "video" }, mp4("video/mp4"));
    expect(denied.status).toBe(201);
    expect((await h.json(denied)).memory.type).toBe("video");
    expect((await guestPost(h, free.event.slug, { type: "voice" }, ogg())).status).toBe(201); // free events include voice notes too

    const mid = await setup(h, "foto");
    expect((await guestPost(h, mid.event.slug, { type: "video" }, mp4("video/mp4"))).status).toBe(201);
    expect((await guestPost(h, mid.event.slug, { type: "boomerang" }, mp4("video/mp4"))).status).toBe(201); // both paid packages have every feature

    const top = await setup(h, "foto");
    expect((await guestPost(h, top.event.slug, { type: "boomerang" }, mp4("video/mp4"))).status).toBe(201);
  });

  it("stops at the package's photo limit and frees a slot when a photo is rejected", async () => {
    const h = harness();
    const { cookie, event } = await setup(h, "foto");
    await env.DB.prepare("UPDATE entitlements SET photo_cap = 3 WHERE wedding_id = (SELECT wedding_id FROM events WHERE id = ?)").bind(event.id).run();
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) ids.push((await h.json(await photo(h, event.slug))).memory.id);
    const full = await photo(h, event.slug);
    expect(full.status).toBe(403);
    expect(await h.json(full)).toEqual({ error: "photo_limit" });
    expect(await objects(event.id)).toBe(3); // the refused upload left no file behind
    expect((await guestPost(h, event.slug, { type: "message", message: "still fine" })).status).toBe(201); // only photos are capped

    await h.call("POST", `/api/events/${event.id}/memories/status`, { ids: [ids[0]], status: "rejected" }, cookie);
    expect((await photo(h, event.slug)).status).toBe(201);
  });

  it("never lets a crowd overshoot the photo limit", async () => {
    const h = harness();
    const { event } = await setup(h);
    await env.DB.prepare("UPDATE entitlements SET photo_cap = 2 WHERE wedding_id = (SELECT wedding_id FROM events WHERE id = ?)").bind(event.id).run();
    const results = await Promise.all([1, 2, 3, 4, 5].map(() => photo(h, event.slug)));
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(2);
    expect(statuses.filter((s) => s === 403)).toHaveLength(3);
    const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(event.id).first<{ n: number }>();
    expect(n?.n).toBe(2);
    expect(await objects(event.id)).toBe(2);
  });

  it("has a hard ceiling per event whatever the package", async () => {
    const h = harness();
    const { event } = await setup(h, "foto");
    const limits = LIMITS as { maxMemoriesPerEvent: number };
    const original = limits.maxMemoriesPerEvent;
    limits.maxMemoriesPerEvent = 2;
    try {
      expect((await guestPost(h, event.slug, { type: "message", message: "1" })).status).toBe(201);
      expect((await guestPost(h, event.slug, { type: "message", message: "2" })).status).toBe(201);
      const res = await guestPost(h, event.slug, { type: "message", message: "3" });
      expect(res.status).toBe(403);
      expect(await h.json(res)).toEqual({ error: "event_full" });
    } finally {
      limits.maxMemoriesPerEvent = original;
    }
  });

  it("slows down a flood from one address", async () => {
    const h = harness();
    const { event } = await setup(h, "foto");
    let last = 0;
    for (let i = 0; i <= GUEST_RATE.uploadIp; i++) last = (await guestPost(h, event.slug, { type: "message", message: `m${i}` })).status;
    expect(last).toBe(429);
  }, 30_000);   // 301 uploads through the real API: about 0.5 s here, but past 5 s on a busy CI runner
});

describe("private blessings", () => {
  it("are visible only to the couple, never on the wall or in the media route", async () => {
    const h = harness();
    const { cookie, event } = await setup(h, "preview", { autoApprove: "all" });
    const res = await guestPost(h, event.slug, { type: "voice", private: "1", name: "Mak" }, ogg());
    expect(res.status).toBe(201);
    const { memory } = await h.json(res);
    expect(memory).toMatchObject({ private: true, status: "approved" });

    expect((await h.json(await h.call("GET", `/api/e/${event.slug}/memories`))).memories).toEqual([]);
    expect((await h.call("GET", memory.mediaUrl)).status).toBe(404);
    const owner = await h.call("GET", memory.mediaUrl, undefined, cookie);
    expect(owner.status).toBe(200);
    expect(owner.headers.get("cache-control")).toBe("private, no-store");
    const list = await h.json(await h.call("GET", `/api/events/${event.id}/memories`, undefined, cookie));
    expect(list.memories[0]).toMatchObject({ id: memory.id, private: true });
    // nobody can react to or comment on it
    expect((await h.call("PUT", `/api/e/${event.slug}/memories/${memory.id}/reaction`, { deviceId: "device-0001", emoji: "❤️" })).status).toBe(404);
    expect((await h.call("POST", `/api/e/${event.slug}/memories/${memory.id}/comments`, { name: "A", text: "b" })).status).toBe(404);
  });

  it("are only for voice and video", async () => {
    const h = harness();
    const { event } = await setup(h);
    expect((await guestPost(h, event.slug, { type: "photo", private: "1" }, jpeg())).status).toBe(400);
    expect((await guestPost(h, event.slug, { type: "message", message: "x", private: "1" })).status).toBe(400);
  });
});

describe("public list", () => {
  it("lists approved memories newest first, with reaction counts, and pages with a cursor", async () => {
    const h = harness();
    const { cookie, event } = await setup(h, "foto");
    const ids: string[] = [];
    for (let i = 0; i < 5; i++) {
      h.clock.now += 1000;
      ids.push((await h.json(await guestPost(h, event.slug, { type: "message", message: `m${i}` }))).memory.id);
    }
    await approveAll(h, cookie, event.id, ids.slice(0, 4));
    await h.call("PUT", `/api/e/${event.slug}/memories/${ids[3]}/reaction`, { deviceId: "device-0001", emoji: "❤️" });
    await h.call("PUT", `/api/e/${event.slug}/memories/${ids[3]}/reaction`, { deviceId: "device-0002", emoji: "🔥" });

    const first = await h.json(await h.call("GET", `/api/e/${event.slug}/memories?limit=3`));
    expect(first.memories.map((m: any) => m.message)).toEqual(["m3", "m2", "m1"]);
    expect(first.memories[0]).toMatchObject({ reactions: { "❤️": 1, "🔥": 1 }, hearts: 2 });
    expect(first.nextCursor).toBeTruthy();
    const second = await h.json(await h.call("GET", `/api/e/${event.slug}/memories?limit=3&cursor=${first.nextCursor}`));
    expect(second.memories.map((m: any) => m.message)).toEqual(["m0"]);
    expect(second.nextCursor).toBeNull();
  });

  it("is edge-cached briefly, ignores a malformed cursor, and closes after the window", async () => {
    const h = harness();
    const { event } = await setup(h);
    const res = await h.call("GET", `/api/e/${event.slug}/memories?cursor=garbage&limit=abc`);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("s-maxage=3");
    h.clock.now = Date.parse("2027-01-15T23:59:59+08:00") + 3 * 86_400_000 + 1;
    expect((await h.call("GET", `/api/e/${event.slug}/memories`)).status).toBe(410);
    expect((await h.call("GET", "/api/e/nope/memories")).status).toBe(404);
  });
});

describe("media", () => {
  async function approvedPhoto(h: H) {
    const s = await setup(h, "preview", { autoApprove: "all" });
    const { memory } = await h.json(await photo(h, s.event.slug, {}, jpeg(100)));
    return { ...s, memory };
  }

  it("serves an approved file to anyone with safe headers", async () => {
    const h = harness();
    const { memory } = await approvedPhoto(h);
    const res = await h.call("GET", memory.mediaUrl);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("accept-ranges")).toBe("bytes");
    expect(res.headers.get("cache-control")).toBe("public, max-age=300");
    expect((await res.arrayBuffer()).byteLength).toBe(100);
  });

  it("supports Range requests, which Safari needs to play video", async () => {
    const h = harness();
    const { memory } = await approvedPhoto(h);
    const part = await h.call("GET", memory.mediaUrl, undefined, undefined, { Range: "bytes=0-9" });
    expect(part.status).toBe(206);
    expect(part.headers.get("content-range")).toBe("bytes 0-9/100");
    expect((await part.arrayBuffer()).byteLength).toBe(10);
    const tail = await h.call("GET", memory.mediaUrl, undefined, undefined, { Range: "bytes=-5" });
    expect(tail.status).toBe(206);
    expect(tail.headers.get("content-range")).toBe("bytes 95-99/100");
  });

  it("hides pending and rejected files from the public but not from the couple", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const { memory } = await h.json(await photo(h, event.slug));
    expect((await h.call("GET", memory.mediaUrl)).status).toBe(404);
    expect((await h.call("GET", memory.mediaUrl, undefined, cookie)).status).toBe(200);
    await approveAll(h, cookie, event.id, [memory.id]);
    expect((await h.call("GET", memory.mediaUrl)).status).toBe(200);
    await h.call("POST", `/api/events/${event.id}/memories/status`, { ids: [memory.id], status: "rejected" }, cookie);
    expect((await h.call("GET", memory.mediaUrl)).status).toBe(404);
    const stranger = await h.signIn(`other-${uniq()}@example.com`);
    expect((await h.call("GET", memory.mediaUrl, undefined, stranger)).status).toBe(404);
  });

  it("404s for unknown files and 410s for the public once the window has closed", async () => {
    const h = harness();
    const { cookie, memory } = await approvedPhoto(h);
    expect((await h.call("GET", `/media/nope/${memory.id}`)).status).toBe(404);
    h.clock.now = Date.parse("2027-01-15T23:59:59+08:00") + 3 * 86_400_000 + 1;
    expect((await h.call("GET", memory.mediaUrl)).status).toBe(410);
    expect((await h.call("GET", memory.mediaUrl, undefined, cookie)).status).toBe(200);
  });
});

describe("reactions and comments", () => {
  async function approved(h: H) {
    const s = await setup(h, "preview", { autoApprove: "all" });
    const { memory } = await h.json(await guestPost(h, s.event.slug, { type: "message", message: "Selamat" }));
    return { ...s, memory, base: `/api/e/${s.event.slug}/memories/${memory.id}` };
  }

  it("keeps one reaction per device: add, switch, remove, and count devices separately", async () => {
    const h = harness();
    const { base } = await approved(h);
    const put = async (deviceId: string, emoji: string | null) => h.json(await h.call("PUT", `${base}/reaction`, { deviceId, emoji }));
    expect(await put("device-0001", "❤️")).toMatchObject({ reactions: { "❤️": 1 }, hearts: 1, mine: "❤️" });
    expect(await put("device-0001", "🔥")).toMatchObject({ reactions: { "🔥": 1 }, hearts: 1 }); // switched, not added
    expect(await put("device-0002", "🔥")).toMatchObject({ reactions: { "🔥": 2 }, hearts: 2 });
    expect(await put("device-0001", null)).toMatchObject({ reactions: { "🔥": 1 }, hearts: 1, mine: null });
  });

  it("only accepts the seven app reactions and a sane device id", async () => {
    const h = harness();
    const { base } = await approved(h);
    for (const emoji of ["👍", "", "x"]) expect((await h.call("PUT", `${base}/reaction`, { deviceId: "device-0001", emoji })).status).toBe(400);
    for (const deviceId of ["short", "has spaces here", "x".repeat(65)]) expect((await h.call("PUT", `${base}/reaction`, { deviceId, emoji: "❤️" })).status).toBe(400);
    expect((await h.call("PUT", `${base}/reaction`, { deviceId: "device-0001", emoji: "❤️", extra: 1 })).status).toBe(400);
  });

  it("does not allow reacting to a pending memory or after the window", async () => {
    const h = harness();
    const { event } = await setup(h);
    const { memory } = await h.json(await photo(h, event.slug));
    expect((await h.call("PUT", `/api/e/${event.slug}/memories/${memory.id}/reaction`, { deviceId: "device-0001", emoji: "❤️" })).status).toBe(404);
    const live = await approved(h);
    h.clock.now = Date.parse("2027-01-15T23:59:59+08:00") + 3 * 86_400_000 + 1;
    expect((await h.call("PUT", `${live.base}/reaction`, { deviceId: "device-0001", emoji: "❤️" })).status).toBe(410);
  });

  it("adds and lists comments with the app's length limits", async () => {
    const h = harness();
    const { base } = await approved(h);
    const posted = await h.call("POST", `${base}/comments`, { name: "Ali", text: "Cantik!" });
    expect(posted.status).toBe(201);
    h.clock.now += 1000;
    await h.call("POST", `${base}/comments`, { name: "Siti", text: "Tahniah" });
    const list = await h.json(await h.call("GET", `${base}/comments`));
    expect(list.comments.map((c: any) => `${c.name}:${c.text}`)).toEqual(["Ali:Cantik!", "Siti:Tahniah"]);
    expect((await h.call("POST", `${base}/comments`, { name: "x".repeat(41), text: "a" })).status).toBe(400);
    expect((await h.call("POST", `${base}/comments`, { name: "a", text: "x".repeat(201) })).status).toBe(400);
    expect((await h.call("POST", `${base}/comments`, { name: "a", text: "   " })).status).toBe(400);
  });

  it("lets only the couple delete a comment", async () => {
    const h = harness();
    const { cookie, event, base } = await approved(h);
    const { comment } = await h.json(await h.call("POST", `${base}/comments`, { name: "Ali", text: "Hi" }));
    const stranger = await h.signIn(`x-${uniq()}@example.com`);
    expect((await h.call("DELETE", `/api/events/${event.id}/comments/${comment.id}`, undefined, stranger)).status).toBe(404);
    expect((await h.call("DELETE", `/api/events/${event.id}/comments/${comment.id}`, undefined, cookie)).status).toBe(200);
    expect((await h.json(await h.call("GET", `${base}/comments`))).comments).toEqual([]);
  });
});

describe("couple's moderation", () => {
  it("lists by status and approves, rejects and un-approves in bulk", async () => {
    const h = harness();
    const { cookie, event } = await setup(h, "foto");
    const ids: string[] = [];
    for (let i = 0; i < 4; i++) {
      h.clock.now += 1000;
      ids.push((await h.json(await guestPost(h, event.slug, { type: "message", message: `m${i}` }))).memory.id);
    }
    const res = await approveAll(h, cookie, event.id, ids.slice(0, 3));
    expect(await h.json(res)).toEqual({ updated: 3 });
    await h.call("POST", `/api/events/${event.id}/memories/status`, { ids: [ids[2]], status: "rejected" }, cookie);
    const pending = await h.json(await h.call("GET", `/api/events/${event.id}/memories?status=pending`, undefined, cookie));
    expect(pending.memories.map((m: any) => m.id)).toEqual([ids[3]]);
    expect(pending.counts).toEqual({ pending: 1, approved: 2, rejected: 1 });
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}/memories`))).memories).toHaveLength(2);
    await h.call("POST", `/api/events/${event.id}/memories/status`, { ids: [ids[0]], status: "pending" }, cookie);
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}/memories`))).memories).toHaveLength(1);
  });

  it("changes only this event's memories, and validates the request", async () => {
    const h = harness();
    const mine = await setup(h);
    const other = await setup(h);
    const { memory } = await h.json(await photo(h, other.event.slug));
    const res = await approveAll(h, mine.cookie, mine.event.id, [memory.id]);
    expect(await h.json(res)).toEqual({ updated: 0 });
    expect((await h.json(await h.call("GET", `/api/events/${other.event.id}/memories`, undefined, other.cookie))).counts.pending).toBe(1);
    expect((await h.call("POST", `/api/events/${mine.event.id}/memories/status`, { ids: [], status: "approved" }, mine.cookie)).status).toBe(400);
    expect((await h.call("POST", `/api/events/${mine.event.id}/memories/status`, { ids: ["a"], status: "deleted" }, mine.cookie)).status).toBe(400);
    const tooMany = Array.from({ length: LIMITS.bulkStatusMax + 1 }, (_, i) => `id-${i}`);
    expect((await h.call("POST", `/api/events/${mine.event.id}/memories/status`, { ids: tooMany, status: "approved" }, mine.cookie)).status).toBe(400);
  });

  it("handles a bulk change larger than D1's 100 bound-value limit", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const now = h.clock.now;
    const ids = Array.from({ length: 120 }, (_, i) => `bulk-${i}`);
    await env.DB.batch(ids.map((id) => env.DB.prepare("INSERT INTO memories (id, event_id, type, message, status, created_at, expire_at) VALUES (?, ?, 'message', 'x', 'pending', ?, ?)").bind(id, event.id, now, now + 1e9)));
    expect(await h.json(await approveAll(h, cookie, event.id, ids))).toEqual({ updated: 120 });
  });

  it("keeps everyone else's events private", async () => {
    const h = harness();
    const a = await setup(h);
    const b = await setup(h);
    expect((await h.call("GET", `/api/events/${a.event.id}/memories`, undefined, b.cookie)).status).toBe(404);
    expect((await h.call("GET", `/api/events/${a.event.id}/memories`)).status).toBe(401);
    expect((await h.call("DELETE", `/api/events/${a.event.id}/memories/x`, undefined, b.cookie)).status).toBe(404);
    expect((await h.upload(`/api/events/${a.event.id}/memories`, { type: "message", message: "hi" }, null, b.cookie)).status).toBe(404);
  });

  it("deletes a memory with its file, reactions and comments", async () => {
    const h = harness();
    const { cookie, event } = await setup(h, "preview", { autoApprove: "all" });
    const { memory } = await h.json(await photo(h, event.slug));
    const base = `/api/e/${event.slug}/memories/${memory.id}`;
    await h.call("PUT", `${base}/reaction`, { deviceId: "device-0001", emoji: "❤️" });
    await h.call("POST", `${base}/comments`, { name: "A", text: "b" });
    expect(await objects(event.id)).toBe(1);
    expect((await h.call("DELETE", `/api/events/${event.id}/memories/${memory.id}`, undefined, cookie)).status).toBe(200);
    expect(await objects(event.id)).toBe(0);
    expect(await countFor(event.id)).toBe(0);
    for (const table of ["reactions", "comments"]) {
      const left = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE memory_id = ?`).bind(memory.id).first<{ n: number }>();
      expect(left?.n, table).toBe(0);
    }
    expect((await h.call("DELETE", `/api/events/${event.id}/memories/${memory.id}`, undefined, cookie)).status).toBe(404);
  });

  it("lets the couple add their own approved throwback photo", async () => {
    const h = harness();
    const { cookie, event } = await setup(h);
    const res = await h.upload(`/api/events/${event.id}/memories`, { type: "photo", name: "Pengantin" }, jpeg(), cookie);
    expect(res.status).toBe(201);
    expect((await h.json(res)).memory).toMatchObject({ status: "approved", source: "couple" });
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}/memories`))).memories).toHaveLength(1);
  });
});

async function countFor(eventId: string) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(eventId).first<{ n: number }>();
  return r?.n ?? 0;
}

describe("expiry and cleanup", () => {
  const dayAfter = (days: number) => Date.parse("2027-01-15T23:59:59+08:00") + days * 86_400_000;

  it("locks each wall at its package's window, but deletes data, files included, only 60 days after the event", async () => {
    const h = harness();
    const old = await setup(h, "preview", { autoApprove: "all" });
    const fresh = await setup(h, "foto", { autoApprove: "all" });
    await photo(h, old.event.slug);
    await photo(h, fresh.event.slug);
    expect(await objects(old.event.id)).toBe(1);

    h.clock.now = dayAfter(4); // preview locked after 3 days, foto runs 14
    expect((await h.call("GET", `/api/e/${old.event.slug}/memories`)).status).toBe(410);
    expect((await h.call("GET", `/api/e/${fresh.event.slug}/memories`)).status).toBe(200);
    await cleanup(env, dayAfter(4));
    expect(await objects(old.event.id)).toBe(1); // locked, not deleted
    expect(await countFor(old.event.id)).toBe(1);
    await cleanup(env, dayAfter(60)); // the last second of day 60: still there
    expect(await countFor(old.event.id)).toBe(1);
    // other tests in this file leave events on the same date; each run removes a batch of them, so run until nothing is left
    let removed = 0;
    for (let run = 0; run < 20; run++) { const r = await cleanup(env, dayAfter(60) + 1); removed += r.memories; if (!r.events) break; }
    expect(removed).toBeGreaterThanOrEqual(2);
    for (const e of [old.event, fresh.event]) {
      expect(await objects(e.id)).toBe(0);
      expect(await countFor(e.id)).toBe(0);
    }
  });

  it("purges an event deleted more than 30 days ago but keeps its slot used", async () => {
    const h = harness();
    const { cookie, wedding, event } = await setup(h, "foto", { autoApprove: "all" });
    await photo(h, event.slug);
    // Keep the memory's own window open far into the future, so only the deleted-event rule can remove it.
    await env.DB.prepare("UPDATE memories SET expire_at = ? WHERE event_id = ?").bind(h.clock.now + 1e12, event.id).run();
    await h.call("DELETE", `/api/events/${event.id}`, undefined, cookie);
    await cleanup(env, h.clock.now + 29 * 86_400_000);
    expect(await countFor(event.id)).toBe(1); // still inside the 30 day recovery period
    await cleanup(env, h.clock.now + 31 * 86_400_000);
    expect(await countFor(event.id)).toBe(0);
    expect(await objects(event.id)).toBe(0);
    const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM events WHERE wedding_id = ?").bind(wedding.id).first<{ n: number }>();
    expect(row?.n).toBe(1);
  });

  it("keeps existing memories' removal day when the wedding is upgraded (it is the same for every package)", async () => {
    const h = harness();
    const { event, wedding } = await setup(h, "preview", { autoApprove: "all" });
    await photo(h, event.slug);
    const before = await env.DB.prepare("SELECT expire_at FROM memories WHERE event_id = ?").bind(event.id).first<{ expire_at: number }>();
    expect(before?.expire_at).toBe(dayAfter(60));
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    await syncExpiry(env.DB, wedding.id);
    const after = await env.DB.prepare("SELECT expire_at FROM memories WHERE event_id = ?").bind(event.id).first<{ expire_at: number }>();
    expect(after?.expire_at).toBe(dayAfter(60));
    await cleanup(env, dayAfter(5));
    expect(await countFor(event.id)).toBe(1);
  });

  it("moves memories' removal day when the couple changes the event date", async () => {
    const h = harness();
    const { cookie, event } = await setup(h, "foto", { autoApprove: "all" });
    await photo(h, event.slug);
    await h.call("PATCH", `/api/events/${event.id}`, { date: "2027-02-15" }, cookie);
    const row = await env.DB.prepare("SELECT expire_at FROM memories WHERE event_id = ?").bind(event.id).first<{ expire_at: number }>();
    expect(row?.expire_at).toBe(Date.parse("2027-02-15T23:59:59+08:00") + 60 * 86_400_000);
  });

  it("prunes counters, stale codes and expired sessions", async () => {
    const h = harness();
    const now = h.clock.now;
    await env.DB.batch([
      env.DB.prepare("INSERT INTO rate_limits (key, window_start, count) VALUES ('old', ?, 1)").bind(now - 3 * 86_400_000),
      env.DB.prepare("INSERT INTO rate_limits (key, window_start, count) VALUES ('new', ?, 1)").bind(now),
      env.DB.prepare("INSERT INTO otp_codes (email, code_hash, expires_at, created_at) VALUES ('stale@example.com', 'x', ?, ?)").bind(now - 2 * 86_400_000, now - 2 * 86_400_000)
    ]);
    await cleanup(env, now);
    const keys = (await env.DB.prepare("SELECT key FROM rate_limits WHERE key IN ('old','new')").all<{ key: string }>()).results.map((r) => r.key);
    expect(keys).toEqual(["new"]);
    expect(await env.DB.prepare("SELECT 1 FROM otp_codes WHERE email = 'stale@example.com'").first()).toBeNull();
  });
});

it("changes approval for future submissions only and keeps counts correct through moderation and deletion", async () => {
  const h = harness();
  const { cookie, event } = await setup(h);
  const first = (await h.json(await photo(h, event.slug))).memory;
  const second = (await h.json(await guestPost(h, event.slug, { type: "message", message: "Waiting wish" }))).memory;
  await h.call("PATCH", `/api/events/${event.id}`, { settings: { autoApprove: "all" } }, cookie);
  const afterSetting = await h.json(await h.call("GET", `/api/events/${event.id}/memories`, undefined, cookie));
  expect(afterSetting.counts).toEqual({ pending: 2, approved: 0, rejected: 0 });
  expect((await h.json(await h.call("GET", `/api/e/${event.slug}/memories`))).memories).toEqual([]);
  expect((await h.json(await photo(h, event.slug))).memory.status).toBe("approved");
  await h.call("POST", `/api/events/${event.id}/memories/status`, { ids: [first.id, second.id], status: "approved" }, cookie);
  expect((await h.json(await h.call("GET", `/api/events/${event.id}/memories`, undefined, cookie))).counts).toEqual({ pending: 0, approved: 3, rejected: 0 });
  await h.call("POST", `/api/events/${event.id}/memories/status`, { ids: [first.id], status: "rejected" }, cookie);
  await h.call("DELETE", `/api/events/${event.id}/memories/${second.id}`, undefined, cookie);
  expect((await h.json(await h.call("GET", `/api/events/${event.id}/memories`, undefined, cookie))).counts).toEqual({ pending: 0, approved: 1, rejected: 1 });
});

it("keeps private voice notes out of public review and automatically approves the couple's own photos even in review mode", async () => {
  const h = harness();
  const { cookie, event } = await setup(h);
  const voice = (await h.json(await guestPost(h, event.slug, { type: "voice", private: "1", name: "Mak" }, ogg()))).memory;
  expect(voice).toMatchObject({ private: true, status: "approved" });
  const own = await h.upload(`/api/events/${event.id}/memories`, { type: "photo" }, jpeg(), cookie);
  expect((await h.json(own)).memory).toMatchObject({ status: "approved", source: "couple" });
  const publicList = (await h.json(await h.call("GET", `/api/e/${event.slug}/memories`))).memories;
  expect(publicList).toHaveLength(1);
  expect(publicList[0].id).not.toBe(voice.id);
  await h.call("PATCH", `/api/events/${event.id}`, { settings: { autoApprove: "all" } }, cookie);
  expect((await h.json(await h.call("GET", `/api/e/${event.slug}/memories`))).memories.some((m: any) => m.id === voice.id)).toBe(false);
});

it("recovers an existing receipt after uploads close or expire, without accepting new submissions", async () => {
  const h = harness(), { cookie, event } = await setup(h);
  const clientId = crypto.randomUUID();
  const original = (await h.json(await photo(h, event.slug, { clientId, message: "Original caption" }))).memory;
  await h.call("PATCH", `/api/events/${event.id}`, { acceptingUploads: false }, cookie);
  const retry = await photo(h, event.slug, { clientId, message: "Must not replace caption" });
  expect(retry.status).toBe(200); expect((await h.json(retry)).memory).toEqual(original);
  expect((await photo(h, event.slug, { clientId: crypto.randomUUID() })).status).toBe(403);
  h.clock.now += 30 * 86400000;
  const expiredReceipt = await photo(h, event.slug, { clientId });
  expect(expiredReceipt.status).toBe(200); expect((await h.json(expiredReceipt)).eventClosed).toBe(true);
  expect((await photo(h, event.slug, { clientId: crypto.randomUUID() })).status).toBe(410);
  expect(await objects(event.id)).toBe(1);
});

it("returns one receipt to simultaneous retries competing for the final photo slot", async () => {
  const h = harness(), { cookie, event } = await setup(h);
  for (let i = 0; i < 2; i++) expect((await photo(h, event.slug)).status).toBe(201);
  const clientId = crypto.randomUUID();
  const responses = await Promise.all([photo(h, event.slug, { clientId }), photo(h, event.slug, { clientId })]);
  expect(responses.every((r) => r.status === 200 || r.status === 201)).toBe(true);
  const [a, b] = await Promise.all(responses.map((r) => h.json(r)));
  expect(a.memory.id).toBe(b.memory.id);
  const list = await h.json(await h.call("GET", `/api/events/${event.id}/memories`, undefined, cookie));
  expect(list.memories).toHaveLength(3); expect(await objects(event.id)).toBe(3);
});

it("keeps duplicate tokens event-scoped and preserves private receipt semantics", async () => {
  const h = harness(), a = await setup(h, "foto"), b = await setup(h, "foto");
  const clientId = crypto.randomUUID();
  const first = (await h.json(await guestPost(h, a.event.slug, { type: "voice", name: "Private guest", private: "1", clientId }, ogg()))).memory;
  const retry = (await h.json(await guestPost(h, a.event.slug, { type: "voice", private: "1", clientId }, ogg()))).memory;
  expect(retry).toEqual(first); expect(retry).toMatchObject({ status: "approved", private: true });
  expect((await h.json(await h.call("GET", `/api/e/${a.event.slug}/memories`))).memories).toEqual([]);
  const other = (await h.json(await photo(h, b.event.slug, { clientId }))).memory;
  expect(other.id).not.toBe(first.id); expect(other.type).toBe("photo");
});
