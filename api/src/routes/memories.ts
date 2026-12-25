import { memoryCapFor } from "../../../shared/packages";
import { Hono } from "hono";
import * as v from "valibot";
import { LIMITS, MEMORY_STATUSES, REACTIONS } from "../../../shared/limits";
import { contextById, contextBySlug, ownedWedding, windowState, type EventContext } from "../lib/access";
import { serveObject } from "../lib/media";
import { coverVersion, frameVersion } from "../lib/cover";
import { autoApproves, createMemory, existingMemory, listMemories, memoryView, reactionTally, statusCounts, type CreateError, type MemoryRow } from "../lib/memories";
import { allow } from "../lib/ratelimit";
import { findSessionUser, readSessionToken, requireUser, type AppEnv } from "../lib/session";
import { readJson } from "../lib/validate";

const MINUTE = 60_000;
const CREATE_STATUS: Record<CreateError, 400 | 403 | 413 | 415 | 429> = {
  early_limit: 403, daily_limit: 429,
  invalid_input: 400, file_required: 400, file_not_allowed: 400, unsupported_media: 415, too_large: 413,
  not_in_package: 403, photo_limit: 403, memory_limit: 403, event_full: 403
};
const ip = (req: Request) => req.headers.get("cf-connecting-ip") ?? "unknown";

/** Guest allowances per minute. A venue's wifi puts hundreds of guests behind one address, so the per-address numbers are generous (a
 *  load test with 300 guests on one address was refused 63-90% of the time at the old 40 / 120 / 20). The per-event and per-device numbers
 *  are what stop a flood. */
export const GUEST_RATE = { uploadIp: 300, uploadEvent: 1500, reactIp: 1200, reactDevice: 90, commentIp: 150 } as const;
const DEVICE = v.pipe(v.string(), v.regex(/^[A-Za-z0-9-]{8,64}$/));

/** Parses `?limit=&cursor=` without ever throwing. */
const pageParams = (c: { req: { query: (k: string) => string | undefined } }) => {
  const n = Number(c.req.query("limit"));
  return { limit: Number.isFinite(n) && n > 0 ? Math.floor(n) : undefined, cursor: c.req.query("cursor") };
};

/* ------------------------------------------------------------------ guests */

export const guestMemoryRoutes = new Hono<AppEnv>();

guestMemoryRoutes.post("/e/:slug/memories", async (c) => {
  const db = c.env.DB;
  const ctx = await contextBySlug(db, c.req.param("slug"));
  if (!ctx) return c.json({ error: "not_found" }, 404);
  const win = windowState(ctx, c.get("now"));

  // Cheap header checks first, so oversized or junk requests are refused before they count against anyone's allowance.
  const length = Number(c.req.header("content-length") ?? 0);
  if (length > LIMITS.videoBytes + 64 * 1024) return c.json({ error: "too_large" }, 413);
  if (!(c.req.header("content-type") ?? "").toLowerCase().startsWith("multipart/form-data")) return c.json({ error: "invalid_input" }, 400);
  // Per IP is generous because a venue's wifi puts many guests behind one address; per event stops floods from many IPs.
  const now = c.get("now");
  if (!(await allow(db, `mem:ip:${ip(c.req.raw)}`, GUEST_RATE.uploadIp, MINUTE, now)) || !(await allow(db, `mem:event:${ctx.event.id}`, GUEST_RATE.uploadEvent, MINUTE, now))) {
    c.header("Retry-After", "60");
    return c.json({ error: "slow_down" }, 429);
  }

  const form = await c.req.formData().catch(() => null);
  if (!form) return c.json({ error: "invalid_input" }, 400);
  // A lost response may be retried after uploads close. Return the existing receipt, without accepting any new memory.
  const stored = await existingMemory(db, ctx.event.id, form.get("clientId"));
  if (stored) return c.json({ memory: memoryView(stored, ctx.event.slug), duplicate: true, ...(win.expired ? { eventClosed: true } : {}) }, 200);
  if (win.expired) return c.json({ error: "expired" }, 410);
  // Why it is closed decides what the guest is told: the couple switched it off, it has not opened yet, or the schedule has ended.
  if (!win.open) return c.json({ error: ctx.event.accepting_uploads !== 1 ? "uploads_closed" : win.phase === "not_yet" ? "uploads_not_yet" : win.phase === "ended" ? "uploads_ended" : "uploads_closed" }, 403);
  const result = await createMemory(c.env, ctx, form, { owner: false, now, earlyCap: win.earlyCap });
  if (!result.ok) return c.json({ error: result.error }, CREATE_STATUS[result.error]);
  if (!result.duplicate && result.memory.status === "pending" && !result.memory.private) await c.get("memoryWaiting")(ctx.event.id);
  return c.json({ memory: memoryView(result.memory, ctx.event.slug), ...(result.duplicate ? { duplicate: true } : {}) }, result.duplicate ? 200 : 201);
});

