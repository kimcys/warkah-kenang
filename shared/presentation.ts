// One optional immutable rendering snapshot. Legacy records are never rewritten.
export interface Presentation {
  v: 1;
  baked: boolean;
  style: { ink: string; accent: string; soft: string; paper: string };
  identity: { names: string; event: string; date: string };
  overlayVersion?: string;
}
export const FRAME_VERSION = /^\d{1,16}(?:-[a-f0-9-]{36})?$/;
export function presentationOf(value: unknown): Presentation | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const p = value as Record<string, any>;
  if (Object.keys(p).some(k => !["v", "baked", "style", "identity", "overlayVersion"].includes(k)) || p.v !== 1 || typeof p.baked !== "boolean") return null;
  if (!p.style || Object.keys(p.style).length !== 4 || !["ink", "accent", "soft", "paper"].every(k => /^#[a-f\d]{6}$/i.test(p.style[k]))) return null;
  if (!p.identity || Object.keys(p.identity).length !== 3 || ![["names", 140], ["event", 120], ["date", 60]].every(([key, max]) => typeof p.identity[key] === "string" && p.identity[key].length <= Number(max))) return null;
  if (p.overlayVersion !== undefined && (typeof p.overlayVersion !== "string" || (!FRAME_VERSION.test(p.overlayVersion) && !/^demo-[a-f0-9-]{36}$/.test(p.overlayVersion)))) return null;
  return structuredClone(p) as Presentation;
}
