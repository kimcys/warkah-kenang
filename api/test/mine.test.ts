import { describe, expect, it } from "vitest";
import { MINE_DAYS, mergeMine, readMine, rememberMine } from "../../src/lib/mine.js";

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }; };
const DAY = 86400000;

describe("a guest's own memories on this phone", () => {
  it("remembers what was sent, newest first, per event", () => {
    const s = store();
    rememberMine(s, "a", { id: "1", type: "photo" }, 1000);
    rememberMine(s, "a", { id: "2", type: "message" }, 2000);
    rememberMine(s, "b", { id: "x", type: "photo" }, 1500);
    expect(readMine(s, "a", 3000).map((e: any) => e.id)).toEqual(["2", "1"]);
    expect(readMine(s, "b", 3000).map((e: any) => e.id)).toEqual(["x"]);
  });
  it("forgets after three days, and keeps one entry per memory", () => {
    const s = store();
    rememberMine(s, "a", { id: "1", type: "photo" }, 0);
    rememberMine(s, "a", { id: "1", type: "photo", name: "again" }, 10);
    expect(readMine(s, "a", 20).length).toBe(1);
    expect(readMine(s, "a", MINE_DAYS * DAY + 11)).toEqual([]);
  });
  it("keeps at most twenty", () => {
    const s = store();
    for (let i = 0; i < 25; i++) rememberMine(s, "a", { id: String(i), type: "photo" }, 1000 + i);
    expect(readMine(s, "a", 2000).length).toBe(20);
  });
  it("marks the live ones that are theirs and lists the rest as waiting", () => {
    const live = [{ id: "1" }, { id: "2" }];
    const r = mergeMine(live, [{ id: "2" }, { id: "3" }] as any);
    expect(r.items.map((m: any) => !!m.mine)).toEqual([false, true]);
    expect(r.waiting.map((e: any) => e.id)).toEqual(["3"]);
  });
  it("never throws on bad or blocked storage", () => {
    expect(readMine({ getItem: () => "not json", setItem() {} }, "a")).toEqual([]);
    expect(() => rememberMine({ getItem() { throw new Error("x"); }, setItem() { throw new Error("x"); } }, "a", { id: "1" } as any)).not.toThrow();
    expect(readMine(undefined, "a")).toEqual([]);
  });
});
