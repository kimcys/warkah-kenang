import { describe, expect, it } from "vitest";
import { commentsReadable, keepSelection, moderationActions, toggleAll } from "../../src/lib/review.js";

describe("the review queue selection", () => {
  it("keeps only the ticked rows that are still waiting, and never refills an empty selection", () => {
    expect([...keepSelection(new Set(["a", "b", "z"]), ["a", "b", "c"])]).toEqual(["a", "b"]);
    expect(keepSelection(new Set(), ["a", "b", "c"]).size).toBe(0);
    expect(keepSelection(new Set(["a"]), []).size).toBe(0);
  });
  it("'select all' ticks everything, then clears it", () => {
    const all = ["a", "b", "c"];
    const ticked = toggleAll(new Set(), all);
    expect([...ticked].sort()).toEqual(all);
    expect(toggleAll(ticked, all).size).toBe(0);
    expect([...toggleAll(new Set(["a"]), all)].sort()).toEqual(all); // partly ticked: tick the rest
    expect(toggleAll(new Set(), []).size).toBe(0);
  });
});

describe("the memory detail sheet", () => {
  it("offers what makes sense for where the memory stands", () => {
    expect(moderationActions("pending")).toEqual(["approve", "reject", "delete"]);
    expect(moderationActions("approved")).toEqual(["hide", "delete"]);
    expect(moderationActions("rejected")).toEqual(["approve", "delete"]);
  });
  it("reads comments only once a memory is live", () => {
    expect(commentsReadable("approved")).toBe(true);
    expect(commentsReadable("pending")).toBe(false);
    expect(commentsReadable("rejected")).toBe(false);
  });
});
