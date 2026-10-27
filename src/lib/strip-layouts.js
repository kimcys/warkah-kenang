// Photo strip layouts for 1 to 6 photos, in the spirit of the Instagram Layout app. A layout is a grid of equal "units" (cols x rows,
// each unit with the given width:height aspect); every cell covers one or more units, and together the cells fill the grid.
// Pure geometry, so it is tested without a browser; frames.js draws it and create.js shows it as small previews.
export const STRIP_MAX = 6;

/** Listed so that the first layout of each count is the default for that count. Names are Malay (shown through t()). */
export const STRIP_LAYOUTS = [
  { id: "1", count: 1, cols: 1, rows: 1, aspect: 0.8, name: "Satu gambar penuh", cells: [[0, 0, 1, 1]] },
  { id: "2v", count: 2, cols: 1, rows: 2, aspect: 1.35, name: "Menegak", cells: [[0, 0, 1, 1], [0, 1, 1, 1]] },
  { id: "2h", count: 2, cols: 2, rows: 1, aspect: 0.72, name: "Sebelah-menyebelah", cells: [[0, 0, 1, 1], [1, 0, 1, 1]] },
  { id: "3v", count: 3, cols: 1, rows: 3, aspect: 1.67, name: "Menegak", cells: [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1]] },
  { id: "3l", count: 3, cols: 2, rows: 2, aspect: 1, name: "Satu besar di kiri", cells: [[0, 0, 1, 2], [1, 0, 1, 1], [1, 1, 1, 1]] },
  { id: "3t", count: 3, cols: 2, rows: 2, aspect: 1, name: "Satu besar di atas", cells: [[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1]] },
  { id: "4g", count: 4, cols: 2, rows: 2, aspect: 0.9, name: "Grid 2 × 2", cells: [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1]] },
  { id: "4v", count: 4, cols: 1, rows: 4, aspect: 2.6, name: "Menegak", cells: [[0, 0, 1, 1], [0, 1, 1, 1], [0, 2, 1, 1], [0, 3, 1, 1]] },
  { id: "5a", count: 5, cols: 2, rows: 3, aspect: 1.25, name: "Satu besar di atas", cells: [[0, 0, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1], [0, 2, 1, 1], [1, 2, 1, 1]] },
  { id: "5b", count: 5, cols: 6, rows: 2, aspect: 0.4, name: "2 di atas, 3 di bawah", cells: [[0, 0, 3, 1], [3, 0, 3, 1], [0, 1, 2, 1], [2, 1, 2, 1], [4, 1, 2, 1]] },
  { id: "6g", count: 6, cols: 2, rows: 3, aspect: 1.1, name: "Grid 2 × 3", cells: [[0, 0, 1, 1], [1, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1], [0, 2, 1, 1], [1, 2, 1, 1]] },
  { id: "6h", count: 6, cols: 3, rows: 2, aspect: 0.85, name: "Grid 3 × 2", cells: [[0, 0, 1, 1], [1, 0, 1, 1], [2, 0, 1, 1], [0, 1, 1, 1], [1, 1, 1, 1], [2, 1, 1, 1]] }
];

export const layoutsFor = (n) => STRIP_LAYOUTS.filter((l) => l.count === n);
export const defaultLayoutFor = (n) => layoutsFor(Math.min(STRIP_MAX, Math.max(1, n)))[0].id;

/** The layout called `id` if it fits `n` photos, otherwise the default for `n` (so a stale choice never mis-draws). */
export function layoutFor(n, id) {
  const wanted = STRIP_LAYOUTS.find((l) => l.id === id);
  return wanted && wanted.count === n ? wanted : (STRIP_LAYOUTS.find((l) => l.id === defaultLayoutFor(n)) ?? STRIP_LAYOUTS[0]);
}

/** Where each cell sits on a canvas `width` wide: the photo area starts `pad` in and cells are `gap` apart. */
export function stripGeometry(layout, { width = 1000, pad = 56, gap = 24 } = {}) {
  const areaW = width - pad * 2;
  const unitW = (areaW - (layout.cols - 1) * gap) / layout.cols;
  const unitH = unitW / layout.aspect;
  const cells = layout.cells.map(([col, row, cs, rs]) => ({
    x: pad + col * (unitW + gap), y: pad + row * (unitH + gap),
    w: cs * unitW + (cs - 1) * gap, h: rs * unitH + (rs - 1) * gap
  }));
  return { cells, areaW, areaH: layout.rows * unitH + (layout.rows - 1) * gap };
}

/** Cell rectangles as fractions (0 to 1) of the photo area, for the small previews in the picker. */
export function normalizedCells(layout) {
  const g = stripGeometry(layout, { width: 1000, pad: 0, gap: 24 });
  return g.cells.map((c) => ({ x: c.x / g.areaW, y: c.y / g.areaH, w: c.w / g.areaW, h: c.h / g.areaH }));
}
