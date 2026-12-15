import { maskEmail } from "../lib/security";
import { Hono } from "hono";
import { DEFAULT_THEME } from "../../../shared/themes";
import { isValidSlug } from "../../../shared/slugs";
import { grantStatement } from "../lib/entitlements";
import { createEvent, dayStartMs, syncExpiry } from "../lib/events";
import { ownedWedding } from "../lib/access";
import { allow } from "../lib/ratelimit";
import type { EntitlementRow, EventRow, WeddingRow } from "../lib/rows";
import { requireUser, type AppEnv } from "../lib/session";
import { randomSuffix, slugify } from "../lib/text";
import { CreateEventSchema, CreateWeddingSchema, PatchWeddingSchema, readJson } from "../lib/validate";
import { eventView, weddingView } from "../lib/views";
import { adminNoticeEmail } from "../lib/emails";
import { displayNames, kindInfo, kindOf } from "../../../shared/event-kinds";
import { dateLabel } from "../../../shared/access";

const MAX_WEDDINGS_PER_USER = 3;
const HOUR = 3_600_000;

const eventsOf = (db: D1Database, weddingId: string) =>
  db.prepare("SELECT * FROM events WHERE wedding_id = ? AND deleted_at IS NULL ORDER BY created_at").bind(weddingId).all<EventRow>();
const entitlementOf = (db: D1Database, weddingId: string) =>
  db.prepare("SELECT * FROM entitlements WHERE wedding_id = ?").bind(weddingId).first<EntitlementRow>();

export const weddingRoutes = new Hono<AppEnv>();
weddingRoutes.use("*", requireUser);

