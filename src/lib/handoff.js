// What the laptop page (src/screens/landing.js) passes to the memory flow (src/screens/create.js) when the guest starts a memory there: the
// dropped pictures, a written wish, or "record a voice note". It lives only in memory for the one page change and only for the event it was
// made for, so nothing is stored and a stale one is never picked up later.
let pending = null;

/** Keeps `what` ({ files } or { message } or { mode: "voice" }) for the next visit to this event's memory flow. */
export function setHandoff(slug, what) { pending = { slug, ...what, at: Date.now() }; }

/** Takes it (once). Null if there is none, it was for another event, or it is more than a minute old. */
export function takeHandoff(slug) {
  const p = pending; pending = null;
  return p && p.slug === slug && Date.now() - p.at < 60_000 ? p : null;
}
