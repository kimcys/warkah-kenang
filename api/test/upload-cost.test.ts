import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { LIMITS } from "../../shared/limits";
import { createApp } from "../src/index";
import { dailyGuestBytes } from "../src/lib/memories";
import { grantPackage } from "../src/lib/entitlements";
import { harness, jpeg, uniq } from "./helpers";

const DAY = 86_400_000, MY = 8 * 3_600_000;
const dayStart = (now: number) => Math.floor((now + MY) / DAY) * DAY - MY;

/** The storage bucket, counting every write, so a test can prove that a refused upload never reached R2. */
function countingBucket() {
  let puts = 0;
  const bucket = new Proxy(env.MEDIA, {
    get(target, prop) {
      if (prop === "put") return (...args: Parameters<R2Bucket["put"]>) => { puts++; return target.put(...args); };
      const v = Reflect.get(target, prop);
      return typeof v === "function" ? v.bind(target) : v;
    }
  });
  return { bucket, puts: () => puts };
}

async function setup() {
  const h = harness();
  const cookie = await h.signIn(`cost-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  const r2 = countingBucket();
  const app = createApp({ email: () => ({ send: async () => ({ id: "x" }) }), now: () => h.clock.now });
  const send = (fields: Record<string, string>, file: File | null, path = `/api/e/${event.slug}/memories`, who?: string) => {
    const fd = new FormData();
    for (const [k, v] of Object.entries(fields)) fd.set(k, v);
    if (file) fd.set("file", file);
    return app.request(`https://kenang.test${path}`, { method: "POST", headers: { "cf-connecting-ip": h.ip, ...(who ? { Cookie: who } : {}) }, body: fd }, { ...env, MEDIA: r2.bucket });
  };
  return { h, cookie, wedding, event, r2, send };
}

describe("what an anonymous upload can cost", () => {
  it("checks the free plan's limit before anything is written to storage", async () => {
    const s = await setup();
    for (let i = 0; i < 3; i++) expect((await s.send({ type: "message", name: "G", message: `Tahniah ${i}` }, null)).status).toBe(201);
    const before = s.r2.puts();
    const res = await s.send({ type: "photo", name: "G", clientId: crypto.randomUUID() }, jpeg());
    expect(res.status).toBe(403);
    expect((await res.json() as any).error).toBe("memory_limit");
    expect(s.r2.puts()).toBe(before);   // refused before the R2 write
  });

  it("keeps each event's guest files within a daily byte budget, by package", async () => {
    const s = await setup();
    expect(dailyGuestBytes("preview")).toBe(LIMITS.dailyGuestBytes.preview);
    expect(dailyGuestBytes("foto")).toBe(LIMITS.dailyGuestBytes.foto);
    expect(dailyGuestBytes("something-new")).toBe(LIMITS.dailyGuestBytes.foto);
    expect(LIMITS.dailyGuestBytes.preview).toBeLessThan(LIMITS.dailyGuestBytes.foto);

    const key = `bytes:${s.event.id}`;
    const used = async () => (await env.DB.prepare("SELECT count FROM rate_limits WHERE key = ? AND window_start = ?").bind(key, dayStart(s.h.clock.now)).first<{ count: number }>())?.count ?? 0;
    expect((await s.send({ type: "photo", name: "G" }, jpeg(1000))).status).toBe(201);
    expect(await used()).toBe(1000);

    // nearly all of today's budget is gone: the next file does not fit and never reaches storage
    await env.DB.prepare("UPDATE rate_limits SET count = ? WHERE key = ? AND window_start = ?").bind(LIMITS.dailyGuestBytes.preview - 500, key, dayStart(s.h.clock.now)).run();
    const before = s.r2.puts();
    const res = await s.send({ type: "photo", name: "G" }, jpeg(1000));
    expect(res.status).toBe(429);
    expect((await res.json() as any).error).toBe("daily_limit");
    expect(s.r2.puts()).toBe(before);
    // a wish costs no storage and still gets through; the couple's own upload is not counted
    expect((await s.send({ type: "message", name: "G", message: "Tahniah" }, null)).status).toBe(201);
    const spent = await used();
    expect((await s.send({ type: "photo", message: "Kami" }, jpeg(1000), `/api/events/${s.event.id}/memories`, s.cookie)).status).toBe(201);
    expect(await used()).toBe(spent);
  });

  it("starts a new budget the next Malaysian day, and a paid event gets the larger one", async () => {
    const s = await setup();
    await grantPackage(env.DB, s.wedding.id, "foto", s.h.clock.now);
    await env.DB.prepare("INSERT INTO rate_limits (key, window_start, count) VALUES (?, ?, ?)").bind(`bytes:${s.event.id}`, dayStart(s.h.clock.now), LIMITS.dailyGuestBytes.preview + 10).run();
    expect((await s.send({ type: "photo", name: "G" }, jpeg(1000))).status).toBe(201);   // over the free budget, within the paid one
    await env.DB.prepare("UPDATE rate_limits SET count = ? WHERE key = ? AND window_start = ?").bind(LIMITS.dailyGuestBytes.foto, `bytes:${s.event.id}`, dayStart(s.h.clock.now)).run();
    expect((await s.send({ type: "photo", name: "G" }, jpeg(1000))).status).toBe(429);
    s.h.clock.now += DAY;
    expect((await s.send({ type: "photo", name: "G" }, jpeg(1000))).status).toBe(201);
  });

  it("counts every stored file once, also when many arrive together", async () => {
    const s = await setup();
    await grantPackage(env.DB, s.wedding.id, "foto", s.h.clock.now);
    const ids = [crypto.randomUUID(), crypto.randomUUID()];
    const results = await Promise.all(ids.map((clientId) => s.send({ type: "photo", name: "G", clientId }, jpeg(2000))));
    expect(results.every((r) => r.status === 201)).toBe(true);
    const row = await env.DB.prepare("SELECT count FROM rate_limits WHERE key = ? AND window_start = ?").bind(`bytes:${s.event.id}`, dayStart(s.h.clock.now)).first<{ count: number }>();
    expect(row?.count).toBe(4000);
  });
});
