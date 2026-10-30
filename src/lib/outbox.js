// The phone's outbox: a memory that could not be sent because there was no signal is kept here for up to 24 hours, even if the tab is
// closed, and sent again by itself when the signal returns. Sending again is safe: the memory keeps its `clientId`, and the server
// hands back the copy it already has instead of making a second one. The storage is a small adapter, so the rules are testable
// without a browser; `idbAdapter()` is the real one (IndexedDB). Where IndexedDB is not available (a private tab on some phones) there
// is no outbox, and the screen says plainly that the memory was not sent.

export const OUTBOX_TTL_MS = 24 * 3600 * 1000;
export const isExpired = (entry, now = Date.now()) => now - entry.createdAt > OUTBOX_TTL_MS;

/**
 * adapter: { put(entry), all(), remove(clientId) } (all async). An entry is
 * { clientId, slug, memory, blob, createdAt, name } where `memory` is the fields of the send and `blob` its file.
 */
export function createOutbox(adapter) {
  return {
    available: Boolean(adapter),
    async add(entry) { if (!adapter) return false; try { await adapter.put({ createdAt: Date.now(), ...entry }); return true; } catch { return false; } },
    async list(slug) { try { return adapter ? (await adapter.all()).filter((e) => e.slug === slug).sort((a, b) => a.createdAt - b.createdAt) : []; } catch { return []; } },
    async remove(clientId) { try { await adapter?.remove(clientId); } catch { /* nothing to do */ } },
    /**
     * Sends what is waiting for this event, oldest first. `send(entry)` resolves when stored; a rejection is judged by `isFinal(err)`:
     * a final refusal (the limit, closed uploads) is returned in `blocked` for the guest to save, any other failure (no signal) stops
     * here and leaves the rest for next time. Entries older than 24 hours are returned in `expired` and never sent.
     */
    async flush(slug, send, { now = Date.now(), isFinal = /** @type {(err: unknown) => boolean} */ ((_err) => false) } = {}) {
      const result = { sent: [], blocked: [], expired: [], kept: 0 };
      const entries = await this.list(slug);
      for (const entry of entries) {
        if (isExpired(entry, now)) { result.expired.push(entry); continue; }
        try { await send(entry); await this.remove(entry.clientId); result.sent.push(entry); }
        catch (err) {
          if (isFinal(err)) { result.blocked.push(entry); continue; }
          result.kept = entries.length - result.sent.length - result.blocked.length - result.expired.length;
          break;
        }
      }
      return result;
    }
  };
}

/** IndexedDB, or null when the browser does not offer it or refuses it. */
export function idbAdapter() {
  if (typeof indexedDB === "undefined") return null;
  const open = () => new Promise((resolve, reject) => {
    const req = indexedDB.open("kenang-outbox", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("items", { keyPath: "clientId" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  const run = async (mode, fn) => {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("items", mode);
      const out = fn(tx.objectStore("items"));
      tx.oncomplete = () => { db.close(); resolve(out.result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    });
  };
  return {
    put: (entry) => run("readwrite", (s) => s.put(entry)),
    all: () => run("readonly", (s) => s.getAll()),
    remove: (id) => run("readwrite", (s) => s.delete(id))
  };
}

let shared;
/** The one outbox for this page. */
export const outbox = () => (shared ||= createOutbox(idbAdapter()));
