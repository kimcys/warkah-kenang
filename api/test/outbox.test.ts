import { describe, expect, it } from "vitest";
import { OUTBOX_TTL_MS, createOutbox, isExpired } from "../../src/lib/outbox.js";
import { uploadError } from "../../src/lib/guest-errors.js";
import EN from "../../src/lib/i18n-en.js";
import { receiptLabel, receiptState } from "../../src/lib/upload-recovery.js";
import { readSetup, recordSetupTest } from "../../src/lib/setup-progress.js";

const adapter = () => { const data = new Map<string, any>(); return { put: async (e: any) => void data.set(e.clientId, e), all: async () => [...data.values()], remove: async (id: string) => void data.delete(id), data }; };
const T = 1_000_000_000_000;
const entry = (clientId: string, createdAt = T, slug = "event-one") => ({ clientId, slug, createdAt, setupTest: true, memory: { clientId, type: "photo", name: "Siti", message: "Caption\nwith lines", captions: "", consent: { version: "2026-10:tick" } }, blob: new Blob(["photo"], { type: "image/jpeg" }) });
const receipt = { id: "received-id", status: "pending", private: false };
const sendOK = async () => receipt;
const opts = { now: T + 5, retryable: (err: any) => !uploadError(err).final };

describe("durable upload recovery", () => {
  it("separates the 24-hour retry deadline from explicit retention/discard", async () => {
    expect(isExpired(entry("one"), T + OUTBOX_TTL_MS)).toBe(false);
    const a = adapter(), box = createOutbox(a); await box.add(entry("one"));
    let calls = 0;
    const outcome = await box.deliver(entry("one"), async () => { calls++; return receipt; }, { now: T + OUTBOX_TTL_MS + 1 });
    expect(outcome.state).toBe("expired"); expect(calls).toBe(0); expect((await box.list("event-one"))).toHaveLength(1);
  });
  it("persists the complete authorized snapshot before sending and preserves it across reload and edits", async () => {
    const a = adapter(), box = createOutbox(a), original = entry("persist-one");
    const r = await box.deliver(original, async (saved: any) => {
      expect(a.data.get(original.clientId)).toEqual(original);
      expect(saved.memory.consent.version).toBe("2026-10:tick"); throw new TypeError("offline");
    }, opts);
    expect(r).toMatchObject({ state: "queued", persisted: true });
    const reloaded = createOutbox(a);
    const edited = { ...original, memory: { ...original.memory, message: "Changed after send" } };
    const done = await reloaded.deliver(edited, async (saved: any) => {
      expect(saved.memory.message).toBe(original.memory.message); expect(saved.memory.clientId).toBe(original.clientId);
      expect(saved.blob.type).toBe("image/jpeg"); expect(saved.setupTest).toBe(true); return receipt;
    }, opts);
    expect(done.state).toBe("received");
    expect((await reloaded.list(original.slug))[0]).toMatchObject({ receipt, blob: null });
  });
  it("shares manual/automatic and foreground transports for the same ID", async () => {
    const a = adapter(), box = createOutbox(a), e = entry("concurrent"); await box.add(e);
    let release: () => void = () => {}; const wait = new Promise<void>((resolve) => release = resolve); let calls = 0;
    const send = async () => { calls++; await wait; return receipt; };
    const manual = box.deliver(e, send, opts);
    const automatic = box.flush(e.slug, send, { now: T + 5 });
    await new Promise((resolve) => setTimeout(resolve, 5)); release();
    expect((await manual).state).toBe("received"); await automatic; expect(calls).toBe(1);
  });
  it("retries a lost response with the original ID and keeps the confirmed receipt without resending", async () => {
    const box = createOutbox(adapter()), e = entry("lost-response"); let stored: string | null = null, count = 0;
    const send = async (snapshot: any) => { if (!stored) { stored = snapshot.clientId; count++; throw new TypeError("response lost"); } expect(snapshot.clientId).toBe(stored); return receipt; };
    expect((await box.deliver(e, send, opts)).state).toBe("queued");
    expect((await box.deliver(e, send, opts)).state).toBe("received");
    await box.flush(e.slug, send, { now: T + 30000 }); expect(count).toBe(1);
  });
  it("isolates events, and allows a new intentional submission to have its own identity", async () => {
    const box = createOutbox(adapter()); await box.add(entry("one")); await box.add(entry("other", T, "other-event"));
    await box.flush("event-one", sendOK, { now: T + 5 });
    expect((await box.list("other-event"))[0].receipt).toBeUndefined();
    expect((await box.deliver(entry("two"), sendOK, opts)).state).toBe("received");
    expect((await box.list("event-one"))).toHaveLength(2);
  });
  it.each(["uploads_closed", "expired", "photo_limit", "memory_limit", "event_full", "invalid_input", "unsupported_media", "too_large", "not_in_package", "permission-denied"])("stops retrying %s and retains the file and text", async (code) => {
    const box = createOutbox(adapter()), e = entry(code); let calls = 0;
    const send = async () => { calls++; throw { code }; };
    const outcome = await box.deliver(e, send, opts);
    expect(outcome).toMatchObject({ state: "blocked", persisted: true });
    await box.flush(e.slug, send, { now: T + 100000, isFinal: (err: any) => uploadError(err).final });
    await box.deliver(e, send, opts); expect(calls).toBe(1);
    expect((await box.list(e.slug))[0].blob).toBe(e.blob);
  });
  it("honours rate-limit cooldown for automatic attempts, without changing the original deadline", async () => {
    const box = createOutbox(adapter()), e = entry("busy"); let calls = 0;
    const send = async () => { calls++; throw { status: 429, retryAfterMs: 120000 }; };
    await box.deliver(e, send, opts);
    await box.flush(e.slug, send, { now: T + 61000 }); expect(calls).toBe(1);
    expect((await box.list(e.slug))[0]).toMatchObject({ retryAt: T + 120005, createdAt: T });
  });
  it("reports blocked/full storage honestly and retains a foreground retry snapshot", async () => {
    const box = createOutbox({ put: async () => { throw new Error("quota"); }, all: async () => { throw new Error("blocked"); }, remove: async () => { throw new Error("blocked"); } });
    const outcome = await box.deliver(entry("full"), async () => { throw new TypeError("offline"); }, opts);
    expect(outcome).toMatchObject({ state: "queued", persisted: false, storageError: true });
    expect((await box.read("event-one")).error).toBe(true); expect(await box.remove("full")).toBe(false);
    expect((await createOutbox(null).deliver(entry("none"), sendOK, opts)).state).toBe("received");
  });
  it("never treats a malformed receipt as successful publication", async () => {
    const box = createOutbox(adapter());
    expect((await box.deliver(entry("bad-receipt"), async () => ({ id: "id" }), opts)).state).toBe("queued");
  });
  it("does not send a stale queue entry after explicit discard", async () => {
    const box = createOutbox(adapter()), e = entry("discard"); await box.add(e);
    expect(await box.discard(e.clientId, e.slug)).toBe(true);
    const r = await box.deliver(e, async () => { throw new Error("must not send"); }, { ...opts, existingOnly: true });
    expect(r.state).toBe("missing"); expect(await box.list(e.slug)).toEqual([]);
  });
  it("never completes setup before a confirmed receipt, and preserves setup intent after reload", async () => {
    const box = createOutbox(adapter()), e = entry("setup-test"); const values = new Map();
    const storage = { getItem: (k: string) => values.get(k) || null, setItem: (k: string, v: string) => values.set(k, v) };
    await box.deliver(e, async () => { throw new TypeError("offline"); }, opts);
    expect(readSetup(storage, e.slug)).toEqual({});
    await box.deliver(e, async (snapshot: any) => { if (snapshot.setupTest) recordSetupTest(storage, snapshot.slug, receipt, snapshot.memory); return receipt; }, opts);
    expect(readSetup(storage, e.slug).testId).toBe(receipt.id);
  });
});

