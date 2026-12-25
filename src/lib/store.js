// Storage behind one small interface, so the app does not care where memories live.
//
//   listMemories(slug, { status })   -> [{ id, type, name, message, frame, status, createdAt, mediaUrl }]
//   addMemory(slug, memory, blob, { status })
//                                    -> id           (status starts as "pending": the couple approves first, unless
//                                                     settings.autoApprove says otherwise. { status: "approved" } is for
//                                                     the couple's own uploads only.)
//   setStatus(slug, id, status)      -> void         ("approved" | "rejected" | "pending")
//   setStatusMany(slug, ids, status) -> void         (bulk approve / reject)
//   removeMemory(slug, id)           -> void
//   react(slug, id, emoji)           -> { reactions, hearts, mine }   (one reaction per device, no account; the same emoji again removes it)
//   myReaction(slug, id)             -> emoji | null
//   listComments(slug, id) / addComment(slug, id, { name, text }) / removeComment(slug, id, commentId)
//   getSettings(slug) / setSettings(slug, patch)
//                                    -> { autoApprove: "off" | "text" | "all", thanks: "", quiz: [{ q, options, answer }] }
//                                       "text" approves written messages on arrival, "all" approves everything.
//
// "demo": IndexedDB on this phone only (no account, nothing leaves the device). Used by the demo page and for
//         trying the flow offline.
// "firebase": Firestore documents events/<slug>/memories/<id> + media in object storage. Legacy: only in the old Firebase Hosting
//         build (no VITE_API) with the Firebase web config in .env (VITE_FIREBASE_*); never in the edge build.

import { ALL_REACTIONS, DEFAULT_REACTION, totalReactions, readMine, writeMine } from "./reactions.js";
import { createApiStore } from "./api-store.js";
import { seedDemoSamples } from "./demo-samples.js";
import { DEMO_SLUG, currentDemoVariant, demoVariantOf, matchesDemoVariant } from "./demo-context.js";
import { t } from "./i18n.js";
import { createRouterStore } from "./router-store.js";
import { demoFrame, demoFrameInfo, demoFrameAt, validateFramePng } from "./demo-frame.js";
import { framesAfterOverlayRemoval } from "./frame-list.js";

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

const SETTING_DEFAULTS = { autoApprove: "off", thanks: "", quiz: [] };
const lsGet = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const lsSet = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };

