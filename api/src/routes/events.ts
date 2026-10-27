import { Hono } from "hono";
import { ownedEvent } from "../lib/access";
import { dayStartMs, syncExpiry } from "../lib/events";
import { DEFAULT_SETTINGS, type EventRow } from "../lib/rows";
import { requireUser, type AppEnv } from "../lib/session";
import { PatchEventSchema, readJson } from "../lib/validate";
import { getEntitlement } from "../lib/entitlements";
import { eventView } from "../lib/views";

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