describe("receipt visibility", () => {
  it("keeps private, pending, local and published confirmations distinct", () => {
    expect(receiptState({ ...receipt, private: true, status: "approved" })).toBe("private");
    expect(receiptState(receipt)).toBe("pending");
    expect(receiptState({ ...receipt, local: true, status: "approved" })).toBe("local");
    expect(receiptState({ ...receipt, status: "approved" })).toBe("published");
    expect(receiptState(null)).toBe("unknown");
    expect(receiptState({ ...receipt, status: "approved", eventClosed: true })).toBe("closed");
  });
});

it.each(["voice", "video", "boomerang", "strip", "message"])("retains %s content, privacy and separate video subtitles through recovery", async (type) => {
  const a = adapter(), box = createOutbox(a), snapshot = { ...entry(`media-${type}`), memory: { ...entry("x").memory, type, private: type === "voice", message: "Photo caption or message", captions: type === "video" ? "A timed subtitle" : "" } };
  await box.deliver(snapshot, async () => { throw new TypeError("offline"); }, opts);
  const recovered = (await createOutbox(a).list(snapshot.slug))[0];
  expect(recovered.memory).toEqual(snapshot.memory); expect(recovered.blob).toBe(snapshot.blob);
  expect(recovered.createdAt).toBe(T);
});

it("provides English for every local, private, pending, published, hidden and closed receipt", () => {
  for (const r of [null, receipt, {...receipt, private:true}, {...receipt, local:true}, {...receipt, status:"approved"}, {...receipt, status:"rejected"}, {...receipt, status:"approved", eventClosed:true}]) {
    expect((EN as Record<string,string>)[receiptLabel(r)]).toBeTruthy();
  }
});

describe("reconnecting", () => {
  it("sends at once when the phone is back online, but still gives a busy server its pause", async () => {
    const box = createOutbox(adapter()), offline = entry("offline"), busy = entry("busy-online"); let up = false, calls = 0;
    const send = async (e: any) => { calls++; if (e.clientId === "busy-online") throw { status: 429, retryAfterMs: 120000 }; if (!up) throw new TypeError("Failed to fetch"); return receipt; };
    await box.deliver(offline, send, opts); await box.deliver(busy, send, opts); expect(calls).toBe(2);
    up = true;
    await box.flush(offline.slug, send, { now: T + 1000, isFinal: (err: any) => uploadError(err).final });
    expect(calls).toBe(2);   // the ordinary timer still waits out the pause
    const back = await box.flush(offline.slug, send, { now: T + 1000, reconnected: true, isFinal: (err: any) => uploadError(err).final });
    expect(back.sent.map((e: any) => e.clientId)).toEqual(["offline"]);
    expect(calls).toBe(3);   // the 429 one was not tried again
  });
});
