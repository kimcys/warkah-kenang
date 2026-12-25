import { presentationOf, FRAME_VERSION, type Presentation } from "../../../shared/presentation";
import { FRAME_IDS } from "../../../shared/frames";
import { memoryCapFor } from "../../../shared/packages";
import * as v from "valibot";
import { LIMITS, MEMORY_STATUSES, MEMORY_TYPES, type MemoryStatus, type MemoryType } from "../../../shared/limits";
import type { EventContext } from "./access";
import { EXTENSION, contentTypeFor, sniff, type Container, type Family } from "./media";
import type { EventRow } from "./rows";
import { eventExpiresAt } from "./views";

export interface MemoryRow {
  id: string;
  event_id: string;
  type: MemoryType;
  name: string | null;
  message: string | null;
  frame: string | null;
  prompt: string | null;
  media_key: string | null;
  captions: string | null;
  presentation_json?: string | null;
  status: MemoryStatus;
  private: number;
  source: "guest" | "couple";
  client_id: string | null;
  created_at: number;
  expire_at: number;
}

export type Reactions = Record<string, number>;

const sum = (r: Reactions) => Object.values(r).reduce((a, b) => a + b, 0);

export const memoryView = (m: MemoryRow, eventSlug: string, reactions: Reactions = {}) => ({
  id: m.id,
  type: m.type,
  name: m.name ?? "",
  message: m.message ?? "",
  frame: m.frame ?? "",
  prompt: m.prompt ?? "",
  captions: m.captions ?? "",
  status: m.status,
  source: m.source,
  private: m.private === 1,
  createdAt: m.created_at,
  mediaUrl: m.media_key ? `/media/${eventSlug}/${m.id}` : null,
  ...(m.presentation_json ? { presentation: parseJson<Presentation | null>(m.presentation_json, null),
    ...(parseJson<Presentation | null>(m.presentation_json, null)?.overlayVersion ? { frameOverlayUrl: `/media/${eventSlug}/${m.id}/frame` } : {}) } : {}),
  reactions,
  hearts: sum(reactions)
});

/* ---------------------------------------------------------------- creating */

const optionalText = (max: number) => v.optional(v.pipe(v.string(), v.trim(), v.maxLength(max)));
const FieldsSchema = v.object({
  type: v.picklist(MEMORY_TYPES),
  name: optionalText(LIMITS.name),
  message: optionalText(LIMITS.message),
  frame: optionalText(LIMITS.frame),
  prompt: optionalText(LIMITS.prompt),
  captions: optionalText(LIMITS.captions),
  private: v.optional(v.picklist(["1", "0", "true", "false"])),
  /** Made up by the phone once per send. A retry carrying the same id gets the memory already stored instead of a second one. */
  clientId: v.optional(v.pipe(v.string(), v.regex(/^[A-Za-z0-9-]{8,64}$/))),
  /** The wording of the consent the guest saw, as "2026-10:tick" or "2026-10:line". Stored with the server's time as proof of what was agreed. */
  consentVersion: v.optional(v.pipe(v.string(), v.regex(/^\d{4}-\d{2}:(tick|line)$/)))
});

type MediaRule = { family: Family; containers: Container[]; maxBytes: number };
const RULES: Record<Exclude<MemoryType, "message">, MediaRule> = {
  photo: { family: "image", containers: ["jpeg", "png", "webp"], maxBytes: LIMITS.imageBytes },
  strip: { family: "image", containers: ["jpeg", "png", "webp"], maxBytes: LIMITS.imageBytes },
  voice: { family: "audio", containers: ["webm", "mp4", "ogg"], maxBytes: LIMITS.audioBytes },
  video: { family: "video", containers: ["webm", "mp4"], maxBytes: LIMITS.videoBytes },
  boomerang: { family: "video", containers: ["webm", "mp4"], maxBytes: LIMITS.videoBytes }
};

export type CreateError =
  | "invalid_input" | "file_required" | "file_not_allowed" | "unsupported_media" | "too_large"
  | "not_in_package" | "photo_limit" | "memory_limit" | "event_full" | "early_limit" | "daily_limit";
