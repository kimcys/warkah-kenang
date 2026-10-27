import { Hono } from "hono";
import { allow } from "../lib/ratelimit";
import type { EntitlementRow, EventRow, WeddingRow } from "../lib/rows";
import type { AppEnv } from "../lib/session";
import { DEFAULT_THEME } from "../../../shared/themes";
import { publicConfig } from "../lib/views";

const HOUR = 3_600_000;

export const publicRoutes = new Hono<AppEnv>();

// Guest event config. A short edge cache keeps a wedding-night crowd off the database.
publicRoutes.get("/e/:slug", async (c) => {
  const db = c.env.DB;
  const slug = c.req.param("slug").toLowerCase();
  const event = await db.prepare("SELECT * FROM events WHERE slug = ? AND deleted_at IS NULL").bind(slug).first<EventRow>();
  if (!event) return c.json({ error: "not_found" }, 404);
  const wedding = await db.prepare("SELECT * FROM weddings WHERE id = ?").bind(event.wedding_id).first<WeddingRow>();
  const ent = await db.prepare("SELECT * FROM entitlements WHERE wedding_id = ?").bind(event.wedding_id).first<EntitlementRow>();
  if (!wedding || !ent) return c.json({ error: "not_found" }, 404);
  c.header("Cache-Control", "public, max-age=10, s-maxage=30");
  return c.json({ event: publicConfig(event, wedding, ent, c.get("now")) });
});

// One link for a whole wedding (akad, reception...): its names, theme and the events that are still open to guests.
publicRoutes.get("/w/:slug", async (c) => {
  const db = c.env.DB;
  const wedding = await db.prepare("SELECT * FROM weddings WHERE slug = ?").bind(c.req.param("slug").toLowerCase()).first<WeddingRow>();
  if (!wedding) return c.json({ error: "not_found" }, 404);
  const ent = await db.prepare("SELECT * FROM entitlements WHERE wedding_id = ?").bind(wedding.id).first<EntitlementRow>();
  const rows = await db.prepare("SELECT * FROM events WHERE wedding_id = ? AND deleted_at IS NULL ORDER BY COALESCE(starts_at, created_at), created_at").bind(wedding.id).all<EventRow>();
  if (!ent || !rows.results.length) return c.json({ error: "not_found" }, 404);
  const now = c.get("now");
  c.header("Cache-Control", "public, max-age=10, s-maxage=30");
  return c.json({
    wedding: { slug: wedding.slug, partner1: wedding.partner1, partner2: wedding.partner2, theme: { ...DEFAULT_THEME, ...JSON.parse(wedding.theme_json || "{}") } },
    events: rows.results.map((e) => {
      const cfg = publicConfig(e, wedding, ent, now);
      return { slug: e.slug, name: e.name, date: cfg.date, dateLabel: cfg.dateLabel, time: cfg.time, venue: cfg.venue, coverUrl: cfg.coverUrl, closed: now > cfg.expiresAt };
    })
  });
});

// Guests who cannot scan the QR type the event code printed on the card.
publicRoutes.get("/codes/:code", async (c) => {
  const db = c.env.DB;
  const ip = c.req.header("cf-connecting-ip") ?? "unknown";
  if (!(await allow(db, `code:ip:${ip}`, 30, HOUR, c.get("now")))) return c.json({ error: "rate_limited" }, 429);
  const code = c.req.param("code").trim().replace(/^#/, "").toUpperCase();
  const row = await db.prepare("SELECT slug FROM events WHERE event_code = ? AND deleted_at IS NULL").bind(code).first<{ slug: string }>();
  if (!row) return c.json({ error: "not_found" }, 404);
  return c.json({ slug: row.slug });
});
