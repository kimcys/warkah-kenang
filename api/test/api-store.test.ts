import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { GUEST_RATE } from "../src/routes/memories";
import { createApiStore } from "../../src/lib/api-store.js";
import { grantPackage } from "../src/lib/entitlements";
import { harness, jpeg, uniq } from "./helpers";

type H = ReturnType<typeof harness>;
const BASE = "https://kenang.test";

/** A phone: its own cookie jar and localStorage, talking to the real API app. */
function phone(h: H) {
  let cookie = "";
  const data = new Map<string, string>();
  const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
  const fetchShim = async (url: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers);
    headers.set("cf-connecting-ip", h.ip);
    if (cookie) headers.set("Cookie", cookie);
    const res = await h.app.request(url, { ...init, headers }, env);
    const set = res.headers.get("set-cookie");
    if (set) cookie = set.split(";")[0].endsWith("=") ? "" : set.split(";")[0];
    return res;
  };
  return { store: createApiStore({ base: BASE, fetch: fetchShim as unknown as typeof fetch, storage }), storage };
}

async function signInStore(h: H, store: ReturnType<typeof phone>["store"], email = `st-${uniq()}@example.com`) {
  await store.emailCode.request(email);
  const code = h.sent[h.sent.length - 1].text.match(/\d{6}/)![0];
  return store.emailCode.verify(email, code);
}

/** A wedding with one event, created straight through the API, plus the couple's email so a test can sign in as them. */
async function setup(h: H, pkg: "preview" | "foto" = "foto", settings: object = {}) {
  const cookie = await h.signIn(`own-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" }, cookie));
  if (pkg !== "preview") await grantPackage(env.DB, wedding.id, pkg, h.clock.now);
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  if (Object.keys(settings).length) await h.call("PATCH", `/api/events/${event.id}`, { settings }, cookie);
  const email = (await h.json(await h.call("GET", "/api/auth/me", undefined, cookie))).user.email as string;
  return { event, email };
}

const blob = () => new Blob([jpeg(80)], { type: "image/jpeg" });

describe("event config and codes", () => {
  it("loads an event, keeps its settings for the page, and returns null for an unknown slug", async () => {
    const h = harness();
    const { event: ev } = await setup(h, "foto", { autoApprove: "text", thanks: "Terima kasih semua" });
    const { store } = phone(h);
    const config = await store.loadEventConfig(ev.slug);
    expect(config).toMatchObject({ slug: ev.slug, couple: { first: "Aiman", second: "Alyana" }, package: "foto", dateLabel: "15.01.2027" });
    expect(store.getSettings(ev.slug)).toMatchObject({ autoApprove: "text", thanks: "Terima kasih semua" });
    expect(await store.loadEventConfig("no-such-event")).toBeNull();
  });

  it("finds an event by its code, ignoring case and a leading #", async () => {
    const h = harness();
    const { event: ev } = await setup(h);
    const { store } = phone(h);
    expect(await store.findCode(`#${ev.eventCode.toLowerCase()}`)).toBe(ev.slug);
    expect(await store.findCode("ZZZZZZ")).toBeNull();
  });
});

