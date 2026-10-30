import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { harness, jpeg, uniq } from "./helpers";

type H = ReturnType<typeof harness>;
async function event(h: H) {
  const cookie = await h.signIn(`consent-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
  const { event: ev } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  await h.call("PATCH", `/api/events/${ev.id}`, { settings: { autoApprove: "all" } }, cookie);
  return { cookie, ev };
}
const row = async (id: string) => env.DB.prepare("SELECT consent_version, consent_at FROM memories WHERE id = ?").bind(id).first<{ consent_version: string | null; consent_at: number | null }>();

describe("the consent record", () => {
  it("stores the wording version and the server's time with a guest's memory", async () => {
    const h = harness();
    const { ev } = await event(h);
    const before = Date.now();
    const res = await h.upload(`/api/e/${ev.slug}/memories`, { type: "photo", name: "Siti", consentVersion: "2026-10:tick" }, jpeg());
    expect(res.status).toBe(201);
    const stored = await row((await h.json(res)).memory.id);
    expect(stored?.consent_version).toBe("2026-10:tick");
    expect(stored!.consent_at!).toBeGreaterThanOrEqual(before - 1000);
  });
  it("accepts the line version, and a send from an older app with none leaves both empty", async () => {
    const h = harness();
    const { ev } = await event(h);
    const a = await h.json(await h.upload(`/api/e/${ev.slug}/memories`, { type: "photo", name: "A", consentVersion: "2026-10:line" }, jpeg()));
    const b = await h.json(await h.upload(`/api/e/${ev.slug}/memories`, { type: "photo", name: "B" }, jpeg()));
    expect((await row(a.memory.id))?.consent_version).toBe("2026-10:line");
    expect(await row(b.memory.id)).toEqual({ consent_version: null, consent_at: null });
  });
  it("refuses a made-up wording version", async () => {
    const h = harness();
    const { ev } = await event(h);
    const res = await h.upload(`/api/e/${ev.slug}/memories`, { type: "photo", name: "A", consentVersion: "yes please" }, jpeg());
    expect(res.status).toBe(400);
  });
  it("does not record consent on the couple's own uploads", async () => {
    const h = harness();
    const { ev, cookie } = await event(h);
    const res = await h.upload(`/api/events/${ev.id}/memories`, { type: "photo", name: "Kami", consentVersion: "2026-10:tick" }, jpeg(), cookie);
    expect(res.status).toBe(201);
    expect(await row((await h.json(res)).memory.id)).toEqual({ consent_version: null, consent_at: null });
  });
});
