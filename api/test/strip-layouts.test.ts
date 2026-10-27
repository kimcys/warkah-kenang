import { describe, expect, it } from "vitest";
import { STRIP_LAYOUTS, STRIP_MAX, defaultLayoutFor, layoutFor, layoutsFor, normalizedCells, stripGeometry } from "../../src/lib/strip-layouts.js";

describe("photo strip layouts", () => {
  it("offers at least one layout for every count from 1 to 6, and a second choice from 2 up", () => {
    for (let n = 1; n <= STRIP_MAX; n++) expect(layoutsFor(n).length, `count ${n}`).toBeGreaterThanOrEqual(n === 1 ? 1 : 2);
    expect(STRIP_LAYOUTS.map((l) => l.id).length).toBe(new Set(STRIP_LAYOUTS.map((l) => l.id)).size);
  });

  it("gives each layout exactly as many cells as photos, and the cells fill the grid with no gaps or overlaps", () => {
    for (const l of STRIP_LAYOUTS) {
      expect(l.cells.length, l.id).toBe(l.count);
      const covered = new Map<string, number>();
      for (const [col, row, cs, rs] of l.cells) {
        expect(col + cs, `${l.id} width`).toBeLessThanOrEqual(l.cols);
        expect(row + rs, `${l.id} height`).toBeLessThanOrEqual(l.rows);
        for (let c = col; c < col + cs; c++) for (let r = row; r < row + rs; r++) covered.set(`${c},${r}`, (covered.get(`${c},${r}`) ?? 0) + 1);
      }
      expect(covered.size, `${l.id} covers every unit`).toBe(l.cols * l.rows);
      expect([...covered.values()].every((v) => v === 1), `${l.id} no overlap`).toBe(true);
    }
  });

  it("keeps every cell inside the canvas, in sensible sizes, and the whole strip a printable height", () => {
    for (const l of STRIP_LAYOUTS) {
      const g = stripGeometry(l);
      const height = 56 + g.areaH + 24 + 250; // padding, photos, a gap, the names block
      expect(height, `${l.id} height`).toBeGreaterThan(900);
      expect(height, `${l.id} height`).toBeLessThan(2700);
      for (const c of g.cells) {
        expect(c.x).toBeGreaterThanOrEqual(56 - 0.001);
        expect(c.x + c.w).toBeLessThanOrEqual(1000 - 56 + 0.001);
        expect(c.w).toBeGreaterThan(150);
        expect(c.h).toBeGreaterThan(150);
      }
    }
  });

  it("uses the first listed layout of a count as its default, and never returns a layout of the wrong count", () => {
    for (let n = 1; n <= STRIP_MAX; n++) expect(layoutFor(n, "nope").count).toBe(n);
    expect(defaultLayoutFor(2)).toBe("2v"); expect(defaultLayoutFor(3)).toBe("3v"); expect(defaultLayoutFor(4)).toBe("4g");
    expect(layoutFor(3, "2h").id).toBe("3v"); // a stale choice from another count
    expect(layoutFor(2, "2h").id).toBe("2h");
    expect(defaultLayoutFor(99)).toBe("6g");
  });

  it("describes each layout as fractions of the photo area for the picker's small previews", () => {
    for (const l of STRIP_LAYOUTS) for (const c of normalizedCells(l)) {
      expect(c.x).toBeGreaterThanOrEqual(-0.001); expect(c.y).toBeGreaterThanOrEqual(-0.001);
      expect(c.x + c.w).toBeLessThanOrEqual(1.001); expect(c.y + c.h).toBeLessThanOrEqual(1.001);
    }
  });
});
