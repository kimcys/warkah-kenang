// Firebase-backed store: Firestore documents + media in Cloudflare R2 through the upload Worker (workers/media).
// Switched on when the VITE_FIREBASE_* values and VITE_MEDIA_UPLOAD_URL are set in .env (copy .env.example).
//
//   events/<slug>                      { owners: ["couple@email"] }       (created by hand / by Warkah, see README)
//   events/<slug>/memories/<id>        { type, name, message, frame, prompt, mediaPath, status, createdAt, expireAt }
//   events/<slug>/memories/<id>/hearts/<deviceId>   { at }                (one heart per device)
//   events/<slug>/settings/main        { autoApprove, thanks }
//   events/<slug>/settings/event       public event config (names, date, theme, package, expiresAt), written by a Warkah admin
//   codes/<code>                       { slug }   event code / hashtag lookup for /join
//
// Guests may only CREATE a memory with status "pending"; only the couple (signed in, listed in owners) reads pending
// items, changes status or deletes. Everyone reads status == "approved". See firestore.rules and docs/STORAGE.md.
import { initializeApp } from "firebase/app";
import { getEvent } from "./events.js";
import { expiresAt } from "./expiry.js";
import {
  getFirestore, collection, doc, getDocs, getDoc, setDoc, updateDoc, deleteDoc, deleteField, query, where,
  writeBatch, serverTimestamp, getCountFromServer, Timestamp
} from "firebase/firestore";
import { getAuth, signInWithPopup, GoogleAuthProvider, signOut } from "firebase/auth";

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID
};
// Every document carries `expireAt`: Firestore deletes it by itself (TTL policy) and the rules refuse writes after it.
// The demo never expires for real, so its documents just get 90 days from each write.
const expireAtFor = (slug) => Timestamp.fromMillis(expiresAt(getEvent(slug) || {}) ?? Date.now() + 90 * 24 * 60 * 60 * 1000);
const MEDIA = (env.VITE_MEDIA_UPLOAD_URL || "").replace(/\/$/, "");

const SETTING_DEFAULTS = { autoApprove: "off", thanks: "" };
const lsGet = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const lsSet = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } };

function extensionFor(blob) {
  const t = blob.type || "";
  if (t.startsWith("image/")) return "jpg";
  if (t.includes("webm")) return "webm";
  if (t.includes("ogg")) return "ogg";
  if (t.startsWith("video/")) return "mp4";   // webm handled above
  return "m4a";
}

