import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { harness, jpeg, uniq } from "./helpers";

async function event(h: ReturnType<typeof harness>) {
  const cookie = await h.signIn(`own-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
  const { event: ev } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  await h.call("PATCH", `/api/events/${ev.id}`, { settings: { autoApprove: "all" } }, cookie);
  return ev;
}
const files = async (id: string) => (await env.MEDIA.list({ prefix: `memories/${id}/` })).objects.length;

describe("a guest's own memory", () => {
  it("can be edited and deleted only with the id of the send, and the file goes with it", async () => {
    const h = harness();
    const ev = await event(h);
    const clientId = crypto.randomUUID();
    const sent = await h.json(await h.upload(`/api/e/${ev.slug}/memories`, { type: "photo", name: "Siti", clientId }, jpeg()));
    const path = `/api/e/${ev.slug}/memories/${sent.memory.id}`;

    const stranger = await h.call("DELETE", path, { clientId: crypto.randomUUID() });
    expect(stranger.status).toBe(404);
    expect((await h.call("PATCH", path, { clientId: crypto.randomUUID(), name: "Hacked" })).status).toBe(404);

    const edited = await h.call("PATCH", path, { clientId, name: "Siti Aminah", message: "Cantik" });
    expect(edited.status).toBe(200);
    const row = await env.DB.prepare("SELECT name, message FROM memories WHERE id = ?").bind(sent.memory.id).first<{ name: string; message: string }>();
    expect(row).toEqual({ name: "Siti Aminah", message: "Cantik" });

    expect(await files(ev.id)).toBe(1);
    expect((await h.call("DELETE", path, { clientId })).status).toBe(200);
    expect(await env.DB.prepare("SELECT id FROM memories WHERE id = ?").bind(sent.memory.id).first()).toBeNull();
    expect(await files(ev.id)).toBe(0);
  });
});
