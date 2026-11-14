import { presentationOf } from "../../shared/presentation.ts";
import { FRAME_IDS, framesFor, isStripFrame } from "./frame-list.js";

export const canonicalType = type => type === "boom" ? "boomerang" : type;
export const canonicalFrame = frame => ({ botanical: "botani", maroon: "marun", paper: "kertas", theme: "themed" })[frame] || frame;
const colours = { ink: "#6B2119", accent: "#B98A3E", soft: "#E0C9A0", paper: "#FBF7F0" };
/** @param {any} event @param {{type?: string, frame?: string, baked?: boolean}} options */
export function snapshotPresentation(event, { type, frame, baked = ["photo", "strip"].includes(canonicalType(type)) } = {}) {
  const style = Object.fromEntries(Object.entries(colours).map(([key, value]) => [key, /^#[a-f\d]{6}$/i.test(event?.theme?.[key]) ? event.theme[key] : value]));
  const version = event?.frameOverlayVersion || event?.frameOverlayUrl?.match(/\/frame-(\d+(?:-[a-f0-9-]{36})?)(?:[?#]|$)/)?.[1];
  return { v: 1, baked, style, identity: { names: [event?.couple?.first, event?.couple?.second].filter(Boolean).join(" & ").slice(0, 140), event: String(event?.name || "").slice(0, 120), date: String(event?.dateLabel || event?.date || "").slice(0, 60) }, ...(version && frame === "custom" && !baked ? { overlayVersion: version } : {}) };
}
export function memoryPresentation(memory, event = {}) {
  const type = canonicalType(memory.type), snapshot = presentationOf(memory.presentation);
  // Existing uploaded stills are already composed. Known sample photos are the explicit exception.
  const baked = snapshot ? snapshot.baked : ["photo", "strip"].includes(type) && !memory.sample;
  const stored = canonicalFrame(memory.frame);
  const frame = baked ? "none" : FRAME_IDS.includes(stored) ? stored : "none";
  return { type, frame, baked, snapshot: snapshot || snapshotPresentation(event, { type, baked }), legacy: !snapshot,
    // An old/current event URL cannot promise historical custom framing.
    overlayUrl: snapshot?.overlayVersion ? memory.frameOverlayUrl || "" : "" };
}
/** The guest can choose any enabled single frame; never substitute one event default for the full list. */
export function clipFrames(event) { return framesFor(event).filter(id => !isStripFrame(id)); }
