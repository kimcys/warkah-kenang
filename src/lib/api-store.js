import { forgetPush } from "./pwa.js";
import { createSettingsQueue } from "./approval-setting.js";
// Store backed by the Warkah Kenang API (api/: a Worker with D1 and R2). Same interface as store.js and firebase-store.js.
//
// It talks to the API on its own origin: the API refuses cross-origin writes and its session cookie is same-origin. In
// production the app is served by the same Worker; in development Vite proxies /api and /media (see vite.config.js).
//
//   guests    GET /api/e/<slug>, GET/POST /api/e/<slug>/memories, PUT .../reaction, GET/POST .../comments, GET /media/...
//   couple    email-code sign-in (/api/auth/otp/*), then /api/events/<id>/memories, /status, DELETE, PATCH settings
//
// `base`, `fetch` and `storage` are injectable so the store can be tested against the real API without a browser.
import { ALL_REACTIONS, DEFAULT_REACTION } from "./reactions.js";
import { canonicalFrame, canonicalType } from "./memory-presentation.js";

const SETTING_DEFAULTS = { autoApprove: "off", thanks: "", quiz: [] };
const SETTING_KEYS = ["autoApprove", "thanks", "quiz", "prompts", "frames", "wall"];
const PAGE = 100;
const MAX_PAGES = 20; // 2000 memories; the wall shows the newest first

const enc = encodeURIComponent;

