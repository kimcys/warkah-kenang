import { describe, expect, it } from "vitest";
import { MAX, SIZES, TEMPLATES, STRIP_QR_TEMPLATES, defaultDesign, draftKey, normalizeDesign, pageRule, sheetDate } from "../../src/lib/standee.js";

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
  it("retains the six original looks and adds all eight strip companions with four real paper sizes", () => {
    expect(TEMPLATES.slice(0,6).map(([id]) => id)).toEqual(["klasik", "marun", "minimal", "botani", "songket", "kertas"]);
    expect(STRIP_QR_TEMPLATES.map(([id])=>id)).toEqual(['qr-pos-udara-v1','qr-warta-pengantin-v1','qr-pas-pelepasan-v1','qr-tiket-wayang-v1','qr-filem-negatif-v1','qr-tayangan-perdana-v1','qr-lagu-kita-v1','qr-polaroid-v1']);
    expect(new Set(TEMPLATES.map(([id])=>id)).size).toBe(14);
    expect(SIZES.map((s: { id: string; w: number; h: number }) => [s.id, s.w, s.h])).toEqual([["a6", 105, 148], ["a5", 148, 210], ["a4", 210, 297], ["a3", 297, 420]]);
  });
  it.each(STRIP_QR_TEMPLATES)("round-trips the %s draft and print enquiry without replacing its wording", (id,label) => {
    const d={...defaultDesign(),template:id,note:'Tetamu 林 தமிழ்',showSteps:false};
    expect(normalizeDesign(d)).toEqual(d);
    expect(printEnquiry({names:'A & B',design:d,qty:1,url:'https://example.test/event'})).toContain(label);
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
    const m = printEnquiry({ names: "Aiman & Alyana", design, qty: 25, url: "https://kenang.warkah.com.my/aiman-alyana" });
    expect(m).toContain("Aiman & Alyana");
    expect(m).toContain("Songket");
    expect(m).toContain("A4");
    expect(m).toContain("kuantiti 25");
    expect(m).toContain("https://kenang.warkah.com.my/aiman-alyana");
  });
  it("keeps the quantity sensible", () => {
    expect(printEnquiry({ names: "x", design, qty: 0, url: "u" })).toContain("kuantiti 1");
    expect(printEnquiry({ names: "x", design, qty: "abc", url: "u" })).toContain("kuantiti 1");
    expect(printEnquiry({ names: "x", design, qty: 99999, url: "u" })).toContain("kuantiti 500");
  });
});

import standeeScreen from "../../src/screens/standee.js?raw";
import EN from "../../src/lib/i18n-en.js";

describe("the printed QR sheet", () => {
  it("names this site's own address, never the old Firebase one, and has every word in English too", () => {
    expect(standeeScreen).not.toMatch(/web\.app/);
    expect(standeeScreen).toMatch(/new URL\(url\)\.host/);
    for (const key of ["1 · Imbas", "2 · Swafoto / ucapan", "3 · Hantar", "Kod QR kenangan", "atau taip kod {code} di {host}/join", "Kad oleh warkah", defaultDesign().tagline, defaultDesign().occasion]) {
      expect(standeeScreen.includes(`"${key}"`) || Object.values(defaultDesign()).includes(key)).toBe(true);
      expect(EN[key as keyof typeof EN], key).toBeTruthy();
    }
  });
});
