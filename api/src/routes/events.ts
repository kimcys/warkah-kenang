import { Hono } from "hono";
import { ownedEvent } from "../lib/access";
import { dayStartMs, syncExpiry } from "../lib/events";
import { DEFAULT_SETTINGS, type EventRow } from "../lib/rows";
import { requireUser, type AppEnv } from "../lib/session";
import { PatchEventSchema, readJson } from "../lib/validate";
import { getEntitlement } from "../lib/entitlements";
import { eventView } from "../lib/views";
import { coverKey, frameKey } from "../lib/cover";
import { EXTENSION, contentTypeFor, parsePng, sniff } from "../lib/media";
import { allow } from "../lib/ratelimit";
import { LIMITS } from "../../../shared/limits";

export const eventRoutes = new Hono<AppEnv>();
eventRoutes.use("*", requireUser);

eventRoutes.get("/:id", async (c) => {
  const found = await ownedEvent(c.env.DB, c.get("user"), c.req.param("id"));
  if (!found) return c.json({ error: "not_found" }, 404);
  return c.json({ event: eventView(found.event, found.wedding, await getEntitlement(c.env.DB, found.wedding.id)) });
});

eventRoutes.patch("/:id", async (c) => {
  const db = c.env.DB;
  const found = await ownedEvent(db, c.get("user"), c.req.param("id"));
  if (!found) return c.json({ error: "not_found" }, 404);
  const body = await readJson(c, PatchEventSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);

  const sets: string[] = [];
  const values: unknown[] = [];
  if (body.name !== undefined) (sets.push("name = ?"), values.push(body.name));
  if (body.date !== undefined) (sets.push("starts_at = ?"), values.push(body.date === null ? null : dayStartMs(body.date)));
  if (body.hashtag !== undefined) (sets.push("hashtag = ?"), values.push(body.hashtag === null ? null : `#${body.hashtag.replace(/^#/, "")}`));
  if (body.acceptingUploads !== undefined) (sets.push("accepting_uploads = ?"), values.push(body.acceptingUploads ? 1 : 0));
  if (body.settings?.frames?.includes("custom") && !found.event.frame_key) return c.json({ error: "no_overlay" }, 400);
  if (body.settings?.frames) {
    // a package may allow only some frames (the free one allows one)
    const cap = (await getEntitlement(db, found.wedding.id))?.frames_cap ?? null;
    if (cap !== null && body.settings.frames.length > cap) return c.json({ error: "frame_limit", limit: cap }, 400);
  }
  if (body.settings !== undefined) {
    let current: Record<string, unknown> = {};
    try {
      current = JSON.parse(found.event.settings_json);
    } catch { /* keep defaults */ }
    sets.push("settings_json = ?");
    values.push(JSON.stringify({ ...DEFAULT_SETTINGS, ...current, ...body.settings }));
  }
  await db.prepare(`UPDATE events SET ${sets.join(", ")} WHERE id = ?`).bind(...values, found.event.id).run();
  if (body.date !== undefined) await syncExpiry(db, found.wedding.id);
  const row = await db.prepare("SELECT * FROM events WHERE id = ?").bind(found.event.id).first<EventRow>();
  return c.json({ event: eventView(row!, found.wedding, await getEntitlement(db, found.wedding.id)) });
});

// Soft delete. The row keeps counting against the wedding's event slots, and the daily cleanup removes the data later.
eventRoutes.delete("/:id", async (c) => {
  const db = c.env.DB;
  const found = await ownedEvent(db, c.get("user"), c.req.param("id"));
  if (!found) return c.json({ error: "not_found" }, 404);
  await db.prepare("UPDATE events SET deleted_at = ?, accepting_uploads = 0 WHERE id = ?").bind(c.get("now"), found.event.id).run();
  return c.json({ ok: true });
});

