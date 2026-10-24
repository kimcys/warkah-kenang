// Storage behind one small interface, so the app does not care where memories live.
//
//   listMemories(slug, { status })   -> [{ id, type, name, message, frame, status, createdAt, mediaUrl }]
//   addMemory(slug, memory, blob)    -> id           (status starts as "pending": the couple approves first)
//   setStatus(slug, id, status)      -> void         ("approved" | "rejected" | "pending")
//   removeMemory(slug, id)           -> void
//
// "demo": IndexedDB on this phone only (no account, nothing leaves the device). Used by the demo page and for
//         trying the flow offline.
// "firebase": Firestore documents events/<slug>/memories/<id> + media in object storage (see docs/STORAGE.md).
//         Not switched on until the Firebase web config is filled in .env (VITE_FIREBASE_*).
import { createFirebaseStore, firebaseConfigured } from "./firebase-store.js";

const DB = "warkah-kenang";
const STORE = "memories";

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      const os = db.createObjectStore(STORE, { keyPath: "id" });
      os.createIndex("slug", "slug");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

const tx = (db, mode, fn) =>
  new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(out && out.result !== undefined ? out.result : undefined);
    t.onerror = () => reject(t.error);
  });

function createDemoStore() {
  const urls = new Map();
  const toUrl = (m) => {
    if (!m.blob) return "";
    if (!urls.has(m.id)) urls.set(m.id, URL.createObjectURL(m.blob));
    return urls.get(m.id);
  };
  return {
    mode: "demo",
    async listMemories(slug, { status } = {}) {
      const db = await openDb();
      const all = await new Promise((resolve, reject) => {
        const req = db.transaction(STORE).objectStore(STORE).index("slug").getAll(slug);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      return all
        .filter((m) => !status || m.status === status)
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(({ blob, ...m }) => ({ ...m, mediaUrl: toUrl({ id: m.id, blob }) }));
    },
    async addMemory(slug, memory, blob) {
      const db = await openDb();
      const id = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random().toString(16).slice(2);
      const record = { ...memory, id, slug, status: "pending", createdAt: Date.now(), blob: blob || null };
      await tx(db, "readwrite", (os) => os.put(record));
      return id;
    },
    async setStatus(slug, id, status) {
      const db = await openDb();
      const m = await new Promise((resolve, reject) => {
        const req = db.transaction(STORE).objectStore(STORE).get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (!m || m.slug !== slug) return;
      await tx(db, "readwrite", (os) => os.put({ ...m, status }));
    },
    async removeMemory(slug, id) {
      const db = await openDb();
      await tx(db, "readwrite", (os) => os.delete(id));
      urls.delete(id);
    }
  };
}

let cached;
export function getStore() {
  if (!cached) cached = firebaseConfigured() ? createFirebaseStore() : createDemoStore();
  return cached;
}
