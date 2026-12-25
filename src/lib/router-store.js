// Picks the backend for each event, so the app can run the new API and the old Firebase store side by side.
//
// The app learns which one an event lives in when it loads the event config: the API is asked first, and an event it does
// not know falls back to the other store. New events exist only in the API, old ones only in Firebase, so there is no flag
// to maintain and the old backend drains on its own as those events expire.
//
//   createRouterStore({ api, fallback })
//     api       the API store (api-store.js)
//     fallback  the Firebase store, or the demo store when Firebase is not configured

const BY_SLUG = ["listMemories", "recentMemories", "addMemory", "setStatus", "setStatusMany", "removeMemory", "removeOwnMemory", "editOwnMemory", "react", "myReaction",
  "listComments", "addComment", "removeComment", "getSettings", "setSettings", "preload", "capacity", "setUploadsOpen", "setFrameOverlay", "removeFrameOverlay", "getFrameOverlay", "getFrameOverlayInfo",
  "quizAnswer", "loadOwnerSettings"];
const STUDIO = ["adminListEvents", "adminLoadSettings", "adminSaveEvent", "adminDeleteEvent"];

/** @param {{ api?: any, fallback: any, demo?: any }} options */
export function createRouterStore({ api, fallback, demo = null }) {
  const backendOf = new Map(); // slug -> "api" | "fallback"
  let current = fallback; // whose sign-in the couple's page is using right now
  const pick = (slug) => (slug === "demo" && demo ? demo : backendOf.get(slug) === "api" ? api : fallback);

  /** @type {Record<string, any>} the per-slug methods are added in the loop below */
  const store = {
    get mode() { return current.mode; },
    get user() { return current.user ?? null; },
    get hasStudio() { return fallback.mode === "firebase"; },
    /** The API store itself, for screens that are not about one event (the couple's account). */
    get account() { return api; },
    supportsPrivateSubmissions: (slug) => ["api", "demo"].includes(pick(slug).mode),
    supportsUploadRecovery: (slug) => ["api", "demo"].includes(pick(slug).mode),
    supportsOwnEdit: (slug) => ["api", "demo"].includes(pick(slug).mode),
    supportsUploadSwitch: (slug) => slug === "demo" || typeof pick(slug).setUploadsOpen === "function",

    async loadEventConfig(slug, opts) {
      if (slug === "demo" && demo) return demo.loadEventConfig(slug, opts);
      try {
        const config = await api?.loadEventConfig(slug, opts);
        if (config) { backendOf.set(slug, "api"); return config; }
      } catch (err) {
        // The API being down must not take the old events down with it.
        console.warn("API unavailable, using the fallback store", err);
      }
      backendOf.set(slug, "fallback");
      return fallback.loadEventConfig(slug);
    },

    async findCode(code) {
      try {
        const slug = await api?.findCode(code);
        if (slug) return slug;
      } catch (err) { console.warn("API unavailable, using the fallback store", err); }
      return fallback.findCode(code);
    },

    /** Whether the couple's page for this event needs a sign-in (the demo store is open on its own phone). */
    isSecured(slug) {
      const b = pick(slug);
      return b.secured ?? b.mode !== "demo";
    },
    /** The email-code sign-in for events in the API, or null when the event signs in some other way. */
    emailCode: (slug) => pick(slug).emailCode ?? null,

    async whenAuth(slug) {
      current = slug ? pick(slug) : fallback;
      return (await current.whenAuth?.()) ?? null;
    },
    signIn: (...args) => current.signIn(...args),
    signOut: (...args) => current.signOut(...args)
  };

  for (const m of BY_SLUG) store[m] = (slug, ...rest) => pick(slug)[m]?.(slug, ...rest);
  for (const m of STUDIO) store[m] = (...args) => fallback[m](...args);
  return store;
}
