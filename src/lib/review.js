// The couple's review queue: which waiting memories are ticked, and what can be done with a memory from its detail sheet.
// Pure, so it is tested without a browser.

/** The ticked rows after the list of waiting memories changed: only those still waiting. An empty selection stays empty. */
export const keepSelection = (selected, pendingIds) => new Set([...selected].filter((id) => pendingIds.includes(id)));

/** "Pilih semua" when not everything is ticked, otherwise "Nyahpilih semua". */
export const toggleAll = (selected, pendingIds) => (pendingIds.length && pendingIds.every((id) => selected.has(id)) ? new Set() : new Set(pendingIds));

/** What the couple can do with one memory, by where it stands: waiting, live ("approved") or hidden ("rejected"). */
export const moderationActions = (status) => (status === "approved" ? ["hide", "delete"] : status === "rejected" ? ["approve", "delete"] : ["approve", "reject", "delete"]);

/** Comments can only be read once a memory is live. */
export const commentsReadable = (status) => status === "approved";
