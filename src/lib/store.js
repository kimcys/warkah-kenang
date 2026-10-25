// Storage behind one small interface, so the app does not care where memories live.
//
//   listMemories(slug, { status })   -> [{ id, type, name, message, frame, status, createdAt, mediaUrl }]
//   addMemory(slug, memory, blob, { status })
//                                    -> id           (status starts as "pending": the couple approves first.
//                                                     { status: "approved" } is for the couple's own uploads only;
//                                                     settings.autoApprove === "text" approves written messages.)
//   setStatus(slug, id, status)      -> void         ("approved" | "rejected" | "pending")
//   setStatusMany(slug, ids, status) -> void         (bulk approve / reject)
//   removeMemory(slug, id)           -> void
//   react(slug, id)                  -> { hearts, liked }   (toggle a heart; one per device, no account)
//   getSettings(slug) / setSettings(slug, patch)
//                                    -> { autoApprove: "off" | "text", thanks: "" }
//
// "demo": IndexedDB on this phone only (no account, nothing leaves the device). Used by the demo page and for
//         trying the flow offline.
// "firebase": Firestore documents events/<slug>/memories/<id> + media in object storage (see docs/STORAGE.md).
//         Not switched on until the Firebase web config is filled in .env (VITE_FIREBASE_*).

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

const SETTING_DEFAULTS = { autoApprove: "off", thanks: "" };
const lsGet = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const lsSet = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };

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
    async addMemory(slug, memory, blob, { status } = {}) {
      const db = await openDb();
      const id = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random().toString(16).slice(2);
      const auto = !status && memory.type === "message" && this.getSettings(slug).autoApprove === "text";
      const record = { ...memory, id, slug, status: status || (auto ? "approved" : "pending"), hearts: 0, createdAt: Date.now(), blob: blob || null };
      await tx(db, "readwrite", (os) => os.put(record));
      return id;
    },
    async setStatus(slug, id, status) {
      await this.setStatusMany(slug, [id], status);
    },
    async setStatusMany(slug, ids, status) {
      const db = await openDb();
      for (const id of ids) {
        const m = await new Promise((resolve, reject) => {
          const req = db.transaction(STORE).objectStore(STORE).get(id);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
        if (!m || m.slug !== slug) continue;
        await tx(db, "readwrite", (os) => os.put({ ...m, status }));
      }
    },
    async react(slug, id) {
      const key = `kenang-liked-${slug}`;
      const liked = new Set(lsGet(key, []));
      const on = !liked.has(id);
      on ? liked.add(id) : liked.delete(id);
      lsSet(key, [...liked]);
      const db = await openDb();
      const m = await new Promise((resolve, reject) => {
        const req = db.transaction(STORE).objectStore(STORE).get(id);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      if (!m) return { hearts: 0, liked: on };
      const hearts = Math.max(0, (m.hearts || 0) + (on ? 1 : -1));
      await tx(db, "readwrite", (os) => os.put({ ...m, hearts }));
      return { hearts, liked: on };
    },
    isLiked(slug, id) { return lsGet(`kenang-liked-${slug}`, []).includes(id); },
    async loadEventConfig() { return null; },   // the demo store only knows the events bundled in the app
    async findCode() { return null; },
    getSettings(slug) { return { ...SETTING_DEFAULTS, ...lsGet(`kenang-settings-${slug}`, {}) }; },
    setSettings(slug, patch) { lsSet(`kenang-settings-${slug}`, { ...this.getSettings(slug), ...patch }); },
    async removeMemory(slug, id) {
      const db = await openDb();
      await tx(db, "readwrite", (os) => os.delete(id));
      urls.delete(id);
    }
  };
}

const env = import.meta.env;
const firebaseConfigured = () => Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_PROJECT_ID && env.VITE_MEDIA_UPLOAD_URL);

// The Firebase SDK is large, so it is loaded on first use; this thin wrapper keeps the same interface.
function createLazyFirebaseStore() {
  let real;
  let loaded;
  const load = () => (loaded ||= import("./firebase-store.js").then((m) => (real = m.createFirebaseStore())));
  const call = (name) => async (...args) => (await load())[name](...args);
  return {
    mode: "firebase",
    listMemories: call("listMemories"), addMemory: call("addMemory"), setStatus: call("setStatus"), setStatusMany: call("setStatusMany"),
    removeMemory: call("removeMemory"), react: call("react"), preload: call("preload"), whenAuth: call("whenAuth"),
    loadEventConfig: call("loadEventConfig"), findCode: call("findCode"), adminListEvents: call("adminListEvents"), adminSaveEvent: call("adminSaveEvent"), adminDeleteEvent: call("adminDeleteEvent"),
    signIn: call("signIn"), signOut: call("signOut"), setSettings: call("setSettings"),
    get user() { return real?.user ?? null; },
    getSettings: (slug) => (real ? real.getSettings(slug) : { ...SETTING_DEFAULTS }),
    isLiked: (slug, id) => lsGet(`kenang-liked-${slug}`, []).includes(id)
  };
}

let cached;
export function getStore() {
  if (!cached) cached = firebaseConfigured() ? createLazyFirebaseStore() : createDemoStore();
  return cached;
}
