import { Hono } from "hono";
import { senderFromEnv, type EmailSender } from "./lib/email";
import { sameOriginOnly, type AppEnv } from "./lib/session";
import { authRoutes } from "./routes/auth";
import { eventRoutes } from "./routes/events";
import { publicRoutes } from "./routes/public";
import { weddingRoutes } from "./routes/weddings";

export interface Deps {
  /** Injected in tests; production resolves it from the environment (fails closed without credentials). */
  email: (env: Cloudflare.Env) => EmailSender;
  now: () => number;
}

export function createApp(overrides: Partial<Deps> = {}) {
  const deps: Deps = { email: senderFromEnv, now: Date.now, ...overrides };
  const app = new Hono<AppEnv>();

  app.use("*", async (c, next) => {
    c.set("now", deps.now());
    await next();
  });
  app.use("/api/*", sameOriginOnly);

  app.get("/api/health", async (c) => {
    const row = await c.env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
    return c.json({ ok: row?.ok === 1 });
  });

  app.route("/api/auth", authRoutes(deps.email));
  app.route("/api/weddings", weddingRoutes);
  app.route("/api/events", eventRoutes);
  app.route("/api", publicRoutes);

  app.notFound((c) => c.json({ error: "not_found" }, 404));
  app.onError((err, c) => {
    console.error(err);
    return c.json({ error: err.message === "email_not_configured" ? "email_not_configured" : "internal" }, 500);
  });

  return app;
}

export default createApp();
