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

/** Event-local autosave. Each field owns its draft and receipt; every write shares one queue.
 * A receipt advances saved, never a newer draft. Failures do not block another field or retry forever.
 */
export function createSettingsAutosave({ initial, write, onChange = () => {}, onSaved = () => {} }) {
  const copy = value => structuredClone(value);
  const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const fields = new Map(Object.entries(initial).map(([key, value]) => [key, { saved: copy(value), draft: copy(value), attempted: copy(value), revision: 0, phase: "idle", error: null, timer: null, queued: false }]));
  let chain = Promise.resolve(), disposed = false;
  const state = key => { const { timer, queued, error, ...s } = fields.get(key); return { ...copy(s), error, dirty: !equal(s.saved, s.draft), pending: !!timer || queued || s.phase === "saving" }; };
  const notify = key => { if (!disposed) onChange(key, state(key)); };
  const enqueue = task => { const result = chain.then(task); chain = result.catch(() => {}); return result; };
  function schedule(key) {
    const s = fields.get(key); clearTimeout(s.timer); s.timer = null;
    if (s.queued) return chain;
    s.queued = true;
    return enqueue(async () => {
      s.queued = false;
      if (s.phase === "invalid") { notify(key); return false; }
      if (equal(s.saved, s.draft) && !s.uncertain) { s.phase = "saved"; notify(key); return true; }
      const next = copy(s.draft), revision = s.revision, before = copy(s.saved);
      s.attempted = copy(next); s.phase = "saving"; s.error = null; notify(key);
      try {
        const receipt = await write(key, copy(next));
        const confirmed = receipt && Object.hasOwn(receipt, "value") ? copy(receipt.value) : next;
        s.saved = confirmed; s.uncertain = false;
        if (revision === s.revision) { s.draft = copy(confirmed); s.phase = "saved"; s.error = null; }
        if (!disposed) onSaved(key, copy(confirmed), before, revision === s.revision);
        notify(key); return true;
      } catch (error) {
        s.uncertain = true;
        if (revision === s.revision) { s.phase = "error"; s.error = error; }
        notify(key); return false;
      }
    });
  }
  const controller = {
    get state() { return Object.fromEntries([...fields.keys()].map(key => [key, state(key)])); },
    get unsettled() { return [...fields.keys()].some(key => { const s = state(key); return s.dirty || s.pending || s.phase === "error"; }); },
    field(key) {
      if (!fields.has(key)) throw new TypeError("Unknown setting");
      return {
        get state() { return state(key); },
        edit(value, { delay = 0, valid = true } = {}) {
          if (disposed) return false;
          const s = fields.get(key); clearTimeout(s.timer); s.timer = null;
          s.draft = copy(value); s.revision++; s.error = null; s.phase = valid ? "dirty" : "invalid";
          // Cancelling an in-flight change still needs a compensating write after its receipt.
          if (valid) { if (delay) s.timer = setTimeout(() => schedule(key), delay); else schedule(key); }
          notify(key); return true;
        },
        retry() { const s = fields.get(key); if (s.phase === "invalid" || s.phase === "saving" || s.queued) return Promise.resolve(false); return schedule(key); },
        replace(value) { const s = fields.get(key); clearTimeout(s.timer); s.timer = null; s.revision++; s.saved = copy(value); s.draft = copy(value); s.attempted = copy(value); s.phase = "saved"; s.error = null; notify(key); },
        restore(value) { this.edit(value); return controller.flush(); }
      };
    },
    // Non-settings writes (PNG, upload switch, explicit Quiz) use this same event queue.
    enqueue,
    async flush() { for (const [key, s] of fields) if (s.timer) schedule(key); let pending; do { pending = chain; await pending; } while (pending !== chain); return !controller.unsettled; },
    dispose() { controller.flush(); disposed = true; }
  };
  return controller;
}