guestMemoryRoutes.get("/e/:slug/memories", async (c) => {
  const ctx = await contextBySlug(c.env.DB, c.req.param("slug"));
  if (!ctx) return c.json({ error: "not_found" }, 404);
  if (windowState(ctx, c.get("now")).expired) return c.json({ error: "expired" }, 410);
  c.header("Cache-Control", "public, max-age=3, s-maxage=3"); // a wall refreshing every few seconds is served from the edge
  return c.json(await listMemories(c.env.DB, ctx.event, { publicOnly: true, ...pageParams(c) }));
});

// How much room is left, so a guest is told before they compose something that would be refused. Photos only: wishes, voice notes and the
// rest are not capped by the package. Same counting rule as the insert that enforces the cap (a rejected photo frees its place).
guestMemoryRoutes.get("/e/:slug/capacity", async (c) => {
  const db = c.env.DB;
  const ctx = await contextBySlug(db, c.req.param("slug"));
  if (!ctx) return c.json({ error: "not_found" }, 404);
  const win = windowState(ctx, c.get("now"));
  if (win.expired) return c.json({ error: "expired" }, 410);
  const cap = ctx.ent.photo_cap;
  let photosLeft: number | null = null;
  if (cap !== null) {
    const used = await db.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ? AND type IN ('photo', 'strip') AND status != 'rejected'").bind(ctx.event.id).first<{ n: number }>();
    photosLeft = Math.max(0, cap - (used?.n ?? 0));
  }
  const memoryCap = memoryCapFor(ctx.ent.package);
  let memoriesLeft: number | null = null;
  if (memoryCap !== null) {
    const used = await db.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(ctx.event.id).first<{n:number}>();
    memoriesLeft = Math.max(0, memoryCap - (used?.n ?? 0));
  }
  let earlyLeft: number | null = null;
  if (win.earlyCap !== null) {
    const used = await db.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ? AND source = 'guest'").bind(ctx.event.id).first<{ n: number }>();
    earlyLeft = Math.max(0, win.earlyCap - (used?.n ?? 0));
  }
  c.header("Cache-Control", "public, max-age=2, s-maxage=2"); // fresh enough to be useful, cheap enough for a crowd
  return c.json({ open: win.open, phase: win.phase, ...(earlyLeft !== null ? { earlyLeft } : {}), photoCap: cap, photosLeft, ...(memoryCap !== null ? { memoryCap, memoriesLeft } : {}) });
});

/** A memory guests may interact with: approved, not private, in an event still inside its window. */
async function publicMemory(c: { env: Cloudflare.Env; get: (k: "now") => number }, slug: string, id: string): Promise<{ ctx: EventContext; memory: MemoryRow } | "expired" | null> {
  const ctx = await contextBySlug(c.env.DB, slug);
  if (!ctx) return null;
  if (windowState(ctx, c.get("now")).expired) return "expired";
  const memory = await c.env.DB
    .prepare("SELECT * FROM memories WHERE id = ? AND event_id = ? AND status = 'approved' AND private = 0")
    .bind(id, ctx.event.id)
    .first<MemoryRow>();
  return memory ? { ctx, memory } : null;
}