/** `duplicate`: this send was already received, and `memory` is the one stored the first time. */
export type CreateResult = { ok: true; memory: MemoryRow; duplicate?: boolean } | { ok: false; error: CreateError };

/** Event-scoped receipt recovery. Only accepts the same validated client token as the create schema. */
export async function existingMemory(db: D1Database, eventId: string, clientId: unknown) {
  if (typeof clientId !== "string" || !/^[A-Za-z0-9-]{8,64}$/.test(clientId)) return null;
  return db.prepare("SELECT * FROM memories WHERE event_id = ? AND client_id = ?").bind(eventId, clientId).first<MemoryRow>();
}

const parseJson = <T>(s: string, fallback: T): T => {
  try {
    return JSON.parse(s) as T;
  } catch {
    return fallback;
  }
};

/** Whether the couple's approval setting lets this type of memory onto the wall without a look first (at creation and after a guest's edit). */
export function autoApproves(event: Pick<EventRow, "settings_json">, type: MemoryType): boolean {
  const settings = parseJson<{ autoApprove?: string }>(event.settings_json, {});
  return settings.autoApprove === "all" || (settings.autoApprove === "text" && type === "message");
}

const DAY = 86_400_000, MY_OFFSET = 8 * 3_600_000;
/** This Malaysian day's share of the guests' daily byte budget (LIMITS.dailyGuestBytes), counted in rate_limits under its own key. */
const bytesKey = (eventId: string) => `bytes:${eventId}`;
const myDayStart = (now: number) => Math.floor((now + MY_OFFSET) / DAY) * DAY - MY_OFFSET;
export const dailyGuestBytes = (pkg: string) => LIMITS.dailyGuestBytes[pkg] ?? LIMITS.dailyGuestBytes.foto;

/** Takes `bytes` from the event's budget for today, only if they fit (one statement, so a crowd cannot overshoot it). */
async function reserveBytes(db: D1Database, eventId: string, bytes: number, budget: number, now: number): Promise<boolean> {
  if (bytes > budget) return false;
  const row = await db
    .prepare(
      "INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, ?3) " +
        "ON CONFLICT(key, window_start) DO UPDATE SET count = count + excluded.count WHERE count + excluded.count <= ?4 RETURNING count"
    )
    .bind(bytesKey(eventId), myDayStart(now), bytes, budget)
    .first<{ count: number }>();
  return row !== null;
}
const releaseBytes = (db: D1Database, eventId: string, bytes: number, now: number) =>
  db.prepare("UPDATE rate_limits SET count = MAX(0, count - ?) WHERE key = ? AND window_start = ?").bind(bytes, bytesKey(eventId), myDayStart(now)).run().catch(() => {});

/**
 * Stores one memory. Order matters: every cheap check first, then the event's limits are read (so a memory that would be refused
 * never costs an R2 write), then the guest's file takes its share of the day's byte budget, then the file goes to R2, then the row is
 * inserted by a single statement that also enforces the package's caps and the per-event ceiling (so a crowd cannot overshoot them;
 * the early read is only there to refuse cheaply). If the insert is refused the uploaded file is removed and its bytes given back,
 * so no row ever points at a missing file.
 */
