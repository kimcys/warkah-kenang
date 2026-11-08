import { describe, expect, it, vi } from "vitest";
import { createSettingEditor } from "../../src/lib/settings-editor.js";

const initial = { layout: "galeri", seconds: 15, showQr: false };
describe("explicit settings drafts", () => {
  it("preserves saved settings on opening, editing and resetting without a write", () => {
    const save = vi.fn();
    const editor = createSettingEditor({ initial, save });
    expect(editor.state).toMatchObject({ saved: initial, draft: initial, phase: "idle", dirty: false });
    editor.edit({ ...initial, seconds: 10 });
    expect(editor.state).toMatchObject({ saved: initial, draft: { seconds: 10 }, phase: "dirty", dirty: true });
    editor.reset();
    expect(editor.state.draft).toEqual(initial);
    expect(save).not.toHaveBeenCalled();
  });
  it("retains a failed draft and retries the same value while the saved value remains authoritative", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(undefined);
    const editor = createSettingEditor({ initial: ["polaroid", "none"], save });
    editor.edit(["none", "polaroid"]);
    expect(await editor.save()).toBe(false);
    expect(editor.state).toMatchObject({ saved: ["polaroid", "none"], draft: ["none", "polaroid"], phase: "error", dirty: true });
    expect(await editor.save()).toBe(true);
    expect(save.mock.calls).toEqual([[["none", "polaroid"]], [["none", "polaroid"]]]);
    expect(editor.state).toMatchObject({ saved: ["none", "polaroid"], phase: "saved", dirty: false });
  });
  it("prevents overlapping saves, edits and resets while saving", async () => {
    let resolve!: () => void;
    const save = vi.fn(() => new Promise<void>(ok => { resolve = ok; }));
    const editor = createSettingEditor({ initial: "Original", save });
    editor.edit("Changed");
    const pending = editor.save();
    expect(editor.state.phase).toBe("saving");
    expect(await editor.save()).toBe(false);
    expect(editor.edit("Other")).toBe(false);
    expect(editor.reset()).toBe(false);
    expect(editor.replace("Other")).toBe(false);
    resolve(); await pending;
    expect(save).toHaveBeenCalledTimes(1);
    expect(editor.state.saved).toBe("Changed");
  });
  it("isolates drafts and returned snapshots, and restores confirmed values after undo", async () => {
    const one = createSettingEditor({ initial, save: vi.fn() });
    const two = createSettingEditor({ initial, save: vi.fn() });
    const snapshot = one.state; snapshot.draft.seconds = 5;
    expect(one.state.draft.seconds).toBe(15);
    one.edit({ ...initial, seconds: 7 }); await one.save();
    expect(two.state.saved).toEqual(initial);
    one.replace(initial);
    expect(one.state).toMatchObject({ saved: initial, draft: initial, dirty: false });
    expect(await one.save()).toBe(false);
  });
  it("locks saves during undo and preserves confirmed state if undo fails", async () => {
    let reject!: (error: Error) => void;
    const save = vi.fn().mockResolvedValueOnce(undefined).mockImplementationOnce(() => new Promise((_, no) => { reject = no; }));
    const editor = createSettingEditor({ initial: "Original", save });
    editor.edit("Changed"); await editor.save();
    const restore = editor.restore("Original");
    expect(editor.state.phase).toBe("saving");
    expect(await editor.save()).toBe(false);
    expect(await editor.restore("Other")).toBe(false);
    expect(editor.edit("Other")).toBe(false);
    reject(new Error("offline"));
    await expect(restore).rejects.toThrow("offline");
    expect(editor.state).toMatchObject({ saved: "Changed", draft: "Changed", phase: "saved" });
  });

});
