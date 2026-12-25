import { immutableEntry } from "./submission-contract.js";
// Guest-authorized sends only. The immutable snapshot is persisted BEFORE transport, so a lost response/reload keeps its identity.
// Automatic retries stop after 24 hours; files remain recoverable until explicitly discarded or browser storage is cleared.
export const OUTBOX_TTL_MS = 24 * 3600 * 1000;
export const isExpired = (entry, now = Date.now()) => now - entry.createdAt > OUTBOX_TTL_MS;
const flights = new Map();
const flightKey = (slug,id) => `${slug}:${id}`;
const serial = (key, work) => {
  if (flights.has(key)) return flights.get(key);
  const run = () => work();
  const promise = (globalThis.navigator?.locks ? navigator.locks.request(`warkah-upload-${key}`, run) : Promise.resolve().then(run))
    .finally(() => flights.delete(key));
  flights.set(key, promise); return promise;
};

export function createOutbox(adapter) {
  const listeners = new Set(), snapshots = new Map();
  const changed = () => listeners.forEach((fn) => fn());
  const box = {
    available: Boolean(adapter),
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    async add(entry) { if (!adapter) return false; try { await adapter.put({ createdAt: Date.now(), ...entry }); changed(); return true; } catch { return false; } },
    async read(slug) {
      try { return { entries: adapter ? (await adapter.all()).filter((e) => e.slug === slug).sort((a, b) => a.createdAt - b.createdAt) : [], error: !adapter }; }
      catch { return { entries: [], error: true }; }
    },
    async list(slug) { return (await box.read(slug)).entries; },
    async remove(clientId) { try { if (!adapter) return false; await adapter.remove(clientId); changed(); return true; } catch { return false; } },
    async discard(clientId, slug) { await flights.get(flightKey(slug,clientId)); return serial(flightKey(slug,clientId), async () => {
      const { entries, error } = await box.read(slug);
      if (error) return false;
      const removed = !entries.some((e) => e.clientId === clientId) || await box.remove(clientId);
      if(removed)snapshots.delete(flightKey(slug,clientId));return removed;
    }).finally(changed); },
    receipt: (id,slug) => snapshots.get(flightKey(slug,id))?.receipt || null,
    busy: (id,slug) => slug ? flights.has(flightKey(slug,id)) : [...flights.keys()].some(key=>key.endsWith(`:${id}`)),
    /** A snapshot with the same id is never replaced by edits. `retryable` must classify transport failures, not permission/validation errors. */
    deliver(entry, send, { retryable = /** @type {(err: any) => boolean} */ ((_err) => true), now = Date.now(), automatic = false, existingOnly = false, reconnected = false } = {}) {
      const original=immutableEntry(entry),key=flightKey(original.slug,original.clientId);
      if(!snapshots.has(key))snapshots.set(key,original);
      return serial(key, async () => {
        const stored = (await box.list(entry.slug)).find((e) => e.clientId === entry.clientId);
        if (existingOnly && !stored) return { state: "missing", entry, persisted: false };
        const remembered=snapshots.get(key);
        if(remembered?.receipt)return {state:"received",receipt:remembered.receipt,entry:remembered,persisted:Boolean(stored?.receipt),storageError:!stored?.receipt};
        let snapshot = immutableEntry(stored || remembered || original);snapshot.createdAt ??= now;
        snapshots.set(key,snapshot);
        if (snapshot.receipt) return { state: "received", receipt: snapshot.receipt, entry: snapshot, persisted: true };
        if (isExpired(snapshot, now)) return { state: "expired", entry: snapshot, persisted: Boolean(stored) };
        // `reconnected`: the phone is back online, so a send that failed for want of a connection (no answer from the server at all)
        // goes again at once instead of waiting out its pause; a server that asked us to wait (429, 5xx) is still given its time
        const waiting = automatic && snapshot.retryAt > now && !(reconnected && snapshot.errorStatus == null);
        if (snapshot.blocked || waiting) return { state: "blocked", entry: snapshot, persisted: Boolean(stored) };
        await box.add(snapshot);
        try {
          const receipt = await send(snapshot);
          if (!receipt?.id || !["pending", "approved", "rejected"].includes(receipt.status)) throw Object.assign(new Error("invalid_receipt"), { code: "invalid_receipt" });
          snapshot = { ...snapshot, receipt, blocked: false, errorCode: null, retryAt: 0 };
          // Retain a small receipt for recovery UI. Never re-send a confirmed item, even if removal/storage cleanup fails.
          snapshots.set(key,{...snapshot,blob:null});
          const saved = await box.add({ ...snapshot, blob: null });
          return { state: "received", receipt, entry: snapshot, persisted: saved, storageError: !saved };
        } catch (error) {
          const retry = retryable(error);
          snapshot = { ...snapshot, blocked: !retry, errorCode: error?.code || error?.name || "unknown", errorStatus: error?.status,
            retryAt: now + Math.max(20000, Number(error?.retryAfterMs) || (error?.status === 429 ? 60000 : 20000)) };
          snapshots.set(key,snapshot);
          const saved = await box.add(snapshot);
          return { state: retry ? "queued" : "blocked", error, entry: snapshot, persisted: saved, storageError: !saved };
        }
      }).finally(changed);
    },
    /** One transport per id, shared by foreground sends and manual/automatic retries, including Web Locks across tabs where supported. */
    async flush(slug, send, { now = Date.now(), isFinal = /** @type {(err: any) => boolean} */ ((_err) => false), automatic = true, reconnected = false, accept = /** @type {(entry: any) => boolean} */ ((_entry) => true) } = {}) {
      const result = { sent: [], blocked: [], expired: [], kept: 0 };
      const entries = (await box.list(slug)).filter(accept);
      for (const entry of entries) {
        if (entry.receipt || snapshots.get(flightKey(slug,entry.clientId))?.receipt) continue;
        const outcome = await box.deliver(entry, send, { now, automatic, reconnected, existingOnly: true, retryable: (err) => !isFinal(err) });
        if (outcome.state === "received") result.sent.push({ ...entry, receipt: outcome.receipt });
        else if (outcome.state === "expired") result.expired.push(entry);
        else if (outcome.state === "blocked") result.blocked.push(outcome.entry);
        else if (outcome.state !== "missing") { result.kept = entries.filter((e) => !e.receipt).length - result.sent.length - result.blocked.length - result.expired.length; break; }
      }
      return result;
    }
  };
  return box;
}

export function idbAdapter() {
  if (typeof indexedDB === "undefined") return null;
  const open = () => new Promise((resolve, reject) => {
    const req = indexedDB.open("kenang-outbox", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("items", { keyPath: "clientId" });
    let blocked=false;
    req.onsuccess = () => {if(blocked)req.result.close();else resolve(req.result);};
    req.onerror = () => reject(req.error);
    req.onblocked = () => {blocked=true;reject(new Error("storage_blocked"));};
  });
  const run = async (mode, fn) => {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("items", mode);
      let out;
      try{out=fn(tx.objectStore("items"));}catch(error){try{tx.abort();}catch{}db.close();reject(error);return;}
      tx.oncomplete = () => { db.close(); resolve(out.result); };
      tx.onerror = () => { db.close(); reject(tx.error); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    });
  };
  return { put: (entry) => run("readwrite", (s) => s.put(entry)), all: () => run("readonly", (s) => s.getAll()), remove: (id) => run("readwrite", (s) => s.delete(id)) };
}
let shared;
export const outbox = () => (shared ||= createOutbox(idbAdapter()));
