// Builds public/lottie/confetti.json: a short burst of paper confetti in the Warkah colours (maroon, gold, cream, blush).
// Pieces fly out from the centre, tumble and fall, then fade. 1.8 s at 60 fps. Run: node scripts/lottie/build-confetti.mjs
import { writeFileSync } from "node:fs";
const W = 360, H = 360, OP = 108, C = [W / 2, H * 0.42];
const COLS = [[107, 33, 25], [185, 138, 62], [251, 243, 228], [224, 180, 170], [205, 184, 138]].map(([r, g, b]) => [r / 255, g / 255, b / 255, 1]);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const e = (n) => ({ o: { x: Array(n).fill(0.25), y: Array(n).fill(0.5) }, i: { x: Array(n).fill(0.5), y: Array(n).fill(1) } });
const k = (keys, n) => ({ a: 1, k: keys.map(([t, s], j) => (j < keys.length - 1 ? { t, s: [].concat(s), ...e(n) } : { t, s: [].concat(s) })) });
const layers = [];
for (let i = 0; i < 34; i++) {
  const ang = -Math.PI / 2 + (rnd() - 0.5) * Math.PI * 1.5, sp = 90 + rnd() * 110, t0 = Math.floor(rnd() * 6);
  const peak = [C[0] + Math.cos(ang) * sp, C[1] + Math.sin(ang) * sp];
  const land = [peak[0] + (rnd() - 0.5) * 60, Math.min(H - 10, peak[1] + 110 + rnd() * 90)];
  const w = 6 + rnd() * 6, h = 9 + rnd() * 8, round = rnd() < 0.3;
  layers.push({ ddd: 0, ind: i + 1, ty: 4, nm: `p${i}`, sr: 1, ao: 0, ip: 0, op: OP, st: 0, bm: 0,
    ks: { o: k([[t0, 0], [t0 + 3, 100], [OP - 24, 100], [OP, 0]], 1), r: k([[t0, rnd() * 180], [OP, rnd() * 900 - 450]], 1),
      p: k([[t0, [...C, 0]], [t0 + 26, [...peak, 0]], [OP, [...land, 0]]], 3), a: { a: 0, k: [0, 0, 0] },
      s: k([[t0, [30, 30, 100]], [t0 + 10, [100, 100, 100]], [t0 + 40, [100, -100, 100]], [t0 + 70, [100, 100, 100]]], 3) },
    shapes: [{ ty: "gr", it: [round ? { ty: "el", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [w, w] }, d: 1 } : { ty: "rc", p: { a: 0, k: [0, 0] }, s: { a: 0, k: [w, h] }, r: { a: 0, k: 1 }, d: 1 },
      { ty: "fl", c: { a: 0, k: COLS[i % COLS.length] }, o: { a: 0, k: 100 }, r: 1 },
      { ty: "tr", p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 }, sk: { a: 0, k: 0 }, sa: { a: 0, k: 0 } }] }] });
}
const doc = { v: "5.7.4", fr: 60, ip: 0, op: OP, w: W, h: H, nm: "Warkah confetti", ddd: 0, assets: [], layers };
writeFileSync(new URL("../../public/lottie/confetti.json", import.meta.url), JSON.stringify(doc));
console.log("public/lottie/confetti.json", JSON.stringify(doc).length, "bytes");