const getRecord = (db, id) => new Promise((resolve, reject) => {
  const req = db.transaction(STORE).objectStore(STORE).get(id);
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

export function createDemoStore() {
  const urls = new Map();
  const toUrl = (m) => {
    if (!m.blob) return m.mediaUrl || "";
    if (!urls.has(m.id)) urls.set(m.id, URL.createObjectURL(m.blob));
    return urls.get(m.id);
  };
  return {
    mode: "demo",
    async listMemories(slug, { status, demoVariant = currentDemoVariant() } = {}) {
      const db = await openDb();
      await seedDemoSamples(db, slug);
      const all = await new Promise((resolve, reject) => {
        const req = db.transaction(STORE).objectStore(STORE).index("slug").getAll(slug);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      const list = all
        .filter((m) => slug !== DEMO_SLUG || matchesDemoVariant(m, demoVariant))
        .filter((m) => !status || m.status === status)
        .sort((a, b) => b.createdAt - a.createdAt)
        .map(({ blob, comments, ...m }) => ({ ...m, ...(slug === DEMO_SLUG ? { demoVariant: demoVariantOf(m) } : {}), ...(m.sample && m.sampleMessageKey && m.message === m.sampleMessageKey ? { message: t(m.sampleMessageKey) } : {}), reactions: m.reactions || (m.hearts ? { [DEFAULT_REACTION]: m.hearts } : {}), mediaUrl: toUrl({ ...m, blob }) }));
      for (const memory of list) if (memory.presentation?.overlayVersion) memory.frameOverlayUrl = await demoFrameAt(memory.presentation.overlayVersion);
      return list;
    },
    async addMemory(slug, memory, blob, { status = "", receipt = false } = {}) {
      // Snapshot before the first await; immutable queued memories take priority over the selector.
      const demoVariant = slug === DEMO_SLUG ? demoVariantOf({ ...memory, demoVariant: memory.demoVariant || memory.variant || currentDemoVariant() }) : null;
      const db = await openDb();
      const id = (crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random().toString(16).slice(2);
      const mode = this.getSettings(slug).autoApprove;
      const auto = !status && (mode === "all" || (mode === "text" && memory.type === "message"));
      const record = { ...memory, id, slug, ...(demoVariant ? { demoVariant } : {}), status: status || (auto ? "approved" : "pending"), hearts: 0, reactions: {}, comments: [], createdAt: Date.now(), blob: blob || null };
      // A response can be lost after the write. A queued retry keeps its first caption and id.
      const saved = await new Promise((resolve, reject) => {
        const transaction = db.transaction(STORE, "readwrite");
        const records = transaction.objectStore(STORE);
        let result = record;
        if (memory.clientId) {
          const request = records.index("slug").getAll(slug);
          request.onsuccess = () => {
            try {
              const existing = request.result.find((m) => m.clientId === memory.clientId);
              if (existing) result = existing;
              else records.add(record);
            } catch (error) {
              // A synchronous quota/storage error in this callback must not become a false local receipt.
              try { transaction.abort(); } catch { /* transaction already ended */ }
              reject(error);
            }
          };
        } else records.add(record);
        transaction.oncomplete = () => resolve(result);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      });
      return receipt ? { id: saved.id, status: saved.status, private: Boolean(saved.private), local: true } : saved.id;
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
    async react(slug, id, emoji = DEFAULT_REACTION) {
      if (!ALL_REACTIONS.includes(emoji)) emoji = DEFAULT_REACTION;
      const mine = readMine(slug);
      const before = mine[id] || null;
      const after = before === emoji ? null : emoji;
      after ? (mine[id] = after) : delete mine[id];
      writeMine(slug, mine);
      const db = await openDb();
      const m = await getRecord(db, id);
      if (!m) return { reactions: {}, hearts: 0, mine: after };
      const reactions = { ...(m.reactions || (m.hearts ? { [DEFAULT_REACTION]: m.hearts } : {})) };
      if (before) reactions[before] = Math.max(0, (reactions[before] || 0) - 1);
      if (after) reactions[after] = (reactions[after] || 0) + 1;
      for (const k of Object.keys(reactions)) if (!reactions[k]) delete reactions[k];
      await tx(db, "readwrite", (os) => os.put({ ...m, reactions, hearts: totalReactions(reactions) }));
      return { reactions, hearts: totalReactions(reactions), mine: after };
    },
    myReaction(slug, id) { return readMine(slug)[id] || null; },
    async listComments(slug, id) {
      const m = await getRecord(await openDb(), id);
      return [...(m?.comments || [])].sort((a, b) => a.createdAt - b.createdAt);
    },
    async addComment(slug, id, { name, text }) {
      const db = await openDb();
      const m = await getRecord(db, id);
      if (!m) return;
      const comment = { id: crypto.randomUUID?.() || String(Date.now()), name, text, createdAt: Date.now() };
      await tx(db, "readwrite", (os) => os.put({ ...m, comments: [...(m.comments || []), comment] }));
      return comment;
    },
    async removeComment(slug, id, commentId) {
      const db = await openDb();
      const m = await getRecord(db, id);
      if (m) await tx(db, "readwrite", (os) => os.put({ ...m, comments: (m.comments || []).filter((c) => c.id !== commentId) }));
    },
    async preload(slug) { const db = await openDb(); await seedDemoSamples(db, slug); },
    async loadEventConfig() { return null; },   // event identity still comes from the bundled config
    async getFrameOverlayInfo(slug) { return slug === DEMO_SLUG ? demoFrameInfo() : null; },
    async getFrameOverlay(slug) { return slug === DEMO_SLUG ? demoFrame() : null; },
    async setFrameOverlay(slug, file) {
      if (slug !== DEMO_SLUG) throw new Error("unsupported");
      await validateFramePng(file);
      return { frameOverlayUrl: await demoFrame(file) };
    },
    async removeFrameOverlay(slug) {
      if (slug !== DEMO_SLUG) throw new Error("unsupported");
      const frames = framesAfterOverlayRemoval(this.getSettings(slug).frames);
      this.setSettings(slug, { frames });
      return { frameOverlayUrl: await demoFrame(null), frameIds: frames };
    },
    async findCode() { return null; },
    getSettings(slug) { return { ...SETTING_DEFAULTS, ...(slug === DEMO_SLUG ? { autoApprove: "all" } : {}), ...lsGet(`kenang-settings-${slug}`, {}) }; },
    setSettings(slug, patch) { localStorage.setItem(`kenang-settings-${slug}`, JSON.stringify({ ...this.getSettings(slug), ...patch })); },
    async removeMemory(slug, id) {
      const db = await openDb();
      await tx(db, "readwrite", (os) => os.delete(id));
      urls.delete(id);
    },
    async removeOwnMemory(slug, id) { return this.removeMemory(slug, id); },
    async editOwnMemory(slug, id, clientId, patch) {
      const db = await openDb();
      const m = await new Promise((resolve, reject) => { const req = db.transaction(STORE).objectStore(STORE).get(id); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
      if (!m || m.slug !== slug) throw new Error("not_found");
      await tx(db, "readwrite", (os) => os.put({ ...m, ...patch }));
      return { ok: true, ...patch };
    }
  };
}

// The legacy Firebase store is only ever part of the old Firebase Hosting build. The edge build (VITE_API=1: one Worker serves the
// app and the API) never carries it, whatever .env holds: no Firebase SDK, no Firebase config and no requests to Firestore or the
// old media Worker. The condition is written with import.meta.env in place (not through a variable), so the build sees a constant
// and drops the Firebase code; vite.config.js also blanks the Firebase variables in that build.
const LEGACY_FIREBASE = !import.meta.env.VITE_API
  && Boolean(import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID && import.meta.env.VITE_MEDIA_UPLOAD_URL);

// The Firebase SDK is large, so it is loaded on first use; this thin wrapper keeps the same interface.
function createLazyFirebaseStore() {
  let real;
  let loaded;
  const load = () => (loaded ||= import("./firebase-store.js").then((m) => (real = m.createFirebaseStore())));
  const call = (name) => async (...args) => (await load())[name](...args);
  return {
    mode: "firebase",
    listMemories: call("listMemories"), addMemory: call("addMemory"), setStatus: call("setStatus"), setStatusMany: call("setStatusMany"),
    removeMemory: call("removeMemory"), react: call("react"), listComments: call("listComments"), addComment: call("addComment"), removeComment: call("removeComment"), preload: call("preload"), whenAuth: call("whenAuth"),
    loadEventConfig: call("loadEventConfig"), findCode: call("findCode"), adminListEvents: call("adminListEvents"), adminLoadSettings: call("adminLoadSettings"), adminSaveEvent: call("adminSaveEvent"), adminDeleteEvent: call("adminDeleteEvent"),
    signIn: call("signIn"), signOut: call("signOut"), setSettings: call("setSettings"),
    get user() { return real?.user ?? null; },
    getSettings: (slug) => (real ? real.getSettings(slug) : { ...SETTING_DEFAULTS }),
    myReaction: (slug, id) => readMine(slug)[id] || null
  };
}

// VITE_API=1 turns on the API backend. An event the API does not know is "not found" there (the fallback is the demo store, which
// answers only /demo). Without the API (the old Firebase Hosting build) the Firebase store serves the legacy events.
let cached;
export function getStore() {
  if (!cached) {
    const demo = createDemoStore();
    let base = demo;
    if (LEGACY_FIREBASE) base = createLazyFirebaseStore();
    cached = createRouterStore({ api: import.meta.env.VITE_API ? createApiStore() : null, fallback: base, demo });
  }
  return cached;
}

/** Whether the couple's page for this event needs a sign-in. The demo store is open on its own phone. */
export function isSecured(slug) {
  const store = getStore();
  return typeof store.isSecured === "function" ? store.isSecured(slug) : store.mode !== "demo";
}
