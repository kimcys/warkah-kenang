import { Hono } from "hono";
import * as v from "valibot";
import { sha256Hex } from "../lib/crypto";
import { MAX_DEVICES, deliver, vapidKeys } from "../lib/push";
import { allow } from "../lib/ratelimit";
import { readSessionToken, requireUser, type AppEnv } from "../lib/session";
import { readJson } from "../lib/validate";
import { fromB64u, isPushEndpoint } from "../lib/webpush";

const Endpoint = v.pipe(v.string(), v.maxLength(1000), v.check(isPushEndpoint));
const key = (bytes: number, first?: number) => v.pipe(v.string(), v.maxLength(120), v.regex(/^[A-Za-z0-9_-]+$/), v.check((s) => {
  try { const b = fromB64u(s); return b.length === bytes && (first === undefined || b[0] === first); } catch { return false; }
}));
const SubscribeSchema = v.strictObject({
  endpoint: Endpoint, p256dh: key(65, 4), auth: key(16), lang: v.picklist(["ms", "en"]),
  /** Sent on every visit by a device that already said yes: refreshes its row, and never switches anything on. */
  renew: v.optional(v.boolean())
});

/** This device's notifications. Everything here belongs to the signed-in account. */
export const pushRoutes = (send: typeof fetch) => {
  const push = new Hono<AppEnv>();
  push.use("*", requireUser);

  push.get("/key", (c) => c.json({ key: vapidKeys(c.env)?.publicKey ?? null }));

  push.post("/subscriptions", async (c) => {
    if (!vapidKeys(c.env)) return c.json({ error: "unavailable" }, 503);
    const body = await readJson(c, SubscribeSchema);
    if (!body) return c.json({ error: "invalid_input" }, 400);
    const db = c.env.DB, user = c.get("user"), now = c.get("now");
    const session = await db.prepare("SELECT public_id FROM sessions WHERE id_hash = ?").bind(await sha256Hex(readSessionToken(c)!)).first<{ public_id: string }>();
    if (body.renew) {
      const kept = await db.prepare("UPDATE push_subscriptions SET session_id = ?, p256dh = ?, auth = ?, lang = ? WHERE endpoint = ? AND user_id = ?")
        .bind(session?.public_id ?? null, body.p256dh, body.auth, body.lang, body.endpoint, user.id).run();
      // Someone else signed in on this device: the earlier account's notifications must not keep arriving here.
      if (!kept.meta.changes) await db.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(body.endpoint).run();
      return c.json({ on: kept.meta.changes > 0 });
    }
    if (!(await allow(db, `push:${user.id}`, 20, 3_600_000, now))) return c.json({ error: "rate_limited" }, 429);
    await db.batch([
      db.prepare("INSERT INTO push_subscriptions (endpoint, user_id, session_id, p256dh, auth, lang, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) " +
        "ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, session_id = excluded.session_id, p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang, created_at = excluded.created_at")
        .bind(body.endpoint, user.id, session?.public_id ?? null, body.p256dh, body.auth, body.lang, now),
      db.prepare("DELETE FROM push_subscriptions WHERE user_id = ? AND endpoint NOT IN (SELECT endpoint FROM push_subscriptions WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT ?)")
        .bind(user.id, user.id, MAX_DEVICES)
    ]);
    // The first notification says it works, on the device itself.
    const hello = deliver(c.env, send, [body], (lang) => lang === "en"
      ? { title: "Notifications are on", body: "We'll tell you here when something needs you.", url: "/app", tag: "hello" }
      : { title: "Notifikasi dihidupkan", body: "Kami akan maklumkan di sini apabila ada yang perlu disemak.", url: "/app", tag: "hello" }, now);
    try { c.executionCtx.waitUntil(hello); } catch { await hello; }
    return c.json({ on: true }, 201);
  });

  push.delete("/subscriptions", async (c) => {
    const body = await readJson(c, v.strictObject({ endpoint: Endpoint }));
    if (!body) return c.json({ error: "invalid_input" }, 400);
    await c.env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ? AND user_id = ?").bind(body.endpoint, c.get("user").id).run();
    return c.json({ on: false });
  });

  return push;
};