function browserStorage() {
  return {
    getItem: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
    setItem: (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
    removeItem: (k) => { try { localStorage.removeItem(k); } catch { /* private mode */ } }
  };
}

/**
 * @param {object} [options]
 * @param {string} [options.base] origin prefix for every request; "" (the default) means the page's own origin
 * @param {typeof fetch} [options.fetch]
 * @param {{ getItem(k: string): string | null, setItem(k: string, v: string): void, removeItem(k: string): void }} [options.storage] localStorage by default
 */
export function createApiStore({ base = "", fetch: fetchImpl, storage } = {}) {
  const send = fetchImpl || ((...args) => fetch(...args));
  const ls = storage || browserStorage();
  const queueSettings = createSettingsQueue();
  const settings = new Map(); // slug -> { autoApprove, thanks, quiz }, taken from the event config
  const removedSlugs = new Set(); // events whose data the daily cleanup has removed (the API answers 404 "removed")
  const eventIds = new Map(); // slug -> event id, for events the signed-in user owns
  let user = null, lastWeddings = null, pushKey = null;

  const lsGet = (key, fallback) => { try { return JSON.parse(ls.getItem(key)) ?? fallback; } catch { return fallback; } };
  const lsSet = (key, value) => ls.setItem(key, JSON.stringify(value));
  const deviceId = () => {
    let id = lsGet("kenang-device", null); // same key as the Firebase store, so a phone keeps its identity across backends
    if (!id) { id = crypto.randomUUID(); lsSet("kenang-device", id); }
    return id;
  };
  const readMine = (slug) => lsGet(`kenang-react-${slug}`, {});
  const writeMine = (slug, map) => lsSet(`kenang-react-${slug}`, map);

  /** JSON in, JSON out. Failures throw an Error carrying `.status` and `.code` (the screens read `.status`). */
  async function api(path, { method = "GET", json, form, fresh = false } = {}) {
    const init = { method, credentials: "same-origin", headers: {} };
    if (fresh) init.cache = "no-store"; // skip the browser's short cache of public pages (the couple's dashboard must see its own changes)
    if (json !== undefined) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(json); }
    if (form) init.body = form; // the browser sets the multipart boundary itself
    const timed = method === "POST" && path.endsWith("/memories");
    const controller = timed ? new AbortController() : null;
    if (controller) init.signal = controller.signal;
    const timer = controller ? setTimeout(() => controller.abort(), 120000) : null;
    let res, body;
    try {
      res = await send(`${base}${path}`, init);
      body = (res.headers.get("content-type") || "").includes("application/json") ? await res.json() : null;
    } finally { if (timer) clearTimeout(timer); }
    if (!res.ok) throw Object.assign(new Error(body?.error || `http_${res.status}`), { status: res.status, code: body?.error || `http_${res.status}`, retryAfterMs: Number(res.headers.get("retry-after")) * 1000 });
    // A static host answering an unknown path with index.html is "no API here", not data.
    if (body === null) throw Object.assign(new Error("not_json"), { status: res.status, code: "not_json" });
    return body;
  }

  /** Cover photo addresses come from the API relative to the site; the app may be served from elsewhere in development. */
  const withCover = (e) => (e ? { ...e, ...(e.coverUrl ? { coverUrl: `${base}${e.coverUrl}` } : {}), ...(e.frameOverlayUrl ? { frameOverlayUrl: `${base}${e.frameOverlayUrl}` } : {}) } : e);

  const toMemory = (slug) => (m) => ({ ...m, slug, ...(m.frameOverlayUrl ? { frameOverlayUrl: `${base}${m.frameOverlayUrl}` } : {}), mediaUrl: m.mediaUrl ? `${base}${m.mediaUrl}` : "" });

  async function pageAll(path) {
    const out = [];
    let cursor = "";
    for (let i = 0; i < MAX_PAGES; i++) {
      const sep = path.includes("?") ? "&" : "?";
      const page = await api(`${path}${sep}limit=${PAGE}${cursor ? `&cursor=${enc(cursor)}` : ""}`);
      out.push(...page.memories);
      if (!page.nextCursor) break;
      cursor = page.nextCursor;
    }
    return out;
  }

  /** The id of an event the signed-in user owns. Anyone else gets a 404, like the API gives. */
  async function ownerEventId(slug) {
    if (!eventIds.has(slug)) {
      const { weddings } = await api("/api/weddings");
      for (const w of weddings) for (const e of w.events || []) eventIds.set(e.slug, e.id);
    }
    const id = eventIds.get(slug);
    if (!id) throw Object.assign(new Error("not_owner"), { status: 404, code: "not_owner" });
    return id;
  }

  return {
    mode: "api",
    secured: true, // the couple's page needs a sign-in
    hasStudio: false, // events are created by the couple, not in Studio

    /* ----- couple sign-in: a code sent by email ----- */
    emailCode: {
      request: (email) => api("/api/auth/otp/request", { method: "POST", json: { email } }),
      async verify(email, code, authenticator) {
        user = (await api("/api/auth/otp/verify", { method: "POST", json: { email, code, authenticator } })).user;
        eventIds.clear();
        return user;
      }
    },
    /* ----- couple sign-in: Continue with Google (the Worker runs it: /api/auth/google/*) ----- */
    google: {
      /** Whether the button can be offered: hidden until the Google client is configured on the Worker. */
      available: () => api("/api/auth/options").then((r) => r.google === true, () => false),
      /** Leaves the site for Google; Google brings the browser back to `next`, signed in (or with ?google=<reason>). */
      start(next = location.pathname + location.search) { location.assign(`/api/auth/google/start?next=${encodeURIComponent(next)}`); }
    },
    async whenAuth() {
      try { user = (await api("/api/auth/me")).user; } catch (err) {
        if (err.status !== 401 && err.code !== "not_json") throw err;
        user = null;
      }
      return user;
    },
    get user() { return user; },
    async signIn() { throw new Error("Sign in with an emailed code: use emailCode.request and emailCode.verify."); },
    endSession: (id) => api(`/api/auth/sessions/${enc(id)}`, { method: "DELETE" }),
    security() { return api("/api/auth/security"); },
    /** This device's notifications (src/lib/pwa.js). */
    push: {
      key: async () => (pushKey ??= (await api("/api/push/key")).key), // null until the server has its keys
      save: (body) => api("/api/push/subscriptions", { method: "POST", json: body }),
      remove: (endpoint) => api("/api/push/subscriptions", { method: "DELETE", json: { endpoint } })
    },
    async signOutAll() {
      await api("/api/auth/logout-all", { method: "POST", json: {} });
      await forgetPush();
      user = null;
    },
    async signOut() {
      await api("/api/auth/logout", { method: "POST", json: {} }).catch(() => {});
      await forgetPush();
      user = null;
      eventIds.clear();
    },

    /* ----- the couple's weddings and events (the create-wedding screen) ----- */
    async listWeddings() { const list = (await api("/api/weddings")).weddings.map((w) => ({ ...w, events: (w.events || []).map(withCover) })); lastWeddings = list; return list; },
    /** The last list the API returned in this visit, so the next page can draw its menu before asking again. */
    get lastWeddings() { return lastWeddings; },
    async createWedding(body) { return (await api("/api/weddings", { method: "POST", json: body })).wedding; },
    async createEvent(weddingId, body) {
      const event = (await api(`/api/weddings/${enc(weddingId)}/events`, { method: "POST", json: body })).event;
      eventIds.clear(); // the new event must be found the next time this user opens its dashboard
      return event;
    },

    /* ----- upgrading: what can be bought, paying, and coming back from the payment page ----- */
    updateWedding: async (weddingId, body) => (await api(`/api/weddings/${enc(weddingId)}`, { method: "PATCH", json: body })).wedding,
    updateEvent: async (eventId, body) => withCover((await api(`/api/events/${enc(eventId)}`, { method: "PATCH", json: body })).event),
    /** `blob` is the cropped image. Returns the event with its new coverUrl. */
    async setCover(eventId, blob) {
      const form = new FormData();
      form.set("file", blob, "cover.jpg");
      return withCover((await api(`/api/events/${enc(eventId)}/cover`, { method: "PUT", form })).event);
    },
    /** The couple's own camera frame: a transparent PNG, 4:5. Returns the event with its new frameOverlayUrl. */
    async setFrameOverlay(slug, file) {
      const form = new FormData();
      form.set("file", file, "frame.png");
      return withCover((await api(`/api/events/${await ownerEventId(slug)}/frame-overlay`, { method: "PUT", form })).event);
    },
    async removeFrameOverlay(slug) { return withCover((await api(`/api/events/${await ownerEventId(slug)}/frame-overlay`, { method: "DELETE" })).event); },
    removeCover: async (eventId) => withCover((await api(`/api/events/${enc(eventId)}/cover`, { method: "DELETE" })).event),
    deleteEvent: (eventId) => api(`/api/events/${enc(eventId)}`, { method: "DELETE" }),
    loadHub: async (slug) => { try { return await api(`/api/w/${enc(slug)}`); } catch (e) { if (e.status === 404) return null; throw e; } },
    getBilling: (weddingId) => api(`/api/billing/weddings/${enc(weddingId)}`),
    /** Starts (or reuses) the unpaid checkout for a package. The result's `checkoutUrl` is where to send the couple. */
    startCheckout: (weddingId, pkg) => api("/api/billing/checkout", { method: "POST", json: { weddingId, package: pkg } }),
    /** Tells Warkah staff that this couple just asked to upgrade. Never blocks or fails the screen. */
    requestUpgrade: (weddingId, pkg) => api("/api/billing/upgrade-request", { method: "POST", json: { weddingId, package: pkg } }).catch(() => null),
    getOrder: (orderId) => api(`/api/billing/orders/${enc(orderId)}`),
    refreshOrder: (orderId) => api(`/api/billing/orders/${enc(orderId)}/refresh`, {method:"POST"}),

    /* ----- staff tools (admin accounts only) ----- */
    adminSearch: async (q) => (await api(`/api/admin/weddings?q=${enc(q)}`)).weddings,
    adminGrant: (weddingId, body) => api(`/api/admin/weddings/${enc(weddingId)}/grant`, { method: "POST", json: body }),

    /* ----- event config, settings, codes ----- */
    async loadEventConfig(slug, { fresh = false } = {}) {
      let event;
      try { event = (await api(`/api/e/${enc(slug)}`, { fresh })).event; } catch (err) {
        if (err.status === 404 && err.code === "removed") removedSlugs.add(slug); // its data was deleted 60 days after the event: say so, not "not found"
        if (err.status === 404 || err.code === "not_json") return null;
        throw err;
      }
      settings.set(slug, { autoApprove: event.autoApprove, thanks: event.thanks, quiz: event.quiz });
      return withCover(event);
    },
    async findCode(code) {
      try { return (await api(`/api/codes/${enc(code)}`)).slug; } catch (err) {
        if (err.status === 404 || err.code === "not_json") return null;
        throw err;
      }
    },
    preload() { /* settings arrive with the event config */ },
    /** The guest's pick in the quiz, graded by the server: { right, answer, note }. The answers never come with the questions. */
    quizAnswer: async (slug, index, choice) => api(`/api/e/${enc(slug)}/quiz/${index}/answer`, { method: "POST", json: { choice } }),
    /** The couple's own settings, with the quiz's answers (the guest config leaves them out), for the dashboard's quiz editor. */
    async loadOwnerSettings(slug) {
      const { event } = await api(`/api/events/${await ownerEventId(slug)}`);
      const own = event?.settings || {};
      settings.set(slug, { ...this.getSettings(slug), ...(Array.isArray(own.quiz) ? { quiz: own.quiz } : {}) });
      return this.getSettings(slug);
    },
    /** True when the last load of this event found that its data has been removed (wasRemoved is only offered by the edge API). */
    wasRemoved: (slug) => removedSlugs.has(slug),
    getSettings: (slug) => ({ ...SETTING_DEFAULTS, ...(settings.get(slug) || {}) }),
    async setSettings(slug, patch) {
      const body = Object.fromEntries(Object.entries(patch).filter(([k]) => SETTING_KEYS.includes(k)));
      return queueSettings(slug, async () => {
        await api(`/api/events/${await ownerEventId(slug)}`, { method: "PATCH", json: { settings: body } });
        settings.set(slug, { ...this.getSettings(slug), ...body });
      });
    },

    /* ----- room left, and the couple's switch for new uploads ----- */
    /** { open, photoCap, photosLeft }: photosLeft is null when the package has no cap. */
    capacity: (slug) => api(`/api/e/${enc(slug)}/capacity`),
    async setUploadsOpen(slug, open) {
      await api(`/api/events/${await ownerEventId(slug)}`, { method: "PATCH", json: { acceptingUploads: Boolean(open) } });
    },

    /* ----- memories ----- */
    // "approved" is what guests see (public, cached at the edge). Anything else is the couple's view and needs a sign-in.
    async listMemories(slug, { status } = {}) {
      const list = status === "approved"
        ? await pageAll(`/api/e/${enc(slug)}/memories`)
        : await pageAll(`/api/events/${await ownerEventId(slug)}/memories${status ? `?status=${enc(status)}` : ""}`);
      return list.map(toMemory(slug));
    },

    /** Only the newest memories on the wall (one small request), for checking whether anything arrived since the wall was drawn. */
    async recentMemories(slug, limit = 30) {
      const page = await api(`/api/e/${enc(slug)}/memories?limit=${limit}`);
      return page.memories.map(toMemory(slug));
    },

    async addMemory(slug, memory, blob, { status = "", receipt = false } = {}) {
      const form = new FormData();
      form.set("type", canonicalType(memory.type));
      for (const k of ["name", "message", "frame", "prompt"]) if (memory[k]) form.set(k, String(k === "frame" && ["photo", "strip", "video", "boomerang"].includes(canonicalType(memory.type)) ? canonicalFrame(memory[k]) : memory[k]));
      if (memory.presentation) form.set("presentation", JSON.stringify(memory.presentation));
      if (memory.captions) form.set("captions", String(memory.captions).slice(0, 600));
      if (memory.private) form.set("private", "1");
      // Made up once per send by the screen. If the answer is lost and the guest sends again, the server hands back the first copy.
      if (memory.clientId) form.set("clientId", memory.clientId);
      // What the guest agreed to (the wording version); the server adds the time it arrived.
      if (memory.consent?.version) form.set("consentVersion", memory.consent.version);
      if (blob) form.set("file", blob, blob.name || memory.type);
      // The couple's own photos (status given) go through the owner route and arrive approved.
      const path = status ? `/api/events/${await ownerEventId(slug)}/memories` : `/api/e/${enc(slug)}/memories`;
      const result = await api(path, { method: "POST", form });
      const saved = result.memory;
      return receipt ? { id: saved.id, status: saved.status, private: saved.private, ...(result.eventClosed ? { eventClosed: true } : {}) } : saved.id;
    },

    async setStatus(slug, id, status) { await this.setStatusMany(slug, [id], status); },
    async setStatusMany(slug, ids, status) {
      const eventId = await ownerEventId(slug);
      for (let i = 0; i < ids.length; i += 200) {
        await api(`/api/events/${eventId}/memories/status`, { method: "POST", json: { ids: ids.slice(i, i + 200), status } });
      }
    },
    async removeMemory(slug, id) { await api(`/api/events/${await ownerEventId(slug)}/memories/${enc(id)}`, { method: "DELETE" }); },
    /** A guest's own memory: the clientId of that send proves it is theirs. */
    async removeOwnMemory(slug, id, clientId) { await api(`/api/e/${enc(slug)}/memories/${enc(id)}`, { method: "DELETE", json: { clientId } }); },
    async editOwnMemory(slug, id, clientId, patch) { return api(`/api/e/${enc(slug)}/memories/${enc(id)}`, { method: "PATCH", json: { clientId, ...patch } }); },

    /* ----- reactions: one per device (tapping the same one again takes it back) ----- */
    async react(slug, id, emoji = DEFAULT_REACTION) {
      if (!ALL_REACTIONS.includes(emoji)) emoji = DEFAULT_REACTION;
      const mine = readMine(slug);
      const after = mine[id] === emoji ? null : emoji;
      const res = await api(`/api/e/${enc(slug)}/memories/${enc(id)}/reaction`, { method: "PUT", json: { deviceId: deviceId(), emoji: after } });
      after ? (mine[id] = after) : delete mine[id];
      writeMine(slug, mine);
      return { reactions: res.reactions, hearts: res.hearts, mine: after };
    },
    myReaction: (slug, id) => readMine(slug)[id] || null,

    /* ----- comments on an approved memory ----- */
    async listComments(slug, id) { return (await api(`/api/e/${enc(slug)}/memories/${enc(id)}/comments`)).comments; },
    async addComment(slug, id, { name, text, clientId = undefined }) { // clientId is optional
      return (await api(`/api/e/${enc(slug)}/memories/${enc(id)}/comments`, { method: "POST", json: { name, text, ...(clientId ? { clientId } : {}) } })).comment;
    },
    async removeComment(slug, id, commentId) {
      await api(`/api/events/${await ownerEventId(slug)}/comments/${enc(commentId)}`, { method: "DELETE" });
    }
  };
}