// The cover photo: one per event, cropped by the app to a fixed shape before it is sent. Replacing it deletes the old file.
eventRoutes.put("/:id/cover", async (c) => {
  const db = c.env.DB;
  const found = await ownedEvent(db, c.get("user"), c.req.param("id"));
  if (!found) return c.json({ error: "not_found" }, 404);
  if (!(await allow(db, `cover:${c.get("user").id}`, 20, 3_600_000, c.get("now")))) return c.json({ error: "rate_limited" }, 429);
  const form = await c.req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return c.json({ error: "file_required" }, 400);
  if (file.size > LIMITS.imageBytes) return c.json({ error: "too_large" }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniff(bytes);
  if (kind !== "jpeg" && kind !== "png" && kind !== "webp") return c.json({ error: "unsupported_media" }, 415);

  const key = coverKey(found.event.id, c.get("now"), EXTENSION[kind]);
  await c.env.MEDIA.put(key, bytes, { httpMetadata: { contentType: contentTypeFor(kind, "image") } });
  await db.prepare("UPDATE events SET cover_key = ? WHERE id = ?").bind(key, found.event.id).run();
  if (found.event.cover_key) await c.env.MEDIA.delete(found.event.cover_key).catch((e) => console.error("cover delete failed", e));
  const row = await db.prepare("SELECT * FROM events WHERE id = ?").bind(found.event.id).first<EventRow>();
  return c.json({ event: eventView(row!, found.wedding, await getEntitlement(db, found.wedding.id)) });
});

eventRoutes.delete("/:id/cover", async (c) => {
  const db = c.env.DB;
  const found = await ownedEvent(db, c.get("user"), c.req.param("id"));
  if (!found) return c.json({ error: "not_found" }, 404);
  if (found.event.cover_key) {
    await db.prepare("UPDATE events SET cover_key = NULL WHERE id = ?").bind(found.event.id).run();
    await c.env.MEDIA.delete(found.event.cover_key).catch((e) => console.error("cover delete failed", e));
  }
  const row = await db.prepare("SELECT * FROM events WHERE id = ?").bind(found.event.id).first<EventRow>();
  return c.json({ event: eventView(row!, found.wedding, await getEntitlement(db, found.wedding.id)) });
});

// The couple's own camera frame: a transparent PNG in the 4:5 shape of the photo (1000 x 1250 is ideal). It is drawn over each
// guest photo on their phone. One per event; replacing it deletes the old file.
eventRoutes.put("/:id/frame-overlay", async (c) => {
  const db = c.env.DB;
  const found = await ownedEvent(db, c.get("user"), c.req.param("id"));
  if (!found) return c.json({ error: "not_found" }, 404);
  if (!(await allow(db, `overlay:${c.get("user").id}`, 20, 3_600_000, c.get("now")))) return c.json({ error: "rate_limited" }, 429);
  const form = await c.req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return c.json({ error: "file_required" }, 400);
  if (file.size > 1_500_000) return c.json({ error: "too_large" }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  const png = parsePng(bytes);
  if (!png) return c.json({ error: "unsupported_media" }, 415);
  if (png.width < 600 || png.width > 2500 || Math.abs(png.width / png.height - 0.8) > 0.02) return c.json({ error: "bad_dimensions" }, 400);
  if (!png.hasAlpha) return c.json({ error: "needs_transparency" }, 400);

  const key = frameKey(found.event.id, c.get("now"));
  await c.env.MEDIA.put(key, bytes, { httpMetadata: { contentType: "image/png" } });
  await db.prepare("UPDATE events SET frame_key = ? WHERE id = ?").bind(key, found.event.id).run();
  if (found.event.frame_key) await c.env.MEDIA.delete(found.event.frame_key).catch((e) => console.error("overlay delete failed", e));
  const row = await db.prepare("SELECT * FROM events WHERE id = ?").bind(found.event.id).first<EventRow>();
  return c.json({ event: eventView(row!, found.wedding, await getEntitlement(db, found.wedding.id)) });
});

eventRoutes.delete("/:id/frame-overlay", async (c) => {
  const db = c.env.DB;
  const found = await ownedEvent(db, c.get("user"), c.req.param("id"));
  if (!found) return c.json({ error: "not_found" }, 404);
  if (found.event.frame_key) {
    await db.prepare("UPDATE events SET frame_key = NULL WHERE id = ?").bind(found.event.id).run();
    await c.env.MEDIA.delete(found.event.frame_key).catch((e) => console.error("overlay delete failed", e));
    // it can no longer be offered to guests: take it out of the couple's chosen frames
    let settings: Record<string, unknown> = {};
    try { settings = JSON.parse(found.event.settings_json); } catch { /* keep empty */ }
    if (Array.isArray(settings.frames)) {
      const rest = (settings.frames as string[]).filter((f) => f !== "custom");
      if (rest.some((f) => !f.startsWith("strip"))) settings.frames = rest;
      else delete settings.frames;
      await db.prepare("UPDATE events SET settings_json = ? WHERE id = ?").bind(JSON.stringify(settings), found.event.id).run();
    }
  }
  const row = await db.prepare("SELECT * FROM events WHERE id = ?").bind(found.event.id).first<EventRow>();
  return c.json({ event: eventView(row!, found.wedding, await getEntitlement(db, found.wedding.id)) });
});
