import { describe, expect, it, vi } from "vitest";
import { createApprovalSetting, createSettingsQueue } from "../../src/lib/approval-setting.js";

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((ok, no) => { resolve = ok; reject = no; });
  return { promise, resolve, reject };
}

describe("confirmed approval settings", () => {
  it("preserves the initial mode and blocks overlapping changes until a write is confirmed", async () => {
    const write = deferred();
    const save = vi.fn(() => write.promise);
    const model = createApprovalSetting({ initial: "text", save });
    expect(model.state).toMatchObject({ saved: "text", phase: "idle" });
    expect(save).not.toHaveBeenCalled();
    const first = model.choose("all");
    expect(model.state).toEqual({ saved: "text", attempted: "all", phase: "saving" });
    expect(await model.choose("off")).toBe(false);
    expect(save).toHaveBeenCalledTimes(1);
    write.resolve();
    expect(await first).toBe(true);
    expect(model.state).toEqual({ saved: "all", attempted: "all", phase: "saved" });
  });

  it("keeps the confirmed mode on failure and retries exactly the failed choice", async () => {
    const save = vi.fn().mockRejectedValueOnce(new TypeError("offline")).mockResolvedValueOnce(undefined);
    const changed = vi.fn();
    const model = createApprovalSetting({ initial: "off", save, onChange: changed });
    expect(await model.choose("text")).toBe(false);
    expect(model.state).toEqual({ saved: "off", attempted: "text", phase: "error" });
    expect(await model.retry()).toBe(true);
    expect(save.mock.calls).toEqual([["text"], ["text"]]);
    expect(model.state.saved).toBe("text");
    expect(changed.mock.calls.map(([state]) => state.phase)).toEqual(["saving", "error", "saving", "saved"]);
  });

  it("allows another choice after a failure, including retaining the saved mode, and refuses invalid modes", async () => {
    const save = vi.fn().mockRejectedValue(new Error("refused"));
    const model = createApprovalSetting({ initial: "all", save });
    await model.choose("off");
    expect(await model.choose("all")).toBe(true);
    expect(model.state).toEqual({ saved: "all", attempted: "all", phase: "idle" });
    expect(await model.choose("everything")).toBe(false);
    expect(save).toHaveBeenCalledTimes(1);
  });
});

describe("settings writes for an event", () => {
  it("serializes writes for one event and still runs a later field after a failed approval change", async () => {
    const queue = createSettingsQueue();
    const first = deferred();
    const order: string[] = [];
    const a = queue("event", async () => { order.push("approval"); await first.promise; });
    const b = queue("event", async () => { order.push("thanks"); });
    const outcome = expect(a).rejects.toThrow("offline");
    await Promise.resolve();
    expect(order).toEqual(["approval"]);
    first.reject(new Error("offline"));
    await outcome;
    await b;
    expect(order).toEqual(["approval", "thanks"]);
  });

  it("lets independent events save without blocking one another", async () => {
    const queue = createSettingsQueue();
    const slow = deferred();
    const first = queue("one", () => slow.promise);
    const next = vi.fn();
    await queue("two", next);
    expect(next).toHaveBeenCalledOnce();
    slow.resolve(); await first;
  });
});
