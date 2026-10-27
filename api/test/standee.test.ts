import { describe, expect, it } from "vitest";
import { MAX, SIZES, TEMPLATES, defaultDesign, draftKey, normalizeDesign, pageRule, sheetDate } from "../../src/lib/standee.js";

describe("QR designer design", () => {
  it("keeps a valid design as it is", () => {
    const d = { ...defaultDesign(), template: "songket", size: "a3", occasion: "Aqiqah", note: "Sila senyum", showSteps: false };
    expect(normalizeDesign(d)).toEqual(d);
  });
  it("repairs anything old, edited or damaged from the defaults", () => {
    expect(normalizeDesign(null)).toEqual(defaultDesign());
    expect(normalizeDesign("junk")).toEqual(defaultDesign());
    const fixed = normalizeDesign({ template: "gold-glitter", size: "a0", occasion: 7, showCode: "yes", tagline: "ok" });
    expect(fixed).toMatchObject({ template: "klasik", size: "a5", occasion: defaultDesign().occasion, showCode: true, tagline: "ok" });
  });
  it("cuts long wording to the allowed length", () => {
    const d = normalizeDesign({ occasion: "x".repeat(500), tagline: "y".repeat(500), note: "z".repeat(500) });
    expect([d.occasion.length, d.tagline.length, d.note.length]).toEqual([MAX.occasion, MAX.tagline, MAX.note]);
  });
  it("offers six looks and four paper sizes, each size the real paper", () => {
    expect(TEMPLATES.map(([id]) => id)).toEqual(["klasik", "marun", "minimal", "botani", "songket", "kertas"]);
    expect(SIZES.map((s: { id: string; w: number; h: number }) => [s.id, s.w, s.h])).toEqual([["a6", 105, 148], ["a5", 148, 210], ["a4", 210, 297], ["a3", 297, 420]]);
  });
  it("prints on the chosen paper with no margin", () => {
    expect(pageRule("a4")).toBe("@page { size: 210mm 297mm; margin: 0; }");
    expect(pageRule("nope")).toBe(pageRule("a5"));
  });
  it("keeps a draft per event, and formats the date for the sheet", () => {
    expect(draftKey("aiman-alyana")).not.toBe(draftKey("other"));
    expect(sheetDate("2026-10-27")).toBe("27 · 10 · 2026");
    expect(sheetDate("")).toBe("");
  });
});

import { printEnquiry } from "../../src/lib/standee.js";

describe("printEnquiry", () => {
  const design = { ...defaultDesign(), template: "songket", size: "a4" };
  it("says what, how big, how many and where", () => {
    const m = printEnquiry({ names: "Aiman & Alyana", design, qty: 25, url: "https://kenang.aimanhakimcy.com/aiman-alyana" });
    expect(m).toContain("Aiman & Alyana");
    expect(m).toContain("Songket");
    expect(m).toContain("A4");
    expect(m).toContain("kuantiti 25");
    expect(m).toContain("https://kenang.aimanhakimcy.com/aiman-alyana");
  });
  it("keeps the quantity sensible", () => {
    expect(printEnquiry({ names: "x", design, qty: 0, url: "u" })).toContain("kuantiti 1");
    expect(printEnquiry({ names: "x", design, qty: "abc", url: "u" })).toContain("kuantiti 1");
    expect(printEnquiry({ names: "x", design, qty: 99999, url: "u" })).toContain("kuantiti 500");
  });
});
