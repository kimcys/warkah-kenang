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

  it("goes back for the couple's look when an approved one is edited, unless their setting approves that type by itself", async () => {
    const h = harness();
    const cookie = await h.signIn(`own-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
    const { event: ev } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    await h.call("PATCH", `/api/events/${ev.id}`, { settings: { autoApprove: "text" } }, cookie);   // wishes go straight up, pictures wait
    const wall = async () => (await h.json(await h.call("GET", `/api/e/${ev.slug}/memories`))).memories.map((m: { id: string }) => m.id);

    const photoId = crypto.randomUUID(), wishId = crypto.randomUUID();
    const photo = (await h.json(await h.upload(`/api/e/${ev.slug}/memories`, { type: "photo", name: "Siti", clientId: photoId }, jpeg()))).memory;
    const wish = (await h.json(await h.upload(`/api/e/${ev.slug}/memories`, { type: "message", name: "Ali", message: "Tahniah", clientId: wishId }))).memory;
    expect(photo.status).toBe("pending");
    expect(wish.status).toBe("approved");
    await h.call("POST", `/api/events/${ev.id}/memories/status`, { ids: [photo.id], status: "approved" }, cookie);
    expect(await wall()).toEqual(expect.arrayContaining([photo.id, wish.id]));

    const edited = await h.json(await h.call("PATCH", `/api/e/${ev.slug}/memories/${photo.id}`, { clientId: photoId, message: "Kapsyen baharu" }));
    expect(edited.status).toBe("pending");
    expect(await wall()).not.toContain(photo.id);
    const row = await env.DB.prepare("SELECT status FROM memories WHERE id = ?").bind(photo.id).first<{ status: string }>();
    expect(row?.status).toBe("pending");

    // a wish under "text" auto-approval stays up after an edit
    const wishEdit = await h.json(await h.call("PATCH", `/api/e/${ev.slug}/memories/${wish.id}`, { clientId: wishId, message: "Tahniah, semoga bahagia" }));
    expect(wishEdit.status).toBe("approved");
    expect(await wall()).toContain(wish.id);

    // re-approved, then saved with the same words: nothing changed, so it stays up
    await h.call("POST", `/api/events/${ev.id}/memories/status`, { ids: [photo.id], status: "approved" }, cookie);
    expect((await h.json(await h.call("PATCH", `/api/e/${ev.slug}/memories/${photo.id}`, { clientId: photoId, message: "Kapsyen baharu" }))).status).toBe("approved");
  });

  it("stays on the wall after an edit when the couple approves everything by itself", async () => {
    const h = harness();
    const ev = await event(h);
    const clientId = crypto.randomUUID();
    const sent = await h.json(await h.upload(`/api/e/${ev.slug}/memories`, { type: "photo", name: "Siti", clientId }, jpeg()));
    expect(sent.memory.status).toBe("approved");
    expect((await h.json(await h.call("PATCH", `/api/e/${ev.slug}/memories/${sent.memory.id}`, { clientId, name: "Siti A" }))).status).toBe("approved");
  });
});
