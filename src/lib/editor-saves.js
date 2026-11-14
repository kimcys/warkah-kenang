/** Serialized editor writes. Failures belong to a resource; an unrelated success cannot hide one. */
export function editorSaves(onState = () => {}) {
  let queue = Promise.resolve(), pending = 0, live = true;
  const revisions = new Map(), failed = new Map();
  const state = () => ({ state: pending ? "saving" : failed.size ? "error" : "saved", pending, failures: [...failed.values()] });
  const emit = () => { if (live) onState(state()); };
  const enqueue = (task) => {
    const version = (revisions.get(task.key) || 0) + 1; revisions.set(task.key, version);
    pending++; failed.delete(task.key); emit();
    queue = queue.then(async () => {
      try {
        await task.run();
        if (revisions.get(task.key) === version) failed.delete(task.key);
        if (live) task.onSuccess?.();
      } catch (error) {
        if (revisions.get(task.key) === version) {
          failed.set(task.key, { ...task, error });
          if (live) task.onFailure?.(error);
        }
      } finally { pending--; emit(); }
    });
    return queue;
  };
  return { enqueue, state, idle: () => queue, retry() { for (const task of [...failed.values()]) enqueue(task); return queue; }, dispose() { live = false; } };
}
