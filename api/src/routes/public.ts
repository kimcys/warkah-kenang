import { Hono } from "hono";
import { allow } from "../lib/ratelimit";
import type { EntitlementRow, EventRow, WeddingRow } from "../lib/rows";
import type { AppEnv } from "../lib/session";
import { DEFAULT_THEME } from "../../../shared/themes";
import { publicConfig, quizItems } from "../lib/views";
import { kindInfo } from "../../../shared/event-kinds";
import { readJson } from "../lib/validate";
import * as v from "valibot";

const HOUR = 3_600_000;

export const publicRoutes = new Hono<AppEnv>();

// Guest event config. A short edge cache keeps a wedding-night crowd off the database. An event whose data has been removed (day 60, see
// lib/cleanup.ts) is not found, but says so, so its address can show "this event has been removed" instead of a broken link.
publicRoutes.get("/e/:slug", async (c) => {
  const db = c.env.DB;
  const slug = c.req.param("slug").toLowerCase();
  const event = await db.prepare("SELECT * FROM events WHERE slug = ? AND deleted_at IS NULL").bind(slug).first<EventRow>();
  if (!event) return c.json({ error: "not_found" }, 404);
  if (event.removed_at !== null) return c.json({ error: "removed" }, 404);
  const wedding = await db.prepare("SELECT * FROM weddings WHERE id = ?").bind(event.wedding_id).first<WeddingRow>();
  const ent = await db.prepare("SELECT * FROM entitlements WHERE wedding_id = ?").bind(event.wedding_id).first<EntitlementRow>();
  if (!wedding || !ent) return c.json({ error: "not_found" }, 404);
  c.header("Cache-Control", "public, max-age=10, s-maxage=30");
  return c.json({ event: publicConfig(event, wedding, ent, c.get("now")) });
});

// "Teka Pengantin": a guest picked a choice; only now are they told whether it was right, which one was, and the couple's note.
// Answers never travel with the questions (lib/views.ts guestQuiz), so nobody can read them off the page before playing.
publicRoutes.post("/e/:slug/quiz/:index/answer", async (c) => {
  const db = c.env.DB;
  const body = await readJson(c, v.strictObject({ choice: v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(9)) }));
  const index = Number(c.req.param("index"));
  if (!body || !Number.isInteger(index) || index < 0 || index > 20) return c.json({ error: "invalid_input" }, 400);
  if (!(await allow(db, `quiz:${c.req.header("cf-connecting-ip") ?? "unknown"}`, 600, 60_000, c.get("now")))) return c.json({ error: "slow_down" }, 429);
  const event = await db.prepare("SELECT e.settings_json, w.kind FROM events e JOIN weddings w ON w.id = e.wedding_id WHERE e.slug = ? AND e.deleted_at IS NULL AND e.removed_at IS NULL").bind(c.req.param("slug").toLowerCase()).first<{ settings_json: string; kind: string }>();
  if (!event || !kindInfo(event.kind).quiz) return c.json({ error: "not_found" }, 404);
  let settings: { quiz?: unknown } = {};
  try { settings = JSON.parse(event.settings_json || "{}"); } catch { /* no quiz */ }
  const q = quizItems(settings.quiz)[index];
  if (!q || body.choice >= q.options.length) return c.json({ error: "not_found" }, 404);
  return c.json({ right: body.choice === q.answer, answer: q.answer, ...(q.note ? { note: q.note } : {}) });
});

// One link for a whole wedding (akad, reception...): its names, theme and the events that are still open to guests.
publicRoutes.get("/w/:slug", async (c) => {
  const db = c.env.DB;
  const wedding = await db.prepare("SELECT * FROM weddings WHERE slug = ?").bind(c.req.param("slug").toLowerCase()).first<WeddingRow>();
  if (!wedding) return c.json({ error: "not_found" }, 404);
  const ent = await db.prepare("SELECT * FROM entitlements WHERE wedding_id = ?").bind(wedding.id).first<EntitlementRow>();
  const rows = await db.prepare("SELECT * FROM events WHERE wedding_id = ? AND deleted_at IS NULL AND removed_at IS NULL ORDER BY COALESCE(starts_at, created_at), created_at").bind(wedding.id).all<EventRow>();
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
  const row = await db.prepare("SELECT slug FROM events WHERE event_code = ? AND deleted_at IS NULL AND removed_at IS NULL").bind(code).first<{ slug: string }>();
  if (!row) return c.json({ error: "not_found" }, 404);
  return c.json({ slug: row.slug });
});