weddingRoutes.post("/", async (c) => {
  const user = c.get("user");
  const body = await readJson(c, CreateWeddingSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  if (body.slug !== undefined && !isValidSlug(body.slug)) return c.json({ error: "invalid_slug" }, 400);

  const now = c.get("now");
  const db = c.env.DB;
  if (!(await allow(db, `wedding:create:${user.id}`, 10, HOUR, now))) return c.json({ error: "rate_limited" }, 429);

  const kind = kindOf(body.kind);
  const explicit = body.slug !== undefined;
  const base = explicit ? body.slug! : slugify(kind === "wedding" ? `${body.partner1}-${body.partner2}` : body.partner1).slice(0, 36).replace(/-+$/, "");
  const id = crypto.randomUUID();

  for (let attempt = 0; attempt < 6; attempt++) {
    let slug = attempt === 0 ? base : `${base.slice(0, 34)}-${randomSuffix(4)}`;
    if (slug.length < 2) slug = `wedding-${randomSuffix(6)}`;
    try {
      // The cap check is part of the insert, so parallel requests cannot exceed it. The preview package is
      // granted in the same batch; nothing the client sends can choose a package.
      const [inserted] = await db.batch([
        db
          .prepare(
            "INSERT INTO weddings (id, owner_user_id, slug, partner1, partner2, partner1_full, partner2_full, wedding_date, venue, address, theme_json, created_at, kind) " +
              "SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?14 WHERE (SELECT COUNT(*) FROM weddings WHERE owner_user_id = ?2) < ?13"
          )
          .bind(id, user.id, slug, body.partner1, kind === "wedding" ? body.partner2 ?? "" : "", body.partner1Full ?? null, kind === "wedding" ? body.partner2Full ?? null : null, body.weddingDate ?? null, body.venue ?? null, body.address ?? null, JSON.stringify(DEFAULT_THEME), now, MAX_WEDDINGS_PER_USER, kind),
        grantStatement(db, id, "preview", now)
      ]);
      if (inserted.meta.changes === 0) return c.json({ error: "wedding_limit" }, 403);
      const row = await db.prepare("SELECT * FROM weddings WHERE id = ?").bind(id).first<WeddingRow>();
      // Warkah staff are told about every new (free) sign-up. Best effort: the couple's sign-up never waits on or fails because of it.
      await c.get("notifyAdmins")({
        kind: "admin_new_wedding", ref: id,
        content: adminNoticeEmail({
          kind: "admin_new_wedding", title: `Pendaftaran baharu (percuma): ${displayNames(body.partner1, kind === "wedding" ? body.partner2 : "")}`,
          intro: "Satu majlis baharu telah didaftarkan dengan pakej Percuma. / A new event has been registered on the free package.",
          rows: [["Jenis majlis / Kind", `${kindInfo(kind).label.ms} / ${kindInfo(kind).label.en}`], ["Nama / Name", displayNames(body.partner1, kind === "wedding" ? body.partner2 : "")], ["Akaun / Account", maskEmail(user.email)], ["Tarikh majlis / Date", body.weddingDate ? dateLabel(body.weddingDate) : "-"], ["Tempat / Venue", body.venue || "-"], ["Pakej / Package", "Percuma"]],
          buttonUrl: `${c.env.PUBLIC_ORIGIN.replace(/\/$/, "")}/app/admin`, buttonLabel: "Buka panel admin"
        })
      });
      return c.json({ wedding: weddingView(row!, await entitlementOf(db, id), []) }, 201);
    } catch (err) {
      if (String((err as Error).message).includes("weddings.slug")) {
        if (explicit) return c.json({ error: "slug_taken" }, 409);
        continue;
      }
      throw err;
    }
  }
  return c.json({ error: "slug_taken" }, 409);
});

weddingRoutes.get("/", async (c) => {
  const db = c.env.DB;
  const rows = await db.prepare("SELECT * FROM weddings WHERE owner_user_id = ? ORDER BY created_at").bind(c.get("user").id).all<WeddingRow>();
  const weddings = await Promise.all(
    rows.results.map(async (w) => weddingView(w, await entitlementOf(db, w.id), (await eventsOf(db, w.id)).results))
  );
  return c.json({ weddings });
});

weddingRoutes.get("/:id", async (c) => {
  const db = c.env.DB;
  const w = await ownedWedding(db, c.get("user"), c.req.param("id"));
  if (!w) return c.json({ error: "not_found" }, 404);
  return c.json({ wedding: weddingView(w, await entitlementOf(db, w.id), (await eventsOf(db, w.id)).results) });
});

const COLUMNS = {
  partner1: "partner1",
  partner2: "partner2",
  partner1Full: "partner1_full",
  partner2Full: "partner2_full",
  weddingDate: "wedding_date",
  venue: "venue",
  address: "address",
  kind: "kind"
} as const;

weddingRoutes.patch("/:id", async (c) => {
  const db = c.env.DB;
  const w = await ownedWedding(db, c.get("user"), c.req.param("id"));
  if (!w) return c.json({ error: "not_found" }, 404);
  const body = await readJson(c, PatchWeddingSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);

  // A wedding must keep two names; another kind keeps one. Checked on the row as it would be after the change.
  const nextKind = kindOf(body.kind ?? w.kind);
  const nextPartner2 = body.partner2 !== undefined ? body.partner2 : w.partner2;
  if (nextKind === "wedding" && !String(nextPartner2 ?? "").trim()) return c.json({ error: "invalid_input" }, 400);
  if (nextKind !== "wedding" && body.kind !== undefined) (body as Record<string, unknown>).partner2 = "";

  const sets: string[] = [];
  const values: unknown[] = [];
  for (const [key, column] of Object.entries(COLUMNS)) {
    const value = (body as Record<string, unknown>)[key];
    if (value !== undefined) {
      sets.push(`${column} = ?`);
      values.push(value);
    }
  }
  if (body.theme) {
    sets.push("theme_json = ?");
    values.push(JSON.stringify(body.theme));
  }
  await db.prepare(`UPDATE weddings SET ${sets.join(", ")} WHERE id = ?`).bind(...values, w.id).run();
  if (body.weddingDate !== undefined) await syncExpiry(db, w.id);
  const row = await db.prepare("SELECT * FROM weddings WHERE id = ?").bind(w.id).first<WeddingRow>();
  return c.json({ wedding: weddingView(row!, await entitlementOf(db, w.id), (await eventsOf(db, w.id)).results) });
});

weddingRoutes.get("/:id/events", async (c) => {
  const db = c.env.DB;
  const w = await ownedWedding(db, c.get("user"), c.req.param("id"));
  if (!w) return c.json({ error: "not_found" }, 404);
  const ent = await entitlementOf(db, w.id);
  return c.json({ events: (await eventsOf(db, w.id)).results.map((e) => eventView(e, w, ent)) });
});

weddingRoutes.post("/:id/events", async (c) => {
  const db = c.env.DB;
  const user = c.get("user");
  const w = await ownedWedding(db, user, c.req.param("id"));
  if (!w) return c.json({ error: "not_found" }, 404);
  const body = await readJson(c, CreateEventSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  const now = c.get("now");
  if (!(await allow(db, `event:create:${user.id}`, 30, HOUR, now))) return c.json({ error: "rate_limited" }, 429);

  const result = await createEvent(
    db,
    w,
    { name: body.name, startsAt: body.date ? dayStartMs(body.date) : w.wedding_date ? dayStartMs(w.wedding_date) : null, slug: body.slug, hashtag: body.hashtag },
    now
  );
  if (!result.ok) return c.json({ error: result.error }, result.error === "slug_taken" ? 409 : result.error === "event_limit" ? 403 : 400);
  return c.json({ event: eventView(result.event, w, await entitlementOf(db, w.id)) }, 201);
});