/** A guest's own memory: the clientId the phone made up for that send is the proof of ownership (it is never listed on the wall). */
const OwnSchema = v.strictObject({ clientId: v.pipe(v.string(), v.regex(/^[A-Za-z0-9-]{8,64}$/)), name: v.optional(v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(LIMITS.name))), message: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(LIMITS.message))) });
async function ownMemory(c: { env: Cloudflare.Env; get: (k: "now") => number; req: { param: (k: string) => string } }, clientId: string) {
  const ctx = await contextBySlug(c.env.DB, c.req.param("slug"));
  if (!ctx) return null;
  if (windowState(ctx, c.get("now")).expired) return "expired" as const;
  const row = await c.env.DB.prepare("SELECT * FROM memories WHERE id = ? AND event_id = ? AND client_id = ? AND source != 'couple'").bind(c.req.param("id"), ctx.event.id, clientId).first<MemoryRow>();
  return row ? { ctx, row } : null;
}

guestMemoryRoutes.delete("/e/:slug/memories/:id", async (c) => {
  const body = await readJson(c, v.strictObject({ clientId: OwnSchema.entries.clientId }));
  if (!body) return c.json({ error: "invalid_input" }, 400);
  const found = await ownMemory(c, body.clientId);
  if (found === "expired") return c.json({ error: "expired" }, 410);
  if (!found) return c.json({ error: "not_found" }, 404);
  await c.env.DB.prepare("DELETE FROM memories WHERE id = ?").bind(found.row.id).run(); // reactions and comments go with it
  if (found.row.media_key) await c.env.MEDIA.delete(found.row.media_key).catch((e) => console.error("media delete failed", e));
  return c.json({ ok: true });
});

