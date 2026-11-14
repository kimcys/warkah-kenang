import { describe, expect, it, vi } from "vitest";
import { createSettingsAutosave } from "../../src/lib/settings-editor.js";
import { framesAfterOverlayRemoval, DEFAULT_FRAMES } from "../../src/lib/frame-list.js";
const deferred = () => { let resolve!: () => void, reject!: (e: Error) => void; const promise = new Promise<void>((yes, no) => { resolve = yes; reject = no; }); return { promise, resolve, reject }; };
const initial = { frames: ["polaroid", "strip-film"], thanks: "Original", wall: { layout: "meja", seconds: 7 } };

describe("event-scoped settings autosave", () => {
  it("keeps a single-photo frame after removing a demo PNG, with the backend-compatible fallback", () => {
    expect(framesAfterOverlayRemoval(["custom", "strip-film"])).toEqual(DEFAULT_FRAMES);
    expect(framesAfterOverlayRemoval(["none", "custom", "strip-film"])).toEqual(["none", "strip-film"]);
  });
  it("does not write on mount and keeps events and snapshots isolated", async () => {
    const write = vi.fn(); const one = createSettingsAutosave({ initial, write }), two = createSettingsAutosave({ initial, write });
    one.state.frames.draft.push("none"); expect(one.state.frames.draft).toEqual(initial.frames);
    expect(await one.flush()).toBe(true); expect(write).not.toHaveBeenCalled();
    one.field("thanks").edit("Changed"); await one.flush();
    expect(two.state.thanks.saved).toBe("Original"); expect(one.state.thanks.saved).toBe("Changed");
  });
  it("serializes rapid changes and never lets an old receipt replace the latest draft", async () => {
    const first = deferred(), write = vi.fn().mockImplementationOnce(() => first.promise).mockResolvedValue(undefined);
    const model = createSettingsAutosave({ initial, write });
    model.field("wall").edit({ layout: "satu", seconds: 7 }); await Promise.resolve();
    model.field("wall").edit({ layout: "galeri", seconds: 10 }); model.field("wall").edit({ layout: "galeri", seconds: 15 });
    model.field("thanks").edit("Native 林 தமிழ்");
    expect(write).toHaveBeenCalledTimes(1); expect(model.state.wall.saved).toEqual(initial.wall);
    first.resolve(); await model.flush();
    expect(write.mock.calls).toEqual([["wall", { layout: "satu", seconds: 7 }], ["wall", { layout: "galeri", seconds: 15 }], ["thanks", "Native 林 தமிழ்"]]);
    expect(model.state.wall).toMatchObject({ saved: { seconds: 15 }, draft: { seconds: 15 }, dirty: false, phase: "saved" });
  });
  it("retains a failed field while another succeeds, and retries only the failed choice", async () => {
    const write = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(undefined);
    const model = createSettingsAutosave({ initial, write });
    model.field("frames").edit(["none", "polaroid"]); model.field("thanks").edit("New message");
    expect(await model.flush()).toBe(false);
    expect(model.state.frames).toMatchObject({ saved: initial.frames, draft: ["none", "polaroid"], phase: "error" });
    expect(model.state.thanks).toMatchObject({ saved: "New message", phase: "saved" });
    await model.field("frames").retry(); expect(await model.flush()).toBe(true);
    expect(write.mock.calls.map(([key]) => key)).toEqual(["frames", "thanks", "frames"]);
  });
  it("writes a compensating value when changed back during an in-flight save", async () => {
    const pending = deferred(), write = vi.fn().mockImplementationOnce(() => pending.promise).mockResolvedValue(undefined);
    const model = createSettingsAutosave({ initial, write });
    model.field("thanks").edit("Temporary"); await Promise.resolve(); model.field("thanks").edit("Original");
    pending.resolve(); await model.flush();
    expect(write.mock.calls).toEqual([["thanks", "Temporary"], ["thanks", "Original"]]);
    expect(model.state.thanks.saved).toBe("Original");
  });
  it("never sends an invalid queued draft and keeps the last saved value visible", async () => {
    const pending = deferred(), write = vi.fn().mockImplementationOnce(() => pending.promise).mockResolvedValue(undefined);
    const model = createSettingsAutosave({ initial, write });
    model.field("thanks").edit("Queued first"); await Promise.resolve();
    model.field("wall").edit({ ...initial.wall, musicUrl: "https://invalid.example" }, { valid: false });
    pending.resolve(); expect(await model.flush()).toBe(false); expect(write).toHaveBeenCalledTimes(1);
    expect(model.state.wall).toMatchObject({ saved: initial.wall, phase: "invalid" });
  });
  it("flushes debounced edits and shares the queue with explicit actions", async () => {
    const order: string[] = [], model = createSettingsAutosave({ initial, write: async (key: string) => { order.push(key); } });
    model.field("thanks").edit("Draft", { delay: 500 });
    model.field("thanks").edit("Latest draft", { delay: 500 });
    const upload = model.enqueue(async () => { order.push("overlay"); });
    await model.flush(); await upload;
    expect(order).toEqual(["overlay", "thanks"]); expect(model.state.thanks.saved).toBe("Latest draft");
  });
  it("suppresses detached UI callbacks while finishing an authorized save", async () => {
    const pending = deferred(), onChange = vi.fn(), onSaved = vi.fn();
    const model = createSettingsAutosave({ initial, write: () => pending.promise, onChange, onSaved });
    model.field("thanks").edit("Keep"); await Promise.resolve(); model.dispose(); const before = onChange.mock.calls.length;
    pending.resolve(); await model.flush(); expect(onChange).toHaveBeenCalledTimes(before); expect(onSaved).not.toHaveBeenCalled();
    expect(model.field("thanks").edit("Later")).toBe(false);
  });
  it("records canonical receipts without replacing text typed during a previous save", async () => {
    const pending = deferred(); let calls = 0;
    const model = createSettingsAutosave({ initial, write: async (_key: string, value: string) => { if (!calls++) await pending.promise; return { value: value.trim() }; } });
    model.field("thanks").edit(" First "); await Promise.resolve(); model.field("thanks").edit(" Latest 林 ");
    pending.resolve(); await model.flush();
    expect(model.state.thanks).toMatchObject({ saved: "Latest 林", draft: "Latest 林", phase: "saved", dirty: false });
  });
});