export async function createMemory(
  env: Cloudflare.Env,
  ctx: EventContext,
  form: FormData,
  opts: { owner: boolean; now: number; earlyCap?: number | null }
): Promise<CreateResult> {
  const raw: Record<string, string> = {};
  for (const k of ["type", "name", "message", "frame", "prompt", "captions", "private", "clientId", "consentVersion"]) {
    const val = form.get(k);
    if (typeof val === "string") raw[k] = val;
  }
  const parsed = v.safeParse(FieldsSchema, raw);
  if (!parsed.success) return { ok: false, error: "invalid_input" };
  const f = parsed.output;
  if (f.clientId) {
    // A retry of a send that already got through. Answered before any limit is checked: the memory exists, so it must not be refused now
    // just because the wall has filled up since.
    const stored = await env.DB.prepare("SELECT * FROM memories WHERE event_id = ? AND client_id = ?").bind(ctx.event.id, f.clientId).first<MemoryRow>();
    if (stored) return { ok: true, memory: stored, duplicate: true };
  }
  let presentation: Presentation | null = null;
  const rawPresentation = form.get("presentation");
  if (rawPresentation !== null) {
    if (typeof rawPresentation !== "string" || rawPresentation.length > 2048) return { ok: false, error: "invalid_input" };
    presentation = presentationOf(parseJson(rawPresentation, null));
    if (!presentation || (presentation.baked && !["photo", "strip"].includes(f.type))) return { ok: false, error: "invalid_input" };
    if (["photo", "strip", "video", "boomerang"].includes(f.type) && !(FRAME_IDS as readonly string[]).includes(f.frame || "none")) return { ok: false, error: "invalid_input" };
    if (presentation.overlayVersion && (!FRAME_VERSION.test(presentation.overlayVersion) || !await env.MEDIA.head(`frames/${ctx.event.id}/${presentation.overlayVersion}.png`))) return { ok: false, error: "invalid_input" };
    if (!presentation.baked && f.frame === "custom" && !presentation.overlayVersion) return { ok: false, error: "invalid_input" };
  }
  const type = f.type;
  const isPrivate = f.private === "1" || f.private === "true";
  if (isPrivate && type !== "voice" && type !== "video") return { ok: false, error: "invalid_input" };

  const flags = parseJson<Record<string, boolean>>(ctx.ent.flags_json, {});
  if (type === "voice" && ctx.ent.voice_max_s <= 0) return { ok: false, error: "not_in_package" };
  if ((type === "video" || type === "boomerang") && ctx.ent.video_max_s <= 0) return { ok: false, error: "not_in_package" };
  if (type === "boomerang" && !flags.boomerang) return { ok: false, error: "not_in_package" };

  const entry = form.get("file");
  const file = entry instanceof File ? entry : null;
  if (entry !== null && !file) return { ok: false, error: "invalid_input" };

  let mediaKey: string | null = null;
  let bytes: ArrayBuffer | null = null;
  let contentType = "";
  const id = crypto.randomUUID();

  if (type === "message") {
    if (file) return { ok: false, error: "file_not_allowed" };
    if (!f.message) return { ok: false, error: "invalid_input" };
  } else {
    const rule = RULES[type];
    if (!file || file.size === 0) return { ok: false, error: "file_required" };
    if (file.size > rule.maxBytes) return { ok: false, error: "too_large" };
    const container = sniff(new Uint8Array(await file.slice(0, 16).arrayBuffer()));
    const declared = file.type.split(";")[0].trim().toLowerCase();
    if (!container || !rule.containers.includes(container) || !declared.startsWith(`${rule.family}/`)) return { ok: false, error: "unsupported_media" };
    mediaKey = `memories/${ctx.event.id}/${id}.${EXTENSION[container]}`;
    contentType = contentTypeFor(container, rule.family);
    bytes = await file.arrayBuffer();
  }

  // Private blessings are only ever seen by the couple, so there is nothing to moderate.
  const status: MemoryStatus = opts.owner || isPrivate || autoApproves(ctx.event, type) ? "approved" : "pending";

  const isPhoto = type === "photo" || type === "strip";
  const memoryCap = memoryCapFor(ctx.ent.package);
  let reserved = 0;
  if (mediaKey && bytes) {
    // the same limits the insert enforces, read first, so a full wall is refused before anything is written to R2
    const full = await limitReached(env.DB, ctx, { isPhoto, memoryCap, earlyCap: opts.owner ? null : opts.earlyCap ?? null });
    if (full) return { ok: false, error: full };
    if (!opts.owner) {
      if (!(await reserveBytes(env.DB, ctx.event.id, bytes.byteLength, dailyGuestBytes(ctx.ent.package), opts.now))) return { ok: false, error: "daily_limit" };
      reserved = bytes.byteLength;
    }
    try {
      const put = await env.MEDIA.put(mediaKey, bytes, { httpMetadata: { contentType }, onlyIf: { etagDoesNotMatch: "*" } });
      if (!put) throw new Error("media_key_exists");
    } catch (err) {
      if (reserved) await releaseBytes(env.DB, ctx.event.id, reserved, opts.now);
      throw err;
    }
  }

  try {
    const res = await env.DB
      .prepare(
        "INSERT INTO memories (id, event_id, type, name, message, frame, prompt, media_key, captions, status, private, source, created_at, expire_at, client_id, consent_version, consent_at, presentation_json) " +
          "SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?17, ?18, ?19, ?21 " +
          "WHERE (SELECT COUNT(*) FROM memories WHERE event_id = ?2) < ?15 " +
          "AND (?20 IS NULL OR (SELECT COUNT(*) FROM memories WHERE event_id = ?2) < ?20) " +
          "AND (?22 IS NULL OR (SELECT COUNT(*) FROM memories WHERE event_id = ?2 AND source = 'guest') < ?22) " +
          "AND (?3 NOT IN ('photo', 'strip') OR ?16 IS NULL OR (SELECT COUNT(*) FROM memories WHERE event_id = ?2 AND type IN ('photo', 'strip') AND status != 'rejected') < ?16)"
      )
      .bind(
        id, ctx.event.id, type, f.name ?? "", f.message ?? "", f.frame ?? "", f.prompt ?? "", mediaKey, f.captions ?? null,
        status, isPrivate ? 1 : 0, opts.owner ? "couple" : "guest", opts.now, eventExpiresAt(ctx.event, ctx.wedding, ctx.ent.access_days),
        LIMITS.maxMemoriesPerEvent, isPhoto ? ctx.ent.photo_cap : null, f.clientId ?? null,
        opts.owner ? null : f.consentVersion ?? null, opts.owner || !f.consentVersion ? null : opts.now, memoryCap, presentation ? JSON.stringify(presentation) : null, opts.owner ? null : opts.earlyCap ?? null
      )
      .run();
    if (res.meta.changes === 0) {
      if (mediaKey) await env.MEDIA.delete(mediaKey);
      if (reserved) await releaseBytes(env.DB, ctx.event.id, reserved, opts.now);
      // The first copy can fill the last slot while this copy is uploading. Capacity must not hide that confirmed receipt.
      const stored = await existingMemory(env.DB, ctx.event.id, f.clientId);
      if (stored) return { ok: true, memory: stored, duplicate: true };
      return { ok: false, error: (await limitReached(env.DB, ctx, { isPhoto, memoryCap, earlyCap: opts.owner ? null : opts.earlyCap ?? null })) ?? "event_full" };
    }
  } catch (err) {
    if (mediaKey) await env.MEDIA.delete(mediaKey);
    if (reserved) await releaseBytes(env.DB, ctx.event.id, reserved, opts.now);
    // Two copies of the same send arrived at once and the other won the race: hand back the one that was stored.
    if (f.clientId && String((err as Error).message).includes("memories.client_id")) {
      const stored = await env.DB.prepare("SELECT * FROM memories WHERE event_id = ? AND client_id = ?").bind(ctx.event.id, f.clientId).first<MemoryRow>();
      if (stored) return { ok: true, memory: stored, duplicate: true };
    }
    throw err;
  }
  const memory = await env.DB.prepare("SELECT * FROM memories WHERE id = ?").bind(id).first<MemoryRow>();
  return { ok: true, memory: memory! };
}

