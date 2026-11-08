// Drafts for settings with an explicit Save action. No writes on opening or resetting.
export function createSettingEditor({ initial, save, onChange = () => {} }) {
  const copy = value => structuredClone(value);
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let saved = copy(initial), draft = copy(initial), phase = "idle", error = null;
  const state = () => ({ saved: copy(saved), draft: copy(draft), phase, error, dirty: !equal(saved, draft) });
  const notify = () => onChange(state());
  return {
    get state() { return state(); },
    edit(value) {
      if (phase === "saving") return false;
      draft = copy(value); error = null; phase = equal(saved, draft) ? "idle" : "dirty"; notify(); return true;
    },
    reset() {
      if (phase === "saving") return false;
      draft = copy(saved); phase = "idle"; error = null; notify(); return true;
    },
    replace(value) {
      if (phase === "saving") return false;
      saved = copy(value); draft = copy(value); phase = "saved"; error = null; notify(); return true;
    },
    async restore(value) {
      if (phase === "saving") return false;
      const previousPhase = phase;
      phase = "saving"; notify();
      try {
        const next = copy(value);
        await save(copy(next)); saved = next; draft = copy(next); phase = "saved"; error = null; notify(); return true;
      } catch (err) {
        phase = previousPhase; notify(); throw err;
      }
    },
    async save() {
      if (phase === "saving" || equal(saved, draft)) return false;
      const next = copy(draft);
      phase = "saving"; error = null; notify();
      try {
        await save(copy(next)); saved = next; phase = "saved"; notify(); return true;
      } catch (err) {
        error = err; phase = "error"; notify(); return false;
      }
    }
  };
}