export function createFirebaseStore() {
  const app = initializeApp(config);
  const db = getFirestore(app);
  const auth = getAuth(app);
  const settingsCache = new Map();
  const memories = (slug) => collection(db, "events", slug, "memories");
  const mediaUrl = (path) => (path ? `${MEDIA}/m/${path.replace(/^events\//, "")}` : "");
  const deviceId = () => {
    let id = lsGet("kenang-device", null);
    if (!id) { id = crypto.randomUUID(); lsSet("kenang-device", id); }
    return id;
  };
  const heartCount = async (slug, id) => (await getCountFromServer(collection(db, "events", slug, "memories", id, "hearts"))).data().count;


  return {
    mode: "firebase",
    config,
    /* ----- couple sign-in ----- */
    whenAuth: async () => { await auth.authStateReady(); return auth.currentUser; },
    get user() { return auth.currentUser; },
    signIn: () => signInWithPopup(auth, new GoogleAuthProvider()),
    signOut: () => signOut(auth),

    async listMemories(slug, { status } = {}) {
      const snap = await getDocs(status ? query(memories(slug), where("status", "==", status)) : memories(slug));
      const list = snap.docs.map((d) => {
        const m = d.data();
        return { ...m, id: d.id, slug, createdAt: m.createdAt?.toMillis?.() ?? Date.now(), mediaUrl: mediaUrl(m.mediaPath) };
      }).sort((a, b) => b.createdAt - a.createdAt);
      await Promise.all(list.filter((m) => m.status === "approved").map(async (m) => { m.hearts = await heartCount(slug, m.id).catch(() => 0); }));
      return list;
    },

    async addMemory(slug, memory, blob, { status } = {}) {
      const id = crypto.randomUUID();
      let mediaPath;
      if (blob) {
        const res = await fetch(`${MEDIA}/upload/${slug}/${id}.${extensionFor(blob)}`, { method: "PUT", headers: { "Content-Type": blob.type || "application/octet-stream" }, body: blob });
        if (!res.ok) throw Object.assign(new Error(`upload failed (${res.status})`), { status: res.status });
        mediaPath = (await res.json()).path;
      }
      // written messages are approved on arrival when the couple turned auto-approve on (the rules re-check this)
      const auto = !status && memory.type === "message" && this.getSettings(slug).autoApprove === "text";
      const data = { type: memory.type, name: memory.name || "", message: memory.message || "", frame: memory.frame || "", prompt: memory.prompt || "", status: status || (auto ? "approved" : "pending"), createdAt: serverTimestamp(), expireAt: expireAtFor(slug) };
      if (mediaPath) data.mediaPath = mediaPath;
      if (memory.source) data.source = memory.source;
      await setDoc(doc(memories(slug), id), data);
      return id;
    },

    async setStatus(slug, id, status) { await this.setStatusMany(slug, [id], status); },
    async setStatusMany(slug, ids, status) {
      for (let i = 0; i < ids.length; i += 400) {
        const batch = writeBatch(db);
        ids.slice(i, i + 400).forEach((id) => batch.update(doc(memories(slug), id), { status }));
        await batch.commit();
      }
    },
    async removeMemory(slug, id) { await deleteDoc(doc(memories(slug), id)); },

    /* ----- hearts: one per device ----- */
    async react(slug, id) {
      const key = `kenang-liked-${slug}`;
      const liked = new Set(lsGet(key, []));
      const on = !liked.has(id);
      const ref = doc(db, "events", slug, "memories", id, "hearts", deviceId());
      if (on) await setDoc(ref, { at: serverTimestamp(), expireAt: expireAtFor(slug) }); else await deleteDoc(ref);
      on ? liked.add(id) : liked.delete(id);
      lsSet(key, [...liked]);
      return { hearts: await heartCount(slug, id), liked: on };
    },
    isLiked: (slug, id) => lsGet(`kenang-liked-${slug}`, []).includes(id),

    /* ----- event setup: public config by slug, code lookup, Warkah-admin list / save ----- */
    async loadEventConfig(slug) {
      const snap = await getDoc(doc(db, "events", slug, "settings", "event"));
      return snap.exists() ? snap.data() : null;
    },
    async findCode(code) {
      const snap = await getDoc(doc(db, "codes", code));
      return snap.exists() ? snap.data().slug : null;
    },
    // listing events is admin-only in the rules, so a refused read doubles as the "are you an admin?" check
    async adminListEvents() {
      const snap = await getDocs(collection(db, "events"));
      const out = [];
      for (const d of snap.docs) {
        const cfg = await getDoc(doc(db, "events", d.id, "settings", "event"));
        out.push({ slug: d.id, owners: d.data().owners || [], config: cfg.exists() ? cfg.data() : null });
      }
      return out.sort((a, b) => String(b.config?.date).localeCompare(String(a.config?.date)));
    },
    async adminSaveEvent({ slug, config, owners, codes }) {
      const batch = writeBatch(db);
      batch.set(doc(db, "events", slug), { owners, updatedAt: serverTimestamp() }, { merge: true });
      batch.set(doc(db, "events", slug, "settings", "event"), JSON.parse(JSON.stringify({ ...config, slug })));
      for (const code of codes) batch.set(doc(db, "codes", code), { slug });
      await batch.commit();
    },

    // Removes an event's documents (memories, settings, code lookups, the event doc). Hearts go by their own TTL and the
    // media files by the Worker's daily cleanup (an unknown event's files are deleted after a week).
    async adminDeleteEvent(slug) {
      const cfg = await this.loadEventConfig(slug);
      const mem = await getDocs(memories(slug));
      for (let i = 0; i < mem.docs.length; i += 400) {
        const batch = writeBatch(db);
        mem.docs.slice(i, i + 400).forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
      const batch = writeBatch(db);
      batch.delete(doc(db, "events", slug, "settings", "event"));
      batch.delete(doc(db, "events", slug, "settings", "main"));
      for (const c of [cfg?.eventCode, cfg?.hashtag]) {
        const key = String(c || "").trim().replace(/^#/, "").toLowerCase();
        if (key) batch.delete(doc(db, "codes", key));
      }
      batch.delete(doc(db, "events", slug));
      await batch.commit();
    },

    /* ----- settings: read once on load (preload), written by the couple ----- */
    async preload(slug) {
      try {
        const snap = await getDoc(doc(db, "events", slug, "settings", "main"));
        settingsCache.set(slug, { ...SETTING_DEFAULTS, ...(snap.exists() ? snap.data() : {}) });
      } catch { /* settings are optional */ }
    },
    getSettings: (slug) => ({ ...SETTING_DEFAULTS, ...(settingsCache.get(slug) || {}) }),
    setSettings(slug, patch) {
      const next = { ...this.getSettings(slug), ...patch };
      settingsCache.set(slug, next);
      return setDoc(doc(db, "events", slug, "settings", "main"), next);
    }
  };
}
