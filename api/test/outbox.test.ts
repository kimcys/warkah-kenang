import { describe, expect, it } from "vitest";
import { OUTBOX_TTL_MS, createOutbox, isExpired } from "../../src/lib/outbox.js";

const memoryAdapter = () => { const m = new Map<string, any>(); return { put: async (e: any) => void m.set(e.clientId, e), all: async () => [...m.values()], remove: async (id: string) => void m.delete(id), size: () => m.size }; };
const entry = (clientId: string, createdAt: number, slug = "a") => ({ clientId, slug, createdAt, memory: { type: "photo" }, blob: null });
const T = 1_000_000_000_000;

describe("the outbox", () => {
  it("keeps a memory for 24 hours and no longer", () => {
    expect(isExpired({ createdAt: T }, T + OUTBOX_TTL_MS)).toBe(false);
    expect(isExpired({ createdAt: T }, T + OUTBOX_TTL_MS + 1)).toBe(true);
  });

  it("lists only this event's memories, oldest first", async () => {
    const a = memoryAdapter(); const box = createOutbox(a);
    await box.add(entry("2", T + 2)); await box.add(entry("1", T + 1)); await box.add(entry("x", T, "other"));
    expect((await box.list("a")).map((e: any) => e.clientId)).toEqual(["1", "2"]);
  });

  it("sends what is waiting and takes each out once it is stored", async () => {
    const a = memoryAdapter(); const box = createOutbox(a);
    await box.add(entry("1", T)); await box.add(entry("2", T + 1));
    const sent: string[] = [];
    const r = await box.flush("a", async (e: any) => void sent.push(e.clientId), { now: T + 5 });
    expect(sent).toEqual(["1", "2"]);
    expect(r.sent.length).toBe(2);
    expect(a.size()).toBe(0);
  });

  it("stops at the first failure for lack of signal and keeps everything not yet sent", async () => {
    const a = memoryAdapter(); const box = createOutbox(a);
    await box.add(entry("1", T)); await box.add(entry("2", T + 1)); await box.add(entry("3", T + 2));
    let n = 0;
    const r = await box.flush("a", async () => { if (++n === 2) throw new TypeError("offline"); }, { now: T + 5 });
    expect(r.sent.length).toBe(1);
    expect(r.kept).toBe(2);
    expect(a.size()).toBe(2);
  });

  it("returns final refusals and expired memories for the guest to save, and keeps them stored", async () => {
    const a = memoryAdapter(); const box = createOutbox(a);
    await box.add(entry("old", T)); await box.add(entry("full", T + OUTBOX_TTL_MS)); await box.add(entry("ok", T + OUTBOX_TTL_MS + 1));
    const r = await box.flush("a", async (e: any) => { if (e.clientId === "full") throw { code: "photo_limit" }; }, { now: T + OUTBOX_TTL_MS + 5, isFinal: (err: any) => err?.code === "photo_limit" });
    expect(r.expired.map((e: any) => e.clientId)).toEqual(["old"]);
    expect(r.blocked.map((e: any) => e.clientId)).toEqual(["full"]);
    expect(r.sent.map((e: any) => e.clientId)).toEqual(["ok"]);
    expect(a.size()).toBe(2); // old and full are still there until the guest saves them
  });

  it("is simply unavailable without storage", async () => {
    const box = createOutbox(null);
    expect(box.available).toBe(false);
    expect(await box.add(entry("1", T))).toBe(false);
    expect(await box.list("a")).toEqual([]);
    expect((await box.flush("a", async () => {})).sent).toEqual([]);
  });

  it("never throws when storage fails", async () => {
    const box = createOutbox({ put: async () => { throw new Error("quota"); }, all: async () => { throw new Error("x"); }, remove: async () => { throw new Error("x"); } });
    expect(await box.add(entry("1", T))).toBe(false);
    expect(await box.list("a")).toEqual([]);
    await expect(box.remove("1")).resolves.toBeUndefined();
  });
});