guestMemoryRoutes.patch("/e/:slug/memories/:id", async (c) => {
  const body = await readJson(c, OwnSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  const found = await ownMemory(c, body.clientId);
  if (found === "expired") return c.json({ error: "expired" }, 410);
  if (!found) return c.json({ error: "not_found" }, 404);
  const name = body.name ?? found.row.name, message = body.message ?? found.row.message;
  if (found.row.type === "message" && !message) return c.json({ error: "invalid_input" }, 400);
  // A memory already on the wall goes back for the couple's look when its words change, unless their setting approves that type by
  // itself (the same rule as when it was sent). Private ones are only ever seen by the couple, so they stay as they are.
  const changed = name !== found.row.name || message !== found.row.message;
  const recheck = changed && found.row.status === "approved" && found.row.private !== 1 && !autoApproves(found.ctx.event, found.row.type);
  const status = recheck ? "pending" : found.row.status;
  await c.env.DB.prepare("UPDATE memories SET name = ?, message = ?, status = ? WHERE id = ?").bind(name, message, status, found.row.id).run();
  if (recheck) await c.get("memoryWaiting")(found.ctx.event.id);
  return c.json({ ok: true, name, message, status });
});

const ReactionSchema = v.strictObject({ deviceId: DEVICE, emoji: v.nullable(v.picklist(REACTIONS)) });

// One reaction per device per memory. `emoji: null` takes it back. (The app decides whether a tap adds, switches or removes.)
guestMemoryRoutes.put("/e/:slug/memories/:id/reaction", async (c) => {
  const db = c.env.DB;
  const body = await readJson(c, ReactionSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  if (!(await allow(db, `react:ip:${ip(c.req.raw)}`, GUEST_RATE.reactIp, MINUTE, c.get("now"))) || !(await allow(db, `react:dev:${body.deviceId}`, GUEST_RATE.reactDevice, MINUTE, c.get("now")))) return c.json({ error: "slow_down" }, 429);
  const found = await publicMemory(c, c.req.param("slug"), c.req.param("id"));
  if (found === "expired") return c.json({ error: "expired" }, 410);
  if (!found) return c.json({ error: "not_found" }, 404);

  if (body.emoji === null) {
    await db.prepare("DELETE FROM reactions WHERE memory_id = ? AND device_id = ?").bind(found.memory.id, body.deviceId).run();
  } else {
    await db
      .prepare(
        "INSERT INTO reactions (memory_id, device_id, emoji, at) VALUES (?, ?, ?, ?) " +
          "ON CONFLICT(memory_id, device_id) DO UPDATE SET emoji = excluded.emoji, at = excluded.at"
      )
      .bind(found.memory.id, body.deviceId, body.emoji, c.get("now"))
      .run();
  }
  const reactions = await reactionTally(db, found.memory.id);
  return c.json({ reactions, hearts: Object.values(reactions).reduce((a, b) => a + b, 0), mine: body.emoji });
});

const CommentSchema = v.strictObject({
  name: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(LIMITS.commentName)),
  text: v.pipe(v.string(), v.trim(), v.minLength(1), v.maxLength(LIMITS.commentText)),
  /** As for memories: a retry of a comment that already got through returns the stored one. */
  clientId: v.optional(v.pipe(v.string(), v.regex(/^[A-Za-z0-9-]{8,64}$/)))
});

guestMemoryRoutes.get("/e/:slug/memories/:id/comments", async (c) => {
  const found = await publicMemory(c, c.req.param("slug"), c.req.param("id"));
  if (found === "expired") return c.json({ error: "expired" }, 410);
  if (!found) return c.json({ error: "not_found" }, 404);
  const rows = await c.env.DB.prepare("SELECT id, name, text, at FROM comments WHERE memory_id = ? ORDER BY at, id LIMIT 200").bind(found.memory.id).all<{ id: string; name: string; text: string; at: number }>();
  return c.json({ comments: rows.results.map((r) => ({ id: r.id, name: r.name, text: r.text, createdAt: r.at })) });
});

guestMemoryRoutes.post("/e/:slug/memories/:id/comments", async (c) => {
  const db = c.env.DB;
  const body = await readJson(c, CommentSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  if (!(await allow(db, `comment:ip:${ip(c.req.raw)}`, GUEST_RATE.commentIp, MINUTE, c.get("now")))) return c.json({ error: "slow_down" }, 429);
  const found = await publicMemory(c, c.req.param("slug"), c.req.param("id"));
  if (found === "expired") return c.json({ error: "expired" }, 410);
  if (!found) return c.json({ error: "not_found" }, 404);
  const stored = (row: { id: string; name: string; text: string; at: number }) => ({ id: row.id, name: row.name, text: row.text, createdAt: row.at });
  const existing = () => db.prepare("SELECT id, name, text, at FROM comments WHERE memory_id = ? AND client_id = ?").bind(found.memory.id, body.clientId).first<{ id: string; name: string; text: string; at: number }>();
  if (body.clientId) {
    const already = await existing();
    if (already) return c.json({ comment: stored(already), duplicate: true }, 200);
  }
  const id = crypto.randomUUID();
  try {
    await db.prepare("INSERT INTO comments (id, memory_id, name, text, at, client_id) VALUES (?, ?, ?, ?, ?, ?)").bind(id, found.memory.id, body.name, body.text, c.get("now"), body.clientId ?? null).run();
  } catch (err) {
    if (body.clientId && String((err as Error).message).includes("comments.client_id")) {
      const already = await existing(); // the same comment arrived twice at once and the other copy won
      if (already) return c.json({ comment: stored(already), duplicate: true }, 200);
    }
    throw err;
  }
  return c.json({ comment: { id, name: body.name, text: body.text, createdAt: c.get("now") } }, 201);
});

/* ------------------------------------------------------------------ couple */

export const ownerMemoryRoutes = new Hono<AppEnv>();
ownerMemoryRoutes.use("*", requireUser);

/** The event, if it belongs to the signed-in user (or they are an admin). Anyone else gets null, answered as 404. */
async function ownedContext(c: { env: Cloudflare.Env; get: (k: "user") => import("../lib/session").SessionUser }, eventId: string) {
  const ctx = await contextById(c.env.DB, eventId);
  if (!ctx) return null;
  return (await ownedWedding(c.env.DB, c.get("user"), ctx.wedding.id)) ? ctx : null;
}

ownerMemoryRoutes.get("/:id/memories", async (c) => {
  const ctx = await ownedContext(c, c.req.param("id"));
  if (!ctx) return c.json({ error: "not_found" }, 404);
  const s = c.req.query("status");
  const status = (MEMORY_STATUSES as readonly string[]).includes(s ?? "") ? (s as (typeof MEMORY_STATUSES)[number]) : undefined;
  const page = await listMemories(c.env.DB, ctx.event, { publicOnly: false, status, ...pageParams(c) });
  return c.json({ ...page, counts: await statusCounts(c.env.DB, ctx.event.id) });
});

// The couple's own "memory lane" photos and other uploads: approved at once, tagged as the couple's.
ownerMemoryRoutes.post("/:id/memories", async (c) => {
  const ctx = await ownedContext(c, c.req.param("id"));
  if (!ctx) return c.json({ error: "not_found" }, 404);
  if (windowState(ctx, c.get("now")).expired) return c.json({ error: "expired" }, 410);
  const form = await c.req.formData().catch(() => null);
  if (!form) return c.json({ error: "invalid_input" }, 400);
  const result = await createMemory(c.env, ctx, form, { owner: true, now: c.get("now") });
  if (!result.ok) return c.json({ error: result.error }, CREATE_STATUS[result.error]);
  return c.json({ memory: memoryView(result.memory, ctx.event.slug), ...(result.duplicate ? { duplicate: true } : {}) }, result.duplicate ? 200 : 201);
});

const StatusSchema = v.strictObject({
  ids: v.pipe(v.array(v.pipe(v.string(), v.minLength(1), v.maxLength(64))), v.minLength(1), v.maxLength(LIMITS.bulkStatusMax)),
  status: v.picklist(MEMORY_STATUSES)
});

// Approve, reject or un-approve many at once. Ids that belong to another event simply match nothing.
ownerMemoryRoutes.post("/:id/memories/status", async (c) => {
  const ctx = await ownedContext(c, c.req.param("id"));
  if (!ctx) return c.json({ error: "not_found" }, 404);
  const body = await readJson(c, StatusSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  const db = c.env.DB;
  const chunks: string[][] = [];
  for (let i = 0; i < body.ids.length; i += 50) chunks.push(body.ids.slice(i, i + 50)); // D1 allows 100 bound values per statement
  const results = await db.batch(
    chunks.map((ids) => db.prepare(`UPDATE memories SET status = ? WHERE event_id = ? AND id IN (${ids.map(() => "?").join(",")})`).bind(body.status, ctx.event.id, ...ids))
  );
  return c.json({ updated: results.reduce((n, r) => n + (r.meta.changes ?? 0), 0) });
});

ownerMemoryRoutes.delete("/:id/memories/:mid", async (c) => {
  const ctx = await ownedContext(c, c.req.param("id"));
  if (!ctx) return c.json({ error: "not_found" }, 404);
  const row = await c.env.DB.prepare("SELECT media_key FROM memories WHERE id = ? AND event_id = ?").bind(c.req.param("mid"), ctx.event.id).first<{ media_key: string | null }>();
  if (!row) return c.json({ error: "not_found" }, 404);
  await c.env.DB.prepare("DELETE FROM memories WHERE id = ?").bind(c.req.param("mid")).run(); // reactions and comments go with it
  if (row.media_key) await c.env.MEDIA.delete(row.media_key).catch((e) => console.error("media delete failed", e));
  return c.json({ ok: true });
});

ownerMemoryRoutes.delete("/:id/comments/:cid", async (c) => {
  const ctx = await ownedContext(c, c.req.param("id"));
  if (!ctx) return c.json({ error: "not_found" }, 404);
  const res = await c.env.DB
    .prepare("DELETE FROM comments WHERE id = ? AND memory_id IN (SELECT id FROM memories WHERE event_id = ?)")
    .bind(c.req.param("cid"), ctx.event.id)
    .run();
  return res.meta.changes ? c.json({ ok: true }) : c.json({ error: "not_found" }, 404);
});

/* ------------------------------------------------------------------- media */

export const mediaRoutes = new Hono<AppEnv>();

// A historical overlay is served through its memory's exact visibility/ownership rules.
mediaRoutes.get("/:slug/:id/frame", async c => {
  const ctx = await contextBySlug(c.env.DB, c.req.param("slug"));
  if (!ctx) return c.json({ error: "not_found" }, 404);
  const memory = await c.env.DB.prepare("SELECT * FROM memories WHERE event_id = ? AND id = ?").bind(ctx.event.id, c.req.param("id")).first<MemoryRow>();
  if (!memory) return c.json({ error: "not_found" }, 404);
  let version: string | undefined;
  try { version = JSON.parse(memory.presentation_json || "null")?.overlayVersion; } catch { /* legacy */ }
  if (!version || !/^\d{1,16}(?:-[a-f0-9-]{36})?$/.test(version)) return c.json({ error: "not_found" }, 404);
  const token = readSessionToken(c), user = token ? await findSessionUser(c.env.DB, token, c.get("now")) : null;
  if (user) c.set("user", user);
  const owner = user ? !!await ownedWedding(c.env.DB, user, ctx.wedding.id) : false;
  const publicMemory = memory.status === "approved" && memory.private === 0;
  if (!owner && !publicMemory) return c.json({ error: "not_found" }, 404);
  const expired = windowState(ctx, c.get("now")).expired;
  if (!owner && expired) return c.json({ error: "expired" }, 410);
  const object = await serveObject(c.env.MEDIA, `frames/${ctx.event.id}/${version}.png`, c.req.raw, publicMemory && !expired ? "public, max-age=300" : "private, no-store");
  return object ?? c.json({ error: "not_found" }, 404);
});

// Files are served through the Worker so access is decided by the database, not by a hard-to-guess URL:
// approved public memories for anyone, everything else (pending, rejected, private blessings) only for the couple.
mediaRoutes.get("/:slug/:id", async (c) => {
  const db = c.env.DB;
  const ctx = await contextBySlug(db, c.req.param("slug"));
  if (!ctx) return c.json({ error: "not_found" }, 404);

  // The event's cover photo (/media/<slug>/cover-<version>): public while the wall is open, and only the current version. The
  // version is part of the address, so a browser or edge can keep it for good.
  if (c.req.param("id").startsWith("cover-")) {
    if (!ctx.event.cover_key || coverVersion(ctx.event) !== c.req.param("id").slice(6)) return c.json({ error: "not_found" }, 404);
    if (windowState(ctx, c.get("now")).expired) return c.json({ error: "expired" }, 410);
    const res = await serveObject(c.env.MEDIA, ctx.event.cover_key, c.req.raw, "public, max-age=31536000, immutable");
    return res ?? c.json({ error: "not_found" }, 404);
  }
  if (c.req.param("id").startsWith("frame-")) {
    if (!ctx.event.frame_key || frameVersion(ctx.event) !== c.req.param("id").slice(6)) return c.json({ error: "not_found" }, 404);
    if (windowState(ctx, c.get("now")).expired) return c.json({ error: "expired" }, 410);
    const res = await serveObject(c.env.MEDIA, ctx.event.frame_key, c.req.raw, "public, max-age=31536000, immutable");
    return res ?? c.json({ error: "not_found" }, 404);
  }
  const memory = await db.prepare("SELECT * FROM memories WHERE id = ? AND event_id = ? AND media_key IS NOT NULL").bind(c.req.param("id"), ctx.event.id).first<MemoryRow>();
  if (!memory) return c.json({ error: "not_found" }, 404);

  const token = readSessionToken(c);
  const user = token ? await findSessionUser(db, token, c.get("now")) : null;
  if (user) c.set("user", user);
  const isOwner = user ? !!(await ownedWedding(db, user, ctx.wedding.id)) : false;
  const isPublic = memory.status === "approved" && memory.private === 0;
  if (!isPublic && !isOwner) return c.json({ error: "not_found" }, 404);
  const expired = windowState(ctx, c.get("now")).expired;
  // After the wall locks only the couple gets files (to download them until the removal day), and those must not be cached for guests.
  if (!isOwner && expired) return c.json({ error: "expired" }, 410);

  // Approved files may be cached briefly; anything only the couple can see must never be stored by a shared cache.
  const res = await serveObject(c.env.MEDIA, memory.media_key!, c.req.raw, isPublic && !expired ? "public, max-age=300" : "private, no-store");
  return res ?? c.json({ error: "not_found" }, 404);
});
