// Photo challenges: the couple sets prompts (events/<slug>.prompts); a guest "completes" one by sending a memory with that
// prompt. The leaderboard is worked out from the approved memories (by guest name), so it needs no extra data.

/** [{ name, done, total, champion }] best first. `done` counts distinct prompts of this event, `total` all their memories. */
export function challengeBoard(items, prompts = []) {
  const list = new Set(prompts);
  const by = new Map();
  for (const m of items) {
    if (m.source === "couple" || !m.prompt || !list.has(m.prompt)) continue;
    const name = (m.name || "").trim();
    if (!name) continue;
    const key = name.toLowerCase();
    const row = by.get(key) || { name, prompts: new Set(), total: 0 };
    row.prompts.add(m.prompt); row.total += 1;
    by.set(key, row);
  }
  return [...by.values()]
    .map((r) => ({ name: r.name, done: r.prompts.size, total: r.total, champion: prompts.length > 0 && r.prompts.size === prompts.length }))
    .sort((a, b) => b.done - a.done || b.total - a.total || a.name.localeCompare(b.name));
}

// What this phone has finished (the guest has no account and cannot read their own pending memories).
const key = (slug) => `kenang-done-${slug}`;
export function doneHere(slug) {
  try { return JSON.parse(localStorage.getItem(key(slug))) || []; } catch { return []; }
}
export function markDone(slug, prompt) {
  const done = new Set(doneHere(slug));
  done.add(prompt);
  try { localStorage.setItem(key(slug), JSON.stringify([...done])); } catch { /* private mode */ }
  return [...done];
}