/** Which of the event's limits a new memory would break (the same rules as the insert's WHERE), or null when there is room. */
async function limitReached(db: D1Database, ctx: EventContext, o: { isPhoto: boolean; memoryCap: number | null; earlyCap: number | null }): Promise<CreateError | null> {
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS total, SUM(CASE WHEN source = 'guest' THEN 1 ELSE 0 END) AS guest, " +
        "SUM(CASE WHEN type IN ('photo', 'strip') AND status != 'rejected' THEN 1 ELSE 0 END) AS photos FROM memories WHERE event_id = ?"
    )
    .bind(ctx.event.id)
    .first<{ total: number; guest: number | null; photos: number | null }>();
  const total = row?.total ?? 0, guest = row?.guest ?? 0, photos = row?.photos ?? 0;
  if (o.earlyCap != null && guest >= o.earlyCap) return "early_limit";
  if (o.memoryCap !== null && total >= o.memoryCap) return "memory_limit";
  if (o.isPhoto && ctx.ent.photo_cap !== null && photos >= ctx.ent.photo_cap) return "photo_limit";
  if (total >= LIMITS.maxMemoriesPerEvent) return "event_full";
  return null;
}

/* ----------------------------------------------------------------- reading */

export interface ListOptions {
  /** Guests see approved, non-private memories only. */
  publicOnly: boolean;
  status?: MemoryStatus;
  cursor?: string;
  limit?: number;
}

