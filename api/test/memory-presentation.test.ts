import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { harness, jpeg, webm, uniq } from "./helpers";
import { presentationOf } from "../../shared/presentation";
import { memoryPresentation, snapshotPresentation, clipFrames, canonicalFrame, canonicalType } from "../../src/lib/memory-presentation.js";
import { createOutbox } from "../../src/lib/outbox.js";
import { createApiStore } from "../../src/lib/api-store.js";
import { cleanup } from "../src/lib/cleanup";
import { grantPackage } from "../src/lib/entitlements";
import { DESIGNED_STRIP_IDS } from "../../src/lib/strip-catalog.js";

const appearance = snapshotPresentation({ couple: { first: "林", second: "தமிழ்" }, name: "Tea ceremony", date: "2027-01-15", theme: { ink: "#123456" } }, { type: "video" });
async function setup() {
  const h = harness(), cookie = await h.signIn(`presentation-${uniq()}@example.test`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Test" }, cookie));
  return { h, cookie, event, wedding };
}
async function seedOverlay(h: ReturnType<typeof harness>, event: any, version = "1800000000000") {
  const key = `frames/${event.id}/${version}.png`;
  await env.MEDIA.put(key, new Uint8Array([137,80,78,71]), { httpMetadata: { contentType: "image/png" } });
  await env.DB.prepare("UPDATE events SET frame_key=? WHERE id=?").bind(key, event.id).run();
  return key;
}
describe("backward-compatible memory appearance", () => {
  it("round-trips all designed strips as baked stills without changing retry identity or old queued artwork", async () => {
    const { h, event, wedding } = await setup();
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    const store = createApiStore({ base: "https://kenang.test", fetch: ((url: string, init: RequestInit) => h.app.request(url, init, env)) as typeof fetch });
    for (const frame of DESIGNED_STRIP_IDS) {
      const clientId = crypto.randomUUID();
      const presentation = snapshotPresentation({ couple: { first: "林", second: "தமிழ்" } }, { type: "strip", frame });
      const memory = { clientId, type: "strip", name: "Guest", frame, message: "Caption 林 தமிழ்", presentation };
      const receipt = await store.addMemory(event.slug, memory, jpeg(), { receipt: true });
      const duplicate = await store.addMemory(event.slug, { ...memory, frame: "strip-film" }, jpeg(), { receipt: true });
      expect(duplicate.id).toBe(receipt.id);
      const row = await env.DB.prepare("SELECT frame, client_id, message, presentation_json FROM memories WHERE id=?").bind(receipt.id).first<any>();
      expect(row.frame).toBe(frame); expect(row.client_id).toBe(clientId); expect(row.message).toBe(memory.message);
      expect(memoryPresentation({ type: "strip", frame, presentation: JSON.parse(row.presentation_json) }).frame).toBe("none");
    }
    for (const frame of ["strip-film", DESIGNED_STRIP_IDS[0]]) {
      const records = new Map<string, any>();
      const adapter = { put: async (e: any) => { records.set(e.clientId, structuredClone(e)); }, all: async () => [...records.values()], remove: async (id: string) => { records.delete(id); } };
      const entry = { clientId: crypto.randomUUID(), slug: event.slug, memory: { type: "strip", frame, message: "Original caption" }, blob: jpeg() };
      await createOutbox(adapter).deliver(entry, async () => { throw new TypeError("offline"); });
      await createOutbox(adapter).deliver({ ...entry, memory: { ...entry.memory, frame: DESIGNED_STRIP_IDS[3] } }, async (saved: any) => {
        expect(saved.memory.frame).toBe(frame); expect(saved.memory.message).toBe("Original caption"); expect(saved.clientId).toBe(entry.clientId);
        expect(await saved.blob.arrayBuffer()).toEqual(await entry.blob.arrayBuffer());return { id: "received", status: "pending" };
      });
    }
  });
  it("does not double-frame legacy stills or invent a frame for old clips", () => {
    expect(memoryPresentation({ type: "photo", frame: "polaroid" }).baked).toBe(true);
    expect(memoryPresentation({ type: "strip", frame: "strip-film" }).frame).toBe("none");
    expect(memoryPresentation({ type: "video", frame: "" }, { frameIds: ["polaroid"] }).frame).toBe("none");
    expect(memoryPresentation({ type: "photo", sample: true }).baked).toBe(false);
    expect(canonicalType("boom")).toBe("boomerang"); expect(canonicalFrame("botanical")).toBe("botani"); expect(canonicalFrame("maroon")).toBe("marun");
  });
  it("keeps enabled ordering/guest selection and immutable identity/colour", () => {
    expect(clipFrames({ frameIds: ["none", "strip-film", "polaroid", "botani"] })).toEqual(["none"]);
    const memory = { type: "video", frame: "botani", presentation: appearance };
    expect(memoryPresentation(memory, { theme: { ink: "#FF0000" }, couple: { first: "Changed" } }).snapshot).toEqual(appearance);
    expect(memoryPresentation(memory).frame).toBe("none");
    expect(presentationOf({ ...appearance, style: { ...appearance.style, ink: "url(evil)" } })).toBeNull();
  });
  it("round-trips through the API adapter without changing captions or submission identity", async () => {
    const { h, event } = await setup();
    const store = createApiStore({ base: "https://kenang.test", fetch: ((url: string, init: RequestInit) => h.app.request(url, init, env)) as typeof fetch });
    const id = crypto.randomUUID(), original = { type: "video", name: "Siti", frame: "polaroid", message: "Full\ncaption 林 தமிழ்", captions: "Approximate subtitle text", clientId: id, presentation: appearance };
    const receipt = await store.addMemory(event.slug, original, webm("video/webm"), { receipt: true });
    const duplicate = await store.addMemory(event.slug, { ...original, frame: "none", presentation: { ...appearance, identity: { ...appearance.identity, names: "Changed" } } }, webm("video/webm"), { receipt: true });
    expect(duplicate.id).toBe(receipt.id);
    const row = await env.DB.prepare("SELECT * FROM memories WHERE id=?").bind(receipt.id).first<any>();
    expect(row.client_id).toBe(id); expect(row.frame).toBe("polaroid"); expect(row.captions).toBe(original.captions); expect(JSON.parse(row.presentation_json)).toEqual(appearance);
  });
  it("does not confuse a wish's maroon paper with the marun photo-frame alias", async () => {
    const { h, event } = await setup();
    const store = createApiStore({ base: "https://kenang.test", fetch: ((url: string, init: RequestInit) => h.app.request(url, init, env)) as typeof fetch });
    const id = await store.addMemory(event.slug, { type: "message", name: "Siti", message: "A wish", frame: "maroon", presentation: appearance }, null);
    expect((await env.DB.prepare("SELECT frame FROM memories WHERE id=?").bind(id).first<any>()).frame).toBe("maroon");
  });
  it("keeps the same immutable presentation through reload and retry", async () => {
    const records = new Map<string, any>(), adapter = { put: async (e: any) => { records.set(e.clientId, structuredClone(e)); }, all: async () => [...records.values()], remove: async (id: string) => { records.delete(id); } };
    const entry = { clientId: crypto.randomUUID(), slug: "event-one", memory: { type: "video", frame: "polaroid", presentation: appearance }, blob: webm("video/webm") };
    await createOutbox(adapter).deliver(entry, async () => { throw new TypeError("lost response"); });
    await createOutbox(adapter).deliver({ ...entry, memory: { ...entry.memory, frame: "none" } }, async (saved: any) => {
      expect(saved.memory.frame).toBe("polaroid"); expect(saved.memory.presentation).toEqual(appearance); expect(saved.clientId).toBe(entry.clientId); return { id: "receipt", status: "pending" };
    });
  });
  it("retains an archived PNG after removal and enforces its memory's visibility, event and ownership", async () => {
    const { h, cookie, event } = await setup(), version = "1800000000000";
    const key = await seedOverlay(h, event, version), presentation = { ...appearance, overlayVersion: version };
    const res = await h.upload(`/api/e/${event.slug}/memories`, { type: "video", frame: "custom", private: "1", presentation: JSON.stringify(presentation) }, webm("video/webm"));
    expect(res.status).toBe(201); const { memory } = await h.json(res);
    await h.call("DELETE", `/api/events/${event.id}/frame-overlay`, undefined, cookie);
    expect(await env.MEDIA.head(key)).not.toBeNull();
    expect((await h.call("GET", memory.frameOverlayUrl)).status).toBe(404);
    const own = await h.call("GET", memory.frameOverlayUrl, undefined, cookie); expect(own.status).toBe(200); expect(own.headers.get("cache-control")).toBe("private, no-store");
    const other = await h.signIn(`other-${uniq()}@example.test`); expect((await h.call("GET", memory.frameOverlayUrl, undefined, other)).status).toBe(404);
    expect((await h.json(await h.call("GET", `/api/e/${event.slug}/memories`))).memories).toEqual([]);
    const second = await setup(); expect((await second.h.upload(`/api/e/${second.event.slug}/memories`, { type: "video", frame: "custom", presentation: JSON.stringify(presentation) }, webm("video/webm"))).status).toBe(400);
  });
  it("exposes a historical overlay only after public approval, and stops after hiding/deletion", async () => {
    const { h, cookie, event } = await setup(); await seedOverlay(h,event);
    const { memory } = await h.json(await h.upload(`/api/e/${event.slug}/memories`, { type: "video", frame: "custom", presentation: JSON.stringify({ ...appearance, overlayVersion: "1800000000000" }) },webm("video/webm")));
    expect((await h.call("GET",memory.frameOverlayUrl)).status).toBe(404);
    await h.call("POST",`/api/events/${event.id}/memories/status`,{ids:[memory.id],status:"approved"},cookie);
    expect((await h.call("GET",memory.frameOverlayUrl)).status).toBe(200);
    await h.call("POST",`/api/events/${event.id}/memories/status`,{ids:[memory.id],status:"rejected"},cookie);
    expect((await h.call("GET",memory.frameOverlayUrl)).status).toBe(404);
    await h.call("DELETE",`/api/events/${event.id}/memories/${memory.id}`,undefined,cookie);
    expect((await h.call("GET",memory.frameOverlayUrl,undefined,cookie)).status).toBe(404);
  });
  it("rejects malformed metadata and missing custom versions before consuming capacity", async () => {
    const {h,event}=await setup();
    for (const p of [{...appearance,v:2},{...appearance,baked:true},{...appearance,overlayVersion:"../../other"}]) expect((await h.upload(`/api/e/${event.slug}/memories`,{type:"video",frame:"custom",presentation:JSON.stringify(p)},webm("video/webm"))).status).toBe(400);
    expect((await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id=?").bind(event.id).first<any>()).n).toBe(0);
  });
  it("keeps archived overlays without a current pointer while the couple can still download, and cleans them on the removal day", async()=>{
    const {h,cookie,event}=await setup(); const key=await seedOverlay(h,event);
    await h.call("DELETE",`/api/events/${event.id}/frame-overlay`,undefined,cookie);
    await cleanup(env,Date.parse("2027-01-19T00:00:00+08:00")); expect(await env.MEDIA.head(key)).not.toBeNull(); // the free wall has locked, the memories that use it remain
    await cleanup(env,Date.parse("2027-03-17T00:00:00+08:00")); expect(await env.MEDIA.head(key)).toBeNull();
  });
  it("treats a removed paid overlay the same: kept past the old 30-day grace, cleaned on day 60", async () => {
    const { h, cookie, event, wedding } = await setup(); await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    const key = await seedOverlay(h, event);
    await h.call("DELETE", `/api/events/${event.id}/frame-overlay`, undefined, cookie);
    await cleanup(env, Date.parse("2027-03-05T00:00:00+08:00")); expect(await env.MEDIA.head(key)).not.toBeNull();
    await cleanup(env, Date.parse("2027-03-17T00:00:00+08:00")); expect(await env.MEDIA.head(key)).toBeNull();
  });
});
