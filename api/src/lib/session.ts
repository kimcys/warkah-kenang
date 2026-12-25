import type { AdminNotice } from "./admin-notify";
import type { Context, MiddlewareHandler } from "hono";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { ADMIN_IDLE, ADMIN_MAX } from "./security";
import { sha256Hex } from "./crypto";

export const SESSION_DAYS = 30;

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
  role: "couple" | "admin";
}

export type AppEnv = {
  Bindings: Cloudflare.Env;
  Variables: { user: SessionUser; now: number; notifyAdmins: (notice: AdminNotice) => Promise<void>; memoryWaiting: (eventId: string) => Promise<void>;
    /** A package was switched on by a payment: the staff notice (online payments) and the customer's receipt, after the answer is sent. */
    paymentDone: (orderId: string, via: "online" | "manual") => Promise<void> };
};

const COOKIE = "session"; // stored as __Host-session (Secure, Path=/, no Domain)

export function setSessionCookie(c: Context<AppEnv>, token: string, admin = false) {
  setCookie(c, COOKIE, token, { prefix: "host", httpOnly: true, secure: true, sameSite: "Lax", path: "/", maxAge: admin ? ADMIN_MAX / 1000 : SESSION_DAYS * 86400 });
}

export function clearSessionCookie(c: Context<AppEnv>) {
  deleteCookie(c, COOKIE, { prefix: "host", secure: true, path: "/" });
}

export function readSessionToken(c: Context<AppEnv>): string | undefined {
  return getCookie(c, COOKIE, "host");
}

export async function findSessionUser(db: D1Database, token: string, now: number): Promise<SessionUser | null> {
  const idHash = await sha256Hex(token);
  const user = await db
    .prepare(
      "SELECT u.id, u.email, u.name, u.role FROM sessions s JOIN users u ON u.id = s.user_id " +
        "WHERE s.id_hash = ? AND s.expires_at > ?"
    )
    .bind(idHash, now)
    .first<SessionUser>();
  if (user?.role === "admin") {
    // An account promotion cannot upgrade an ordinary session into a staff session.
    const active = await db.prepare("UPDATE sessions SET last_seen = ? WHERE id_hash = ? AND mfa_at > ? AND last_seen > ? RETURNING user_id")
      .bind(now, idHash, now - ADMIN_MAX, now - ADMIN_IDLE).first();
    if (!active) return null;
  }
  return user;
}

export const requireUser: MiddlewareHandler<AppEnv> = async (c, next) => {
  const token = readSessionToken(c);
  const user = token ? await findSessionUser(c.env.DB, token, c.get("now")) : null;
  if (!user) return c.json({ error: "unauthorized" }, 401);
  c.set("user", user);
  await next();
};

/** Staff only. Admin is a role on the user row, set from the command line (npm run make-admin), never through the app. */
export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (c.get("user").role !== "admin") return c.json({ error: "forbidden" }, 403);
  await next();
};

/** State-changing requests must come from our own origin. SameSite=Lax already blocks cross-site cookies; this is the second lock. */
export const sameOriginOnly: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(c.req.method)) return next();
  const origin = c.req.header("Origin");
  if (origin && origin !== new URL(c.req.url).origin) return c.json({ error: "forbidden_origin" }, 403);
  await next();
};
