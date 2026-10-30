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

import { bucketOf, moveCursor, swipeAction, undoGroups } from "../../src/lib/review.js";
describe("the review queue helpers", () => {
  it("puts a memory in its list", () => {
    expect(bucketOf({ status: "pending" })).toBe("pending");
    expect(bucketOf({ status: "approved" })).toBe("approved");
    expect(bucketOf({ status: "rejected" })).toBe("hidden");
  });
  it("reads a swipe only when it is far enough and mostly sideways", () => {
    expect(swipeAction(100, 5)).toBe("approve");
    expect(swipeAction(-100, 5)).toBe("reject");
    expect(swipeAction(60, 0)).toBeNull();          // too short
    expect(swipeAction(100, 90)).toBeNull();        // that is scrolling
    expect(swipeAction(-80, 60)).toBeNull();
    expect(swipeAction(-80, 40)).toBe("reject");
  });
  it("moves the keyboard cursor with J and K and keeps it inside the list", () => {
    expect(moveCursor(-1, 3, "j")).toBe(0);
    expect(moveCursor(-1, 3, "k")).toBe(2);
    expect(moveCursor(0, 3, "k")).toBe(0);
    expect(moveCursor(2, 3, "J")).toBe(2);
    expect(moveCursor(1, 3, "ArrowDown")).toBe(2);
    expect(moveCursor(1, 3, "x")).toBe(1);
    expect(moveCursor(0, 0, "j")).toBe(-1);
  });
  it("groups what to put back by where each memory was", () => {
    const prev = new Map([["a", "pending"], ["b", "approved"], ["c", "pending"]]);
    expect(undoGroups(prev, ["a", "b", "c", "zzz"])).toEqual([{ status: "pending", ids: ["a", "c"] }, { status: "approved", ids: ["b"] }]);
  });
});
