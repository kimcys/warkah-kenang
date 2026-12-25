import { sitePage } from "./routes/site-pages";
import { marketingSampleRoutes } from "./routes/marketing-samples";
import { audit } from "./lib/security";
import { Hono } from "hono";
import { senderFromEnv, type EmailSender } from "./lib/email";
import { providerFromEnv, type PaymentProvider } from "./lib/payments";
import { sameOriginOnly, type AppEnv } from "./lib/session";
import { runDaily } from "./lib/daily";
import { notifyAdmins } from "./lib/admin-notify";
import { adminRoutes } from "./routes/admin";
import { authRoutes } from "./routes/auth";
import { billingRoutes } from "./routes/billing";
import { eventRoutes } from "./routes/events";
import { guestMemoryRoutes, mediaRoutes, ownerMemoryRoutes } from "./routes/memories";
import { siteRoutes } from "./routes/site";
import { publicRoutes } from "./routes/public";
import { weddingRoutes } from "./routes/weddings";
import { flushDue, memoryWaiting, pushAdmins } from "./lib/push";
import { pushRoutes } from "./routes/push";
import { backupMedia } from "./lib/backup";
import { paymentDone, reconcilePending } from "./lib/payment-confirm";

export interface Deps {
  /** Injected in tests; production resolves it from the environment (fails closed without credentials). */
  email: (env: Cloudflare.Env) => EmailSender;
  /** Injected in tests; production resolves it from the environment (fails closed without credentials). */
  payments: (env: Cloudflare.Env) => PaymentProvider;
  now: () => number;
  /** Reaches the browsers' push services; injected in tests. */
  pushFetch: typeof fetch;
}

export function createApp(overrides: Partial<Deps> = {}) {
  const deps: Deps = { email: senderFromEnv, payments: providerFromEnv, now: Date.now, pushFetch: (...args) => fetch(...args), ...overrides };
  const app = new Hono<AppEnv>();

  app.use("*", async (c, next) => {
    c.set("now", deps.now());
    // Tells the admin accounts about a sign-up, an upgrade request or a payment. On the deployed Worker it runs after the response is sent
    // (waitUntil), so it never slows the couple down; without an execution context (tests) it is awaited. It never throws.
    c.set("notifyAdmins", (notice) => {
      const work = notifyAdmins(c.env, deps.email, notice, c.get("now"), (n) => pushAdmins(c.env, deps.pushFetch, n, c.get("now")));
      try { c.executionCtx.waitUntil(work); return Promise.resolve(); } catch { return work; }
    });
    // Tells the host's devices that a guest's memory waits for approval, after the guest has been answered.
    c.set("memoryWaiting", (eventId) => {
      const work = memoryWaiting(c.env, deps.pushFetch, eventId, c.get("now"));
      try { c.executionCtx.waitUntil(work); return Promise.resolve(); } catch { return work; }
    });
    // The staff notice and the customer's receipt after a package is switched on by a payment, after the answer is sent.
    c.set("paymentDone", (orderId, via) => {
      const work = paymentDone(c.env, deps.email, deps.pushFetch, orderId, via, c.get("now"));
      try { c.executionCtx.waitUntil(work); return Promise.resolve(); } catch { return work; }
    });
    await next();
  });
  app.use("*", audit);
  app.use("/api/*", sameOriginOnly);
  // API answers carry sessions, orders and private data: shared caches must not keep them unless a route says otherwise
  // (the public event config and wall list set their own short cache).
  app.use("/api/*", async (c, next) => {
    await next();
    c.res.headers.set("X-Content-Type-Options", "nosniff");
    if (!c.res.headers.has("Cache-Control")) c.res.headers.set("Cache-Control", "no-store");
  });

  app.get("/api/health", async (c) => {
    const row = await c.env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    return c.json({ ok: row?.ok === 1 });
  });

  app.route("/api/auth", authRoutes(deps.email));
  app.route("/api/admin", adminRoutes);
  app.route("/api/push", pushRoutes(deps.pushFetch));
  app.route("/api/billing", billingRoutes(deps.payments));
  app.route("/api/weddings", weddingRoutes);
  app.route("/api/events", eventRoutes);
  app.route("/api/events", ownerMemoryRoutes);
  app.route("/api", guestMemoryRoutes);
  app.route("/api", publicRoutes);
  app.route("/media", mediaRoutes);
  app.route("/site", siteRoutes);
  app.route("/marketing-samples", marketingSampleRoutes);

  // The public pages come from the build's saved copies; guest walls and the app are its shell, kept out of search results; an
  // address with no event is a real 404 (routes/site-pages.ts).
  app.notFound(sitePage);
  app.onError((err, c) => {
    console.error(err);
    const known = ["email_not_configured", "payment_not_configured"];
    return c.json({ error: known.includes(err.message) ? err.message : "internal" }, 500);
  });

  return app;
}

const app = createApp();

/** The ten-minute payment check, with the real provider and email. Without CHIP set up there is nothing to check. */
export async function reconcileScheduled(env: Cloudflare.Env, now: number, deps: Pick<Deps, "email" | "payments" | "pushFetch"> = { email: senderFromEnv, payments: providerFromEnv, pushFetch: (...args) => fetch(...args) }) {
  let provider: PaymentProvider;
  try { provider = deps.payments(env); } catch { return { checked: 0, granted: 0 }; }   // payments not configured
  if (provider.name !== "chip" || !provider.retrievePayment) return { checked: 0, granted: 0 };
  return reconcilePending(env.DB, provider, now, (orderId) => paymentDone(env, deps.email, deps.pushFetch, orderId, "online", now));
}

export default {
  fetch: app.fetch,
  async scheduled(controller: ScheduledController, env: Cloudflare.Env, ctx: ExecutionContext) {
    if (controller.cron === "*/10 * * * *") {
      // tell hosts about memories that arrived soon after their last notification
      ctx.waitUntil(flushDue(env, (...args) => fetch(...args), Date.now()).catch((e) => console.error("push check failed", e)));
      // once an hour, at :10: copy new uploads to the backup bucket (wrangler.toml [triggers])
      if (new Date(controller.scheduledTime).getUTCMinutes() === 10) ctx.waitUntil(backupMedia(env.MEDIA, env.BACKUP, "kenang").catch((e) => console.error("backup failed", e)));
      // the backup for lost payment callbacks: ask CHIP about every unpaid checkout of the last 48 hours (lib/payment-confirm.ts)
      ctx.waitUntil(reconcileScheduled(env, Date.now()));
      return;
    }
    // The time the cron was scheduled for, so a delayed run still judges "closing soon" and "expired" by the day it was meant for.
    ctx.waitUntil(runDaily(env, controller.scheduledTime ?? Date.now()));
  }
} satisfies ExportedHandler<Cloudflare.Env>;
