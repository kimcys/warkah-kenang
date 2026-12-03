// Builds public/lottie/seal-sent.json: the wax seal on the "Kenangan anda" result page.
// Frames 0-60 loop while the memory is on its way (the seal breathes, a gold ring turns).
// Frames 60-130 play once when it is received: the seal lifts, stamps down, gold rings ripple out and a gold tick is drawn.
// Run: node scripts/lottie/build-seal-sent.mjs
import { writeFileSync } from "node:fs";

const W = 160, C = W / 2, SEAL = 320, SEAL_PX = 76, OP = 130;
const GOLD = [185 / 255, 138 / 255, 62 / 255, 1], CREAM = [251 / 255, 246 / 255, 238 / 255, 1];
const ease = (n, out = [0.33, 0], inn = [0.2, 1]) => ({ o: { x: Array(n).fill(out[0]), y: Array(n).fill(out[1]) }, i: { x: Array(n).fill(inn[0]), y: Array(n).fill(inn[1]) } });
const anim = (keys, n) => ({ a: 1, k: keys.map(([t, s], j) => (j < keys.length - 1 ? { t, s: [].concat(s), ...ease(n) } : { t, s: [].concat(s) })) });
const still = (k) => ({ a: 0, k });
const tr = () => ({ ty: "tr", p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100), sk: still(0), sa: still(0) });
const ks = ({ o = still(100), r = still(0), p = still([C, C, 0]), a = still([0, 0, 0]), s = still([100, 100, 100]) } = {}) => ({ o, r, p, a, s });
const layer = (ind, nm, extra) => ({ ddd: 0, ind, sr: 1, ao: 0, ip: 0, op: OP, st: 0, bm: 0, nm, ...extra });

const base = (SEAL_PX / SEAL) * 100; const sc = (f) => [base * f, base * f, 100];
const seal = layer(5, "seal", {
  ty: 2, refId: "seal",
  ks: ks({ a: still([SEAL / 2, SEAL / 2, 0]),
    s: anim([[0, sc(1)], [30, sc(1.04)], [60, sc(1)], [68, sc(1.16)], [76, sc(0.9)], [86, sc(1)]], 3),
    r: anim([[60, 0], [68, -6], [78, 0]], 1) }),
});
const ring = (ind, nm, t0) => layer(ind, nm, {
  ty: 4,
  ks: ks({ o: anim([[t0, 90], [t0 + 40, 0]], 1), s: anim([[t0, [55, 55, 100]], [t0 + 40, [120, 120, 100]]], 3) }),
  shapes: [{ ty: "gr", it: [{ ty: "el", p: still([0, 0]), s: still([110, 110]), d: 1 }, { ty: "st", c: still(GOLD), o: still(100), w: still(2), lc: 2, lj: 2 }, tr()] }],
});
// a dashed gold ring that turns slowly while waiting, then fades as the seal lands
const orbit = layer(6, "orbit", {
  ty: 4,
  ks: ks({ r: anim([[0, 0], [60, 120]], 1), o: anim([[0, 70], [60, 70], [70, 0]], 1) }),
  shapes: [{ ty: "gr", it: [{ ty: "el", p: still([0, 0]), s: still([98, 98]), d: 1 }, { ty: "st", c: still(GOLD), o: still(100), w: still(1.5), lc: 2, lj: 2, d: [{ n: "d", nm: "dash", v: still(4) }, { n: "g", nm: "gap", v: still(7) }, { n: "o", nm: "offset", v: still(0) }] }, tr()] }],
});
const badge = layer(1, "tick", {
  ty: 4,
  ks: ks({ p: still([C + 30, C + 30, 0]), s: anim([[84, [0, 0, 100]], [94, [100, 100, 100]]], 3) }),
  shapes: [
    { ty: "gr", it: [
      { ty: "sh", ks: still({ i: [[0, 0], [0, 0], [0, 0]], o: [[0, 0], [0, 0], [0, 0]], v: [[-6, 0.5], [-1.8, 4.5], [6.5, -4.5]], c: false }) },
      { ty: "tm", s: still(0), e: anim([[92, 0], [106, 100]], 1), o: still(0), m: 1 },
      { ty: "st", c: still(CREAM), o: still(100), w: still(3), lc: 2, lj: 2 }, tr()] },
    { ty: "gr", it: [{ ty: "el", p: still([0, 0]), s: still([30, 30]), d: 1 }, { ty: "st", c: still(CREAM), o: still(100), w: still(2), lc: 2, lj: 2 }, { ty: "fl", c: still(GOLD), o: still(100), r: 1 }, tr()] },
  ],
});
const doc = {
  v: "5.7.4", fr: 60, ip: 0, op: OP, w: W, h: W, nm: "Warkah seal sent", ddd: 0,
  assets: [{ id: "seal", w: SEAL, h: SEAL, u: "/brand/", p: "seal.webp", e: 0 }],
  layers: [badge, ring(2, "ripple-1", 74), ring(3, "ripple-2", 84), seal, orbit].map((l, i) => ({ ...l, ind: i + 1 })),
  markers: [{ tm: 0, cm: "waiting", dr: 60 }, { tm: 60, cm: "sent", dr: 70 }],
};
writeFileSync(new URL("../../public/lottie/seal-sent.json", import.meta.url), JSON.stringify(doc));
console.log("public/lottie/seal-sent.json", JSON.stringify(doc).length, "bytes");