describe("a guest", () => {
  it("sends a photo, which stays hidden until the couple approves it, then appears with a working link", async () => {
    const h = harness();
    const { event: ev, email } = await setup(h);
    const guest = phone(h).store;
    const id = await guest.addMemory(ev.slug, { type: "photo", name: "Siti", message: "Tahniah!", frame: "polaroid", prompt: "Nasihat" }, blob());
    expect(id).toMatch(/^[0-9a-f-]{36}$/);
    expect(await guest.listMemories(ev.slug, { status: "approved" })).toEqual([]);

    const couple = phone(h);
    await couple.store.emailCode.request(email);
    await couple.store.emailCode.verify(email, h.sent[h.sent.length - 1].text.match(/\d{6}/)![0]);
    const all = await couple.store.listMemories(ev.slug);
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ id, type: "photo", name: "Siti", message: "Tahniah!", status: "pending", slug: ev.slug });
    await couple.store.setStatus(ev.slug, id, "approved");

    const seen = await guest.listMemories(ev.slug, { status: "approved" });
    expect(seen.map((m: any) => m.id)).toEqual([id]);
    expect(seen[0].mediaUrl).toBe(`${BASE}/media/${ev.slug}/${id}`);
    const file = await h.app.request(seen[0].mediaUrl, {}, env);
    expect(file.status).toBe(200);
    expect(file.headers.get("content-type")).toBe("image/jpeg");
  });

  it("is approved on arrival when the couple turned auto-approve on, and can send a written message", async () => {
    const h = harness();
    const { event: ev } = await setup(h, "foto", { autoApprove: "all" });
    const guest = phone(h).store;
    await guest.loadEventConfig(ev.slug);
    await guest.addMemory(ev.slug, { type: "message", name: "Ali", message: "Semoga bahagia", frame: "gold" });
    const list = await guest.listMemories(ev.slug, { status: "approved" });
    expect(list[0]).toMatchObject({ type: "message", message: "Semoga bahagia", frame: "gold", mediaUrl: "" });
  });

  it("reacts the way the app expects: add, switch to another, tap the same again to remove", async () => {
    const h = harness();
    const { event: ev } = await setup(h, "foto", { autoApprove: "all" });
    const { store, storage } = phone(h);
    const id = await store.addMemory(ev.slug, { type: "message", message: "hi" });
    expect(await store.react(ev.slug, id, "❤️")).toEqual({ reactions: { "❤️": 1 }, hearts: 1, mine: "❤️" });
    expect(store.myReaction(ev.slug, id)).toBe("❤️");
    expect(await store.react(ev.slug, id, "🔥")).toEqual({ reactions: { "🔥": 1 }, hearts: 1, mine: "🔥" });
    expect(await store.react(ev.slug, id, "🔥")).toEqual({ reactions: {}, hearts: 0, mine: null });
    expect(store.myReaction(ev.slug, id)).toBeNull();
    expect(await store.react(ev.slug, id, "👍")).toMatchObject({ mine: "❤️" }); // an unknown emoji counts as the default heart
    expect(storage.getItem("kenang-device")).toMatch(/^"[0-9a-f-]{36}"$/);

    const another = phone(h).store;
    await another.react(ev.slug, id, "😍");
    const list = await store.listMemories(ev.slug, { status: "approved" });
    expect(list[0]).toMatchObject({ hearts: 2, reactions: { "❤️": 1, "😍": 1 } });
  });

  it("comments, and only the couple can remove one", async () => {
    const h = harness();
    const { event: ev, email } = await setup(h, "foto", { autoApprove: "all" });
    const guest = phone(h).store;
    const id = await guest.addMemory(ev.slug, { type: "message", message: "hi" });
    const comment = await guest.addComment(ev.slug, id, { name: "Ali", text: "Cantik!" });
    expect(comment).toMatchObject({ name: "Ali", text: "Cantik!" });
    expect((await guest.listComments(ev.slug, id)).map((c: any) => c.text)).toEqual(["Cantik!"]);
    await expect(guest.removeComment(ev.slug, id, comment.id)).rejects.toMatchObject({ status: 401 });

    const couple = phone(h).store;
    await couple.emailCode.request(email);
    await couple.emailCode.verify(email, h.sent[h.sent.length - 1].text.match(/\d{6}/)![0]);
    await couple.removeComment(ev.slug, id, comment.id);
    expect(await guest.listComments(ev.slug, id)).toEqual([]);
  });

  it("gets an Error with the HTTP status the screens read", async () => {
    const h = harness();
    const { event: ev } = await setup(h, "preview");
    const guest = phone(h).store;
    await expect(guest.addMemory(ev.slug, { type: "photo" }, new Blob([new Uint8Array(40)], { type: "image/jpeg" }))).rejects.toMatchObject({ status: 415, code: "unsupported_media" });
    await expect(guest.addMemory(ev.slug, { type: "video" }, new Blob([new Uint8Array(40)], { type: "video/mp4" }))).rejects.toMatchObject({ status: 415, code: "unsupported_media" });
    await expect(guest.addMemory("no-such-event", { type: "message", message: "x" })).rejects.toMatchObject({ status: 404 });
  });

  it("is told to slow down with a 429, which the upload screen turns into its 'too many at once' message", async () => {
    const h = harness();
    const { event: ev } = await setup(h, "foto");
    const guest = phone(h).store;
    let status = 0;
    for (let i = 0; i <= GUEST_RATE.uploadIp && status !== 429; i++) {
      try { await guest.addMemory(ev.slug, { type: "message", message: `m${i}` }); } catch (err: any) { status = err.status; }
    }
    expect(status).toBe(429);
  }, 30_000);   // 301 uploads through the real API: about 0.5 s here, but past 5 s on a busy CI runner
});

