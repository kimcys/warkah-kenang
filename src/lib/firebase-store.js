// Firebase-backed store (Firestore + object storage). Switched on by filling the VITE_FIREBASE_* values in .env
// (copy .env.example). Until then the app runs on the demo store.
//
// Layout (all under the shared warkah-kad project):
//   events/<slug>/memories/<id>   { type, name, message, frame, status, createdAt, mediaPath }
// Guests may only CREATE a memory with status "pending"; only the couple (signed in, listed in events/<slug>.owners)
// can read pending items, change status, or delete. Everyone can read status == "approved" (the wall).
// See firestore.rules and docs/STORAGE.md.
const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID
};

export const firebaseConfigured = () => Boolean(config.apiKey && config.projectId && env.VITE_MEDIA_UPLOAD_URL);

export function createFirebaseStore() {
  // Implemented once the media storage is chosen (Cloudflare R2 Worker vs Firebase Storage; docs/STORAGE.md).
  // Keeping the stub explicit so nothing silently falls back to local-only in production.
  const notReady = () => { throw new Error("Firebase store is not wired yet: see docs/STORAGE.md"); };
  return { mode: "firebase", config, listMemories: notReady, addMemory: notReady, setStatus: notReady, removeMemory: notReady };
}
