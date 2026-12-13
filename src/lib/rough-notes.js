import rough from "roughjs";
import { reducedMotion } from "./motion.js";

// Hand-drawn marks for the marketing pages (rough.js): a pen circle, an underline or a strike, drawn on like ink the first time the
// mark scrolls into view. The mark is an SVG laid over its target, so the target's own text and layout never change. With reduced
// motion it is simply there. Returns a cleanup function.
const SVG = "http://www.w3.org/2000/svg";
export function roughMark(target, { kind = "circle", color = "#B98A3E", padX = 10, padY = 8, width = 1.6, seed = 7, delay = 0 } = {}) {
  if (!target) return () => {};
  target.classList.add("rn-host", `rn-host-${kind}`);
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", `rn rn-${kind}`); svg.setAttribute("aria-hidden", "true"); svg.style.setProperty("--d", `${delay}ms`);
  target.append(svg);
  let shown = reducedMotion();
  const draw = () => {
    const w = target.offsetWidth, h = target.offsetHeight; if (!w || !h) return;
    const W = w + padX * 2, H = h + padY * 2;
    svg.setAttribute("width", String(W)); svg.setAttribute("height", String(H)); svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.style.left = `${-padX}px`; svg.style.top = `${-padY}px`;
    const rc = rough.svg(svg); const o = { stroke: color, strokeWidth: width, roughness: 1.3, bowing: 1.1, seed, disableMultiStroke: kind !== "circle" };
    const node = kind === "underline" ? rc.curve([[padX - 2, H - padY + 3], [W * 0.45, H - padY + 7], [W - padX + 4, H - padY + 2]], o)
      : kind === "strike" ? rc.line(padX - 4, H * 0.62, W - padX + 4, H * 0.4, o)
      : rc.ellipse(W / 2, H / 2, W - 6, H - 4, o);
    svg.replaceChildren(node);
    svg.querySelectorAll("path").forEach((p, i) => { const L = Math.ceil(p.getTotalLength()); p.style.strokeDasharray = `${L}`; p.style.strokeDashoffset = shown ? "0" : `${L}`; p.style.setProperty("--i", String(i)); });
  };
  const reveal = () => { shown = true; svg.classList.add("on"); svg.querySelectorAll("path").forEach((p) => { p.style.strokeDashoffset = "0"; }); };
  const io = !shown && typeof IntersectionObserver === "function" ? new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); requestAnimationFrame(reveal); } }, { threshold: 0.6 }) : null;
  let raf = 0;
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }) : null;
  requestAnimationFrame(() => { draw(); io?.observe(target); ro?.observe(target); if (!io) reveal(); });
  return () => { io?.disconnect(); ro?.disconnect(); cancelAnimationFrame(raf); svg.remove(); };
}

/**
 * Hand-drawn bars for a report chart: each bar (an <i> sized by its height) gets a pencil outline and cross-hatched ink, drawn on its own
 * SVG; the bar keeps its size and label, so the chart reads the same. Bars grow from the axis the first time (not with reduced motion).
 */
export function roughBars(cols, { color = "#6B2119", peak = "#B98A3E" } = {}) {
  const bars = [...cols].map((c) => [c, c.querySelector("i")]).filter(([, i]) => i);
  if (!bars.length) return () => {};
  const draw = () => bars.forEach(([col, bar], k) => {
    const w = bar.offsetWidth, h = bar.offsetHeight; bar.querySelector("svg")?.remove(); if (w < 2 || h < 2) return;
    const svg = document.createElementNS(SVG, "svg"); svg.setAttribute("class", "rn-bar-ink"); svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", String(w)); svg.setAttribute("height", String(h)); svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const ink = col.classList.contains("peak") ? peak : color;
    svg.append(rough.svg(svg).rectangle(1, 1, w - 2, h - 1, { stroke: ink, strokeWidth: 1.3, roughness: 1.1, fill: ink, fillStyle: "hachure", hachureGap: 4, hachureAngle: -41, fillWeight: 1.1, seed: 11 + k }));
    bar.classList.add("rn-bar"); bar.append(svg);
  });
  let raf = 0;
  const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); }) : null;
  requestAnimationFrame(() => { draw(); bars.forEach(([, b]) => ro?.observe(b)); if (!reducedMotion()) bars.forEach(([, b], k) => b.animate([{ transform: "scaleY(0)" }, { transform: "scaleY(1)" }], { duration: 700, delay: 60 * k, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" })); });
  return () => { ro?.disconnect(); cancelAnimationFrame(raf); };
}
