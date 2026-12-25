import { maskEmail } from "../lib/security";
import { displayNames } from "../../../shared/event-kinds";
import { Hono } from "hono";
import * as v from "valibot";
import { PACKAGES } from "../../../shared/packages";
import { offersFor } from "../lib/billing";
import { getEntitlement } from "../lib/entitlements";
import { grantManually } from "../lib/manual";
import type { EventRow, WeddingRow } from "../lib/rows";
import { requireAdmin, requireUser, type AppEnv } from "../lib/session";
import { readJson } from "../lib/validate";
import { entitlementView } from "../lib/views";

// Staff tools for a payment made by hand: find the customer who wrote to us, then activate what they paid for.
export const adminRoutes = new Hono<AppEnv>();
adminRoutes.use("*", requireUser, requireAdmin);

/** A LIKE pattern that matches the text literally, so a search for "100%" or "a_b" means what it says. */
const like = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

interface Found extends WeddingRow {
  owner_email: string;
}

async function describe(db: D1Database, w: Found) {
  const ent = await getEntitlement(db, w.id);
  const events = await db.prepare("SELECT slug, name FROM events WHERE wedding_id = ? AND deleted_at IS NULL ORDER BY created_at").bind(w.id).all<Pick<EventRow, "slug" | "name">>();
  return {
    id: w.id,
    names: displayNames(w.partner1, w.partner2),
    weddingDate: w.wedding_date,
    ownerEmail: maskEmail(w.owner_email),
    createdAt: w.created_at,
    events: events.results,
    entitlement: entitlementView(ent),
    offers: offersFor(ent?.package ?? "preview")
  };
}

// By either partner name, the owner's email, the wedding id, or an event slug (what the customer's email to Warkah contains). No query lists the newest.
adminRoutes.get("/weddings", async (c) => {
  const db = c.env.DB;
  const q = (c.req.query("q") ?? "").trim().slice(0, 100);
  const rows = await db
    .prepare(
      "SELECT w.*, u.email AS owner_email FROM weddings w JOIN users u ON u.id = w.owner_user_id " +
        "WHERE ?1 = '' OR u.email LIKE ?2 ESCAPE '\\' OR w.id = ?1 OR w.slug LIKE ?2 ESCAPE '\\' " +
        "OR w.partner1 LIKE ?2 ESCAPE '\\' OR w.partner2 LIKE ?2 ESCAPE '\\' " +
        "OR EXISTS (SELECT 1 FROM events e WHERE e.wedding_id = w.id AND e.slug LIKE ?2 ESCAPE '\\') " +
        "ORDER BY w.created_at DESC LIMIT 20"
    )
    .bind(q, like(q))
    .all<Found>();
  return c.json({ weddings: await Promise.all(rows.results.map((w) => describe(db, w))) });
});

const GrantSchema = v.strictObject({
  package: v.picklist(Object.keys(PACKAGES) as [string, ...string[]]),
  amountSen: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(10_000_000))),
  note: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(200)))
});

adminRoutes.post("/weddings/:id/grant", async (c) => {
  const db = c.env.DB;
  const body = await readJson(c, GrantSchema);
  if (!body) return c.json({ error: "invalid_input" }, 400);
  const wedding = await db
    .prepare("SELECT w.*, u.email AS owner_email FROM weddings w JOIN users u ON u.id = w.owner_user_id WHERE w.id = ?")
    .bind(c.req.param("id"))
    .first<Found>();
  if (!wedding) return c.json({ error: "not_found" }, 404);

  const result = await grantManually(db, wedding, c.get("user"), body, c.get("now"));
  if (!result.ok) return c.json({ error: result.error }, result.error === "not_an_upgrade" ? 409 : 400);
  await c.get("paymentDone")(result.orderId, "manual");   // the customer's receipt
  return c.json({ granted: { orderId: result.orderId, package: result.package, amountSen: result.amountSen }, wedding: await describe(db, wedding) });
});