const CURSOR = /^(\d{1,16})\.([A-Za-z0-9-]{1,64})$/;

export async function listMemories(db: D1Database, event: EventRow, o: ListOptions) {
  const limit = Math.min(Math.max(o.limit ?? LIMITS.pageDefault, 1), LIMITS.pageMax);
  const where = ["event_id = ?"];
  const args: unknown[] = [event.id];
  if (o.publicOnly) where.push("status = 'approved'", "private = 0");
  else if (o.status) (where.push("status = ?"), args.push(o.status));
  const cur = o.cursor ? CURSOR.exec(o.cursor) : null;
  if (cur) (where.push("(created_at < ? OR (created_at = ? AND id < ?))"), args.push(Number(cur[1]), Number(cur[1]), cur[2]));

  const rows = await db
    .prepare(`SELECT * FROM memories WHERE ${where.join(" AND ")} ORDER BY created_at DESC, id DESC LIMIT ?`)
    .bind(...args, limit + 1)
    .all<MemoryRow>();
  const page = rows.results.slice(0, limit);
  const next = rows.results.length > limit ? `${page[page.length - 1].created_at}.${page[page.length - 1].id}` : null;

  const tally = new Map<string, Reactions>();
  if (page.length) {
    const lo = page[page.length - 1].created_at;
    const hi = page[0].created_at;
    const counts = await db
      .prepare(
        "SELECT r.memory_id, r.emoji, COUNT(*) AS n FROM reactions r JOIN memories m ON m.id = r.memory_id " +
          "WHERE m.event_id = ? AND m.created_at BETWEEN ? AND ? GROUP BY r.memory_id, r.emoji"
      )
      .bind(event.id, lo, hi)
      .all<{ memory_id: string; emoji: string; n: number }>();
    for (const c of counts.results) tally.set(c.memory_id, { ...(tally.get(c.memory_id) ?? {}), [c.emoji]: c.n });
  }
  return { memories: page.map((m) => memoryView(m, event.slug, o.publicOnly || m.status === "approved" ? tally.get(m.id) ?? {} : {})), nextCursor: next };
}

export async function reactionTally(db: D1Database, memoryId: string): Promise<Reactions> {
  const rows = await db.prepare("SELECT emoji, COUNT(*) AS n FROM reactions WHERE memory_id = ? GROUP BY emoji").bind(memoryId).all<{ emoji: string; n: number }>();
  return Object.fromEntries(rows.results.map((r) => [r.emoji, r.n]));
}

export async function statusCounts(db: D1Database, eventId: string) {
  const rows = await db.prepare("SELECT status, COUNT(*) AS n FROM memories WHERE event_id = ? GROUP BY status").bind(eventId).all<{ status: string; n: number }>();
  const out: Record<MemoryStatus, number> = { pending: 0, approved: 0, rejected: 0 };
  for (const r of rows.results) if ((MEMORY_STATUSES as readonly string[]).includes(r.status)) out[r.status as MemoryStatus] = r.n;
  return out;
}