describe("the couple", () => {
  it("closes and reopens uploads from the dashboard; a stranger cannot", async () => {
    const h = harness();
    const { event: ev, email } = await setup(h);
    const guest = phone(h).store;
    const couple = phone(h).store;
    await signInStore(h, couple, email);
    await couple.setUploadsOpen(ev.slug, false);
    expect((await guest.loadEventConfig(ev.slug)).uploadsOpen).toBe(false);
    expect(await guest.capacity(ev.slug)).toMatchObject({ open: false });
    await expect(guest.addMemory(ev.slug, { type: "message", message: "x" })).rejects.toMatchObject({ code: "uploads_closed" });
    await couple.setUploadsOpen(ev.slug, true);
    expect(await guest.capacity(ev.slug)).toMatchObject({ open: true });
    await guest.addMemory(ev.slug, { type: "message", message: "x" });
    const stranger = phone(h).store;
    await signInStore(h, stranger);
    await expect(stranger.setUploadsOpen(ev.slug, false)).rejects.toBeTruthy();
  });

  it("signs in with an emailed code, and out again", async () => {
    const h = harness();
    const { store } = phone(h);
    expect(await store.whenAuth()).toBeNull();
    const user = await signInStore(h, store, `couple-${uniq()}@example.com`);
    expect(user.role).toBe("couple");
    expect(store.user).toMatchObject({ email: user.email });
    expect((await store.whenAuth())?.email).toBe(user.email);
    await store.signOut();
    expect(store.user).toBeNull();
    expect(await store.whenAuth()).toBeNull();
  });

  it("rejects a wrong code", async () => {
    const h = harness();
    const { store } = phone(h);
    await store.emailCode.request("wrong@example.com");
    await expect(store.emailCode.verify("wrong@example.com", "000000")).rejects.toMatchObject({ status: 400, code: "invalid_code" });
  });

  it("is told it does not own an event that belongs to someone else, and cannot read pending items", async () => {
    const h = harness();
    const { event: ev } = await setup(h);
    const guest = phone(h).store;
    await guest.addMemory(ev.slug, { type: "message", message: "x" });
    await expect(guest.listMemories(ev.slug)).rejects.toMatchObject({ status: 401 }); // not signed in
    const stranger = phone(h).store;
    await signInStore(h, stranger);
    await expect(stranger.listMemories(ev.slug)).rejects.toMatchObject({ status: 404, code: "not_owner" });
    await expect(stranger.setStatusMany(ev.slug, ["x"], "approved")).rejects.toMatchObject({ status: 404 });
  });

  it("changes settings and the guest page picks them up", async () => {
    const h = harness();
    const { event: ev, email } = await setup(h);
    const couple = phone(h).store;
    await couple.emailCode.request(email);
    await couple.emailCode.verify(email, h.sent[h.sent.length - 1].text.match(/\d{6}/)![0]);
    await couple.loadEventConfig(ev.slug);
    await couple.setSettings(ev.slug, { autoApprove: "all", thanks: "Terima kasih", quiz: [{ q: "Siapa?", options: ["A", "B"], answer: 1 }] });
    expect(couple.getSettings(ev.slug)).toMatchObject({ autoApprove: "all", thanks: "Terima kasih" });
    const guest = phone(h).store;
    await guest.loadEventConfig(ev.slug);
    // the guest gets the questions without the answer, and learns it only by answering
    expect(guest.getSettings(ev.slug)).toMatchObject({ autoApprove: "all", thanks: "Terima kasih", quiz: [{ q: "Siapa?", options: ["A", "B"] }] });
    expect(guest.getSettings(ev.slug).quiz[0]).not.toHaveProperty("answer");
    expect(await guest.quizAnswer(ev.slug, 0, 0)).toEqual({ right: false, answer: 1 });
    expect(await guest.quizAnswer(ev.slug, 0, 1)).toEqual({ right: true, answer: 1 });
    // the couple's own copy (for the quiz editor) keeps it
    const again = phone(h).store;
    await again.emailCode.request(email);
    await again.emailCode.verify(email, h.sent[h.sent.length - 1].text.match(/\d{6}/)![0]);
    await again.loadEventConfig(ev.slug);
    expect((await again.loadOwnerSettings(ev.slug)).quiz).toEqual([{ q: "Siapa?", options: ["A", "B"], answer: 1 }]);
  });

  it("puts a setting back when the server refuses it", async () => {
    const h = harness();
    const { event: ev, email } = await setup(h);
    const couple = phone(h).store;
    await couple.emailCode.request(email);
    await couple.emailCode.verify(email, h.sent[h.sent.length - 1].text.match(/\d{6}/)![0]);
    await couple.loadEventConfig(ev.slug);
    await expect(couple.setSettings(ev.slug, { autoApprove: "everything" })).rejects.toMatchObject({ status: 400 });
    expect(couple.getSettings(ev.slug).autoApprove).toBe("off");
  });

  it("approves and rejects in bulk, removes a memory, and adds its own approved throwback photo", async () => {
    const h = harness();
    const { event: ev, email } = await setup(h);
    const guest = phone(h).store;
    const ids = [];
    for (let i = 0; i < 3; i++) ids.push(await guest.addMemory(ev.slug, { type: "message", message: `m${i}` }));
    const couple = phone(h).store;
    await couple.emailCode.request(email);
    await couple.emailCode.verify(email, h.sent[h.sent.length - 1].text.match(/\d{6}/)![0]);
    await couple.setStatusMany(ev.slug, ids.slice(0, 2), "approved");
    await couple.setStatus(ev.slug, ids[2], "rejected");
    expect((await couple.listMemories(ev.slug, { status: "approved" })).length).toBe(2);
    expect((await couple.listMemories(ev.slug, { status: "rejected" })).map((m: any) => m.id)).toEqual([ids[2]]);
    await couple.removeMemory(ev.slug, ids[0]);
    expect((await couple.listMemories(ev.slug)).map((m: any) => m.id).sort()).toEqual([ids[1], ids[2]].sort());

    const own = await couple.addMemory(ev.slug, { type: "photo", name: "Pengantin" }, blob(), { status: "approved" });
    const lane = (await guest.listMemories(ev.slug, { status: "approved" })).find((m: any) => m.id === own);
    expect(lane).toMatchObject({ source: "couple", status: "approved" });
  });

  it("reads more than one page of memories", async () => {
    const h = harness();
    const { event: ev, email } = await setup(h, "foto");
    const now = h.clock.now;
    const eventId = ev.id;
    const rows = Array.from({ length: 130 }, (_, i) => env.DB.prepare("INSERT INTO memories (id, event_id, type, message, status, created_at, expire_at) VALUES (?, ?, 'message', ?, 'approved', ?, ?)").bind(`pg-${String(i).padStart(3, "0")}`, eventId, `m${i}`, now + i, now + 1e10));
    await env.DB.batch(rows);
    const guest = phone(h).store;
    const list = await guest.listMemories(ev.slug, { status: "approved" });
    expect(list).toHaveLength(130);
    expect(list[0].message).toBe("m129");
    expect(new Set(list.map((m: any) => m.id)).size).toBe(130);
    void email;
  });
});

