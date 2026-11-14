import { reconcileStrip } from "./strip-draft.js";
// Page-session memory only. No browser/server storage and no cross-event draft adoption.
const sessions = new Map();
export const CAPTURE_MODES = ["photo", "strip", "boomerang", "video"];
export function captureSession(slug, initial) {
  if (!sessions.has(slug)) sessions.set(slug, { state: initial, mode: "photo", view: "choose", drafts: {} });
  return sessions.get(slug);
}
export function draftFor(session, mode, frame) {
  return session.drafts[mode] ||= { type: mode, frame, photos: [], shots: [], name: session.state.name || "", message: "", captions: "", private:false, timer: 0, group: false, look: "none", onPhoto: false, stickers: [], stripCount: 2, stripLayout: "", facing: "user" };
}
const fields = ["frame", "name", "message", "captions", "timer", "group", "look", "onPhoto", "stickers", "stripCount", "stripLayout", "facing", "clientId", "presentationId", "presentation", "private"];
export function keepDraft(session, state) {
  if (!CAPTURE_MODES.includes(state.type) || state.captureReceived || (state.clientId && state.clientId === session.sentClientId)) return;
  const draft = draftFor(session, state.type, state.frame);
  for (const key of fields) draft[key] = state[key];
  const previous = [...(draft.shots || [])];
  draft.shots = (state.photos || []).map(url => {
    const index = previous.findIndex(shot => shot.url === url);
    return index < 0 ? { id: crypto.randomUUID(), url } : previous.splice(index, 1)[0];
  });
  if (state.type === "strip" && draft.stripEdit) reconcileStrip(draft);
  draft.photos = draft.shots.map(shot => shot.url);
  if (["video", "boomerang"].includes(state.type)) draft.blob = state.blob;
  session.mode = state.type;
}
export function restoreDraft(session, mode, frame) {
  const draft = draftFor(session, mode, frame);
  for (const key of fields) session.state[key] = draft[key];
  Object.assign(session.state, { type: mode, captureReceived: false, photos: draft.shots.map(shot => shot.url), blob: draft.blob || null });
  session.mode = mode;
  return draft;
}
export function hasDraft(draft) { return Boolean(draft?.shots?.length || draft?.blob || draft?.stripEdit?.aside?.length || draft?.stripEdit?.history?.length); }
export function clearDraft(session, mode) { delete session.drafts[mode]; }
/** A late receipt may retire its own draft, never a new memory started since that send. */
export function receiveDraft(session, mode, clientId) {
  if (!clientId || session.drafts[mode]?.clientId !== clientId) return false;
  clearDraft(session, mode); session.sentClientId = clientId;
  if (session.state.clientId === clientId) { session.state.captureReceived = true; session.view = "choose"; }
  return true;
}

export const aborted = () => new DOMException("Operation cancelled", "AbortError");
export function checkAbort(signal) { if (signal?.aborted) throw aborted(); }
export function wait(ms, signal) {
  checkAbort(signal);
  return new Promise((resolve, reject) => {
    const cancel = () => { clearTimeout(timer); signal?.removeEventListener("abort", cancel); reject(aborted()); };
    const timer = setTimeout(() => { signal?.removeEventListener("abort", cancel); resolve(); }, ms);
    signal?.addEventListener("abort", cancel, { once: true });
  });
}
/** A generation token also guards APIs (getUserMedia/encoders) which cannot themselves abort. */
export function captureOperations() {
  let generation = 0, current = null;
  return {
    get current() { return current; },
    begin(kind) {
      this.cancel(); const id = ++generation, controller = new AbortController();
      const op = { kind, signal: controller.signal, valid: () => id === generation && !controller.signal.aborted, abort: () => controller.abort() };
      current = op; return op;
    },
    finish(op) { if (current === op) current = null; },
    cancel() { generation++; current?.abort(); current = null; }
  };
}
