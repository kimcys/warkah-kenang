import { describe, expect, it } from "vitest";
import { ownerDestination, editorTab } from "../../src/lib/owner-navigation.js";
import { CREATION_STEPS, chooseCeremonyName, creationAllowance } from "../../src/lib/creation-flow.js";
import { editorSaves } from "../../src/lib/editor-saves.js";
import { validateNewWedding } from "../../src/lib/account-form.js";
import { errorMessage } from "../../src/lib/account-form.js";
import { editError } from "../../src/lib/edit-form.js";
import { setLang } from "../../src/lib/i18n.js";

describe("owner context and creation", () => {
  const weddings = [{ id: "w1", events: [{ slug: "tea" }, { slug: "banquet" }] }, { id: "w2", events: [{ slug: "other" }] }];
  it("switches events without losing dashboard, editor or tool context", () => {
    expect(ownerDestination(weddings, "banquet", "semakan")).toBe("/banquet/admin?tab=semakan");
    expect(ownerDestination(weddings, "other", "editor", { editTab: "look", tab: "tetapan" })).toBe("/app/edit/w2?event=other&returnTab=tetapan&editTab=look");
    expect(ownerDestination(weddings, "banquet", "standee")).toBe("/banquet/standee?returnTab=ringkasan&returnTo=dashboard");
    expect(ownerDestination(weddings, "tea", "links")).toBe("/app/links/tea");
  });
  it("never switches to an unowned event or follows arbitrary return/tab URLs", () => {
    expect(ownerDestination(weddings, "missing", "semakan")).toBeNull();
    expect(ownerDestination(weddings, "tea", "https://example.test")).toBe("/app?event=tea");
    expect(editorTab("https://example.test")).toBe("details");
  });
  it("covers every creation field in five steps (the kind first) and preserves native content", () => {
    expect(CREATION_STEPS).toHaveLength(5);
    expect(CREATION_STEPS[0]).toMatchObject({ id: "kind", keys: ["kind"] });
    const values = { partner1: "林美玲", partner2: "மீனாட்சி", partner1Full: "林美玲", partner2Full: "", weddingDate: "2027-02-01", eventName: "Old name", venue: "家", slug: "my-event", theme: { ink: "#123456" }, autoApprove: "off" };
    const next = chooseCeremonyName(values, "Tea Ceremony 敬茶");
    expect(next).toEqual({ ...values, eventName: "Tea Ceremony 敬茶" });
    expect(values.eventName).toBe("Old name");
    expect(validateNewWedding(next, "2026-11-09").payload.wedding.partner1).toBe("林美玲");
    expect(CREATION_STEPS.flatMap((s: { keys: string[] }) => s.keys)).toEqual(expect.arrayContaining(["kind", "partner1", "partner2", "partner1Full", "partner2Full", "weddingDate", "eventName", "venue", "slug"]));
    expect(creationAllowance("2027-02-01")).toMatchObject({ plan: { eventSlots: 1, memoryCap: 3, accessDays: 3 }, closes: "04.02.2027" });
  });
  it("translates validation feedback at use time after the owner changes language", () => {
    try { setLang("en"); expect(errorMessage({ code: "slug_taken" })).toMatch(/address is already taken/i); expect(editError({ code: "not_found" })).not.toMatch(/Majlis/); }
    finally { setLang("ms"); }
  });
});

describe("editor saves", () => {
  it("serializes work and only reports saved after the last acknowledgement", async () => {
    let release!: () => void; const gate = new Promise<void>((resolve) => { release = resolve; });
    const order: string[] = []; const saves = editorSaves();
    saves.enqueue({ key: "names", run: async () => { order.push("first"); await gate; order.push("received"); } });
    saves.enqueue({ key: "event", run: async () => { order.push("second"); } });
    await Promise.resolve(); expect(order).toEqual(["first"]); expect(saves.state()).toMatchObject({ state: "saving", pending: 2 });
    release(); await saves.idle(); expect(order).toEqual(["first", "received", "second"]); expect(saves.state().state).toBe("saved");
  });
  it("keeps a failed edit visible after an unrelated success and retries the same work once", async () => {
    let attempts = 0; const saves = editorSaves();
    saves.enqueue({ key: "names", run: async () => { if (++attempts === 1) throw new Error("offline"); } });
    saves.enqueue({ key: "theme", run: async () => {} });
    await saves.idle(); expect(saves.state().state).toBe("error"); expect(saves.state().failures[0].key).toBe("names");
    const first = saves.retry(); saves.retry(); await first;
    expect(attempts).toBe(2); expect(saves.state().state).toBe("saved");
  });
  it("does not reoffer a stale failed value after a newer edit was queued", async () => {
    const saves = editorSaves(); let failed = false;
    saves.enqueue({ key: "event", run: async () => { throw new Error("old failure"); }, onFailure: () => { failed = true; } });
    saves.enqueue({ key: "event", run: async () => {} });
    await saves.idle(); expect(failed).toBe(false); expect(saves.state().failures).toHaveLength(0);
  });
  it("finishes requested writes without updating a disposed screen", async () => {
    let callbacks = 0, writes = 0; const saves = editorSaves(() => callbacks++);
    saves.enqueue({ key: "event", run: async () => { writes++; }, onSuccess: () => callbacks++ });
    const before = callbacks; saves.dispose(); await saves.idle(); expect(writes).toBe(1); expect(callbacks).toBe(before);
  });
});