describe("the couple's weddings and events", () => {
  const body = { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" };

  it("creates a wedding with the free package and a first event, and lists them", async () => {
    const h = harness();
    const { store } = phone(h);
    await signInStore(h, store);
    expect(await store.listWeddings()).toEqual([]);
    const wedding = await store.createWedding(body);
    expect(wedding).toMatchObject({ partner1: "Aiman", partner2: "Alyana", entitlement: { package: "preview", eventSlots: 1 } });
    const event = await store.createEvent(wedding.id, { name: "Majlis Resepsi" });
    expect(event).toMatchObject({ name: "Majlis Resepsi", date: "2027-01-15", accessDays: 3 });
    expect(event.eventCode).toMatch(/^[2-9A-HJKMNP-Z]{6}$/);
    expect(event.expiresAt).toBeGreaterThan(0);
    const list = await store.listWeddings();
    expect(list).toHaveLength(1);
    expect(list[0].events.map((e: any) => e.slug)).toEqual([event.slug]);
  });

  it("can open the dashboard of an event it has just created (the id cache is refreshed)", async () => {
    const h = harness();
    const { store } = phone(h);
    await signInStore(h, store);
    await store.listMemories("not-mine", { status: "pending" }).catch(() => {}); // fills the cache with nothing useful
    const wedding = await store.createWedding(body);
    const event = await store.createEvent(wedding.id, { name: "Majlis" });
    expect(await store.listMemories(event.slug)).toEqual([]);
  });

  it("accepts a custom link, and reports a taken or invalid one with a code the screen understands", async () => {
    const h = harness();
    const { store } = phone(h);
    await signInStore(h, store);
    const wedding = await store.createWedding(body);
    const slug = `mine-${uniq()}`;
    expect((await store.createEvent(wedding.id, { name: "Majlis", slug })).slug).toBe(slug);

    const other = phone(h).store;
    await signInStore(h, other);
    const w2 = await other.createWedding(body);
    await expect(other.createEvent(w2.id, { name: "Majlis", slug })).rejects.toMatchObject({ status: 409, code: "slug_taken" });
    await expect(other.createEvent(w2.id, { name: "Majlis", slug: "studio" })).rejects.toMatchObject({ status: 400, code: "invalid_slug" });
  });

  it("reports the package's event limit and the wedding limit", async () => {
    const h = harness();
    const { store } = phone(h);
    await signInStore(h, store);
    const wedding = await store.createWedding(body);
    await store.createEvent(wedding.id, { name: "Akad" });
    await expect(store.createEvent(wedding.id, { name: "Resepsi" })).rejects.toMatchObject({ status: 403, code: "event_limit" });
    await store.createWedding(body);
    await store.createWedding(body);
    await expect(store.createWedding(body)).rejects.toMatchObject({ status: 403, code: "wedding_limit" });
  });

  it("is refused when signed out", async () => {
    const h = harness();
    const { store } = phone(h);
    await expect(store.listWeddings()).rejects.toMatchObject({ status: 401 });
    await expect(store.createWedding(body)).rejects.toMatchObject({ status: 401 });
  });
});

describe("upgrading", () => {
  const body = { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" };

  it("reads the offers, starts a checkout, and finds the order again", async () => {
    const h = harness();
    const { store } = phone(h);
    await signInStore(h, store);
    const wedding = await store.createWedding(body);
    const billing = await store.getBilling(wedding.id);
    expect(billing.offers.map((o: any) => o.package)).toEqual(["foto"]);
    expect(billing.pendingPayment).toBeNull();

    const started = await store.startCheckout(wedding.id, "foto");
    expect(started.checkoutUrl).toContain("fake-pay.invalid");
    expect(started.order).toMatchObject({ package: "foto", amountSen: 7900, status: "pending" });
    expect((await store.getBilling(wedding.id)).pendingPayment).toMatchObject({ id: started.order.id, checkoutUrl: started.checkoutUrl });
    expect((await store.getOrder(started.order.id)).order).toMatchObject({ id: started.order.id, weddingId: wedding.id, status: "pending" });
  });

  it("reuses the unpaid checkout instead of making a second one", async () => {
    const h = harness();
    const { store } = phone(h);
    await signInStore(h, store);
    const wedding = await store.createWedding(body);
    const a = await store.startCheckout(wedding.id, "foto");
    const b = await store.startCheckout(wedding.id, "foto");
    expect(b.order.id).toBe(a.order.id);
    expect(b.reused).toBe(true);
  });

  it("carries the API's refusal codes the screen explains", async () => {
    const h = harness();
    const { store } = phone(h);
    await signInStore(h, store);
    const wedding = await store.createWedding(body);
    await expect(store.startCheckout(wedding.id, "preview")).rejects.toMatchObject({ status: 400 });
    await expect(store.startCheckout(wedding.id, "gold")).rejects.toMatchObject({ status: 400, code: "invalid_package" });
    await expect(store.getOrder("nope")).rejects.toMatchObject({ status: 404 });
    const out = phone(h).store;
    await expect(out.getBilling(wedding.id)).rejects.toMatchObject({ status: 401 });
  });
});


describe("upload confirmation receipts", () => {
  it("uses the saved status when approval settings change after a guest loads the page", async () => {
    const h = harness();
    const { event: ev, email } = await setup(h, "foto", { autoApprove: "all" });
    const guest = phone(h).store;
    await guest.loadEventConfig(ev.slug);
    expect(guest.getSettings(ev.slug).autoApprove).toBe("all");
    const couple = phone(h).store;
    await signInStore(h, couple, email);
    await couple.updateEvent(ev.id, { settings: { autoApprove: "off" } });
    const memory = { type: "message", message: "A memory waiting for approval", clientId: crypto.randomUUID() };
    const pending = await guest.addMemory(ev.slug, memory, null, { receipt: true });
    expect(pending).toMatchObject({ status: "pending", private: false });
    expect(await guest.listMemories(ev.slug, { status: "approved" })).toEqual([]);
    await couple.updateEvent(ev.id, { settings: { autoApprove: "all" } });
    // A retry confirms the original stored state, even though the settings changed again.
    expect(await guest.addMemory(ev.slug, memory, null, { receipt: true })).toEqual(pending);
    expect(await guest.addMemory(ev.slug, { type: "message", message: "Published now" }, null, { receipt: true })).toMatchObject({ status: "approved", private: false });
    // Existing callers continue receiving just the id.
    expect(typeof await guest.addMemory(ev.slug, { type: "message", message: "Another" })).toBe("string");
  });
});

it("does not lose a successful field when an overlapping approval write fails", async () => {
  const h = harness();
  const { event: ev, email } = await setup(h);
  const couple = phone(h).store;
  await signInStore(h, couple, email);
  await couple.loadEventConfig(ev.slug);
  const results = await Promise.allSettled([
    couple.setSettings(ev.slug, { autoApprove: "invalid" }),
    couple.setSettings(ev.slug, { thanks: "Keep this message" })
  ]);
  expect(results.map((r) => r.status)).toEqual(["rejected", "fulfilled"]);
  expect(couple.getSettings(ev.slug)).toMatchObject({ autoApprove: "off", thanks: "Keep this message" });
  const guest = phone(h).store;
  await guest.loadEventConfig(ev.slug);
  expect(guest.getSettings(ev.slug)).toMatchObject({ autoApprove: "off", thanks: "Keep this message" });
});

it("recovers a lost accepted response through the real API with the same receipt and capacity", async () => {
  const h = harness(), { event } = await setup(h, "preview"); let lose = true;
  const fetchShim = async (url: string, init: RequestInit) => {
    const response = await h.app.request(url, init, env);
    if (lose && init.method === "POST" && url.endsWith("/memories")) { lose = false; expect(response.status).toBe(201); throw new TypeError("response lost after commit"); }
    return response;
  };
  const store = createApiStore({ base: BASE, fetch: fetchShim as typeof fetch });
  const memory = { type: "photo", name: "Siti", message: "Preserve this caption", consent: { version: "2026-10:tick" }, clientId: crypto.randomUUID() };
  await expect(store.addMemory(event.slug, memory, blob(), { receipt: true })).rejects.toThrow("response lost");
  const saved = await store.addMemory(event.slug, memory, blob(), { receipt: true });
  expect(saved).toMatchObject({ status: "pending", private: false });
  expect(await store.addMemory(event.slug, memory, blob(), { receipt: true })).toEqual(saved);
  const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(event.id).first<{n:number}>();
  expect(count?.n).toBe(1);
  const capacity = await store.capacity(event.slug); expect(capacity.memoriesLeft).toBe(2);
  h.clock.now += 30 * 86400000;
  expect(await store.addMemory(event.slug, memory, blob(), { receipt: true })).toMatchObject({ id: saved.id, eventClosed: true });
});
