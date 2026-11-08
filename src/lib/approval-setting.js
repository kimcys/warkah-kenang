// One approval write at a time. The saved selection stays authoritative on failure.
export const APPROVAL_MODES = ["off", "text", "all"];

export function createApprovalSetting({ initial, save, onChange = () => {} }) {
  let state = { saved: initial, attempted: initial, phase: "idle" };
  const notify = () => onChange({ ...state });
  const controller = {
    get state() { return { ...state }; },
    async choose(value) {
      if (!APPROVAL_MODES.includes(value) || state.phase === "saving") return false;
      if (value === state.saved) { state = { saved: value, attempted: value, phase: "idle" }; notify(); return true; }
      state = { ...state, attempted: value, phase: "saving" }; notify();
      try {
        await save(value);
        state = { saved: value, attempted: value, phase: "saved" }; notify();
        return true;
      } catch {
        state = { ...state, phase: "error" }; notify();
        return false;
      }
    },
    retry() { return controller.choose(state.attempted); }
  };
  return controller;
}

// Settings patches for the same event share a queue. A failed write must not discard
// a different field that succeeds later or prevent the next write from being tried.
export function createSettingsQueue() {
  const pending = new Map();
  return (key, write) => {
    const task = (pending.get(key) || Promise.resolve()).then(write);
    const settled = task.catch(() => {});
    pending.set(key, settled);
    settled.then(() => { if (pending.get(key) === settled) pending.delete(key); });
    return task;
  };
}
