import { describe, expect, it, vi } from "vitest";
import { createRouterStore } from "../../src/lib/router-store.js";

/** Stand-ins that record what they were asked, so the routing decisions are visible. */
function fake(name: string, extra: Record<string, unknown> = {}) {
  const calls: string[] = [];
  const log = (m: string) => async (...a: unknown[]) => (calls.push(`${m}:${a.join(",")}`), `${name}:${m}`);
  const store: any = {
    mode: name,
    calls,
    loadEventConfig: vi.fn(async () => null),
    findCode: vi.fn(async () => null),
    getSettings: (slug: string) => ({ from: name, slug }),
    myReaction: (slug: string, id: string) => `${name}:${slug}:${id}`,
    ...extra
  };
  for (const m of ["listMemories", "addMemory", "setStatus", "setStatusMany", "removeMemory", "react", "listComments", "addComment", "removeComment", "setSettings", "adminListEvents", "adminSaveEvent"]) store[m] = log(m);
  return store;
}

describe("router store", () => {
  it("sends an event the API knows to the API, and everything for that slug with it", async () => {
    const api = fake("api", { loadEventConfig: vi.fn(async () => ({ slug: "new" })) });
    const old = fake("firebase");
    const router = createRouterStore({ api, fallback: old });
    expect(await router.loadEventConfig("new")).toEqual({ slug: "new" });
    expect(await router.listMemories("new", { status: "approved" })).toBe("api:listMemories");
    expect(await router.addMemory("new", {})).toBe("api:addMemory");
    expect(router.getSettings("new")).toEqual({ from: "api", slug: "new" });
    expect(router.myReaction("new", "m1")).toBe("api:new:m1");
    expect(old.calls).toEqual([]);
  });

  it("falls back for an event the API does not know, and keeps using the fallback for it", async () => {
    const api = fake("api");
    const old = fake("firebase", { loadEventConfig: vi.fn(async () => ({ slug: "legacy" })) });
    const router = createRouterStore({ api, fallback: old });
    expect(await router.loadEventConfig("legacy")).toEqual({ slug: "legacy" });
    expect(await router.listMemories("legacy")).toBe("firebase:listMemories");
    expect(router.getSettings("legacy")).toEqual({ from: "firebase", slug: "legacy" });
    expect(api.calls).toEqual([]);
  });

  it("routes each slug on its own when both kinds are open at once", async () => {
    const api = fake("api", { loadEventConfig: vi.fn(async (s: string) => (s === "new" ? { slug: s } : null)) });
    const old = fake("firebase", { loadEventConfig: vi.fn(async (s: string) => ({ slug: s })) });
    const router = createRouterStore({ api, fallback: old });
    await router.loadEventConfig("new");
    await router.loadEventConfig("legacy");
    expect(await router.react("new", "a")).toBe("api:react");
    expect(await router.react("legacy", "a")).toBe("firebase:react");
    expect(await router.react("new", "b")).toBe("api:react");
  });

  it("keeps old events working when the API is down", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const api = fake("api", { loadEventConfig: vi.fn(async () => { throw new TypeError("Failed to fetch"); }) });
    const old = fake("firebase", { loadEventConfig: vi.fn(async () => ({ slug: "legacy" })) });
    const router = createRouterStore({ api, fallback: old });
    expect(await router.loadEventConfig("legacy")).toEqual({ slug: "legacy" });
    expect(await router.listMemories("legacy")).toBe("firebase:listMemories");
    warn.mockRestore();
  });

  it("finds an event code in the API first, then in the fallback", async () => {
    const api = fake("api", { findCode: vi.fn(async (c: string) => (c === "NEW123" ? "new" : null)) });
    const old = fake("firebase", { findCode: vi.fn(async (c: string) => (c === "old" ? "legacy" : null)) });
    const router = createRouterStore({ api, fallback: old });
    expect(await router.findCode("NEW123")).toBe("new");
    expect(await router.findCode("old")).toBe("legacy");
    expect(await router.findCode("nope")).toBeNull();
  });

  it("asks the right backend whether the couple's page needs a sign-in", async () => {
    const api = fake("api", { secured: true, loadEventConfig: vi.fn(async () => ({})) });
    const demo = fake("demo");
    const router = createRouterStore({ api, fallback: demo });
    await router.loadEventConfig("new");
    expect(router.isSecured("new")).toBe(true);
    expect(router.isSecured("bundled")).toBe(false); // demo store: open on its own phone
    const fb = createRouterStore({ api, fallback: fake("firebase") });
    expect(fb.isSecured("bundled")).toBe(true);
  });

  it("exposes the email-code sign-in only for API events, and signs in against that event's backend", async () => {
    const emailCode = { request: vi.fn(), verify: vi.fn() };
    const api = fake("api", { emailCode, user: { email: "a@b.co" }, whenAuth: vi.fn(async () => ({ email: "a@b.co" })), signOut: vi.fn(async () => {}), loadEventConfig: vi.fn(async (s: string) => (s === "new" ? {} : null)) });
    const old = fake("firebase", { user: { email: "g@b.co" }, whenAuth: vi.fn(async () => ({ email: "g@b.co" })), signIn: vi.fn(async () => {}), signOut: vi.fn(async () => {}) });
    const router = createRouterStore({ api, fallback: old });
    await router.loadEventConfig("new");
    await router.loadEventConfig("legacy");
    expect(router.emailCode("new")).toBe(emailCode);
    expect(router.emailCode("legacy")).toBeNull();

    expect(await router.whenAuth("new")).toEqual({ email: "a@b.co" });
    expect(router.user).toEqual({ email: "a@b.co" });
    await router.signOut();
    expect(api.signOut).toHaveBeenCalledOnce();
    expect(old.signOut).not.toHaveBeenCalled();

    expect(await router.whenAuth("legacy")).toEqual({ email: "g@b.co" });
    expect(router.user).toEqual({ email: "g@b.co" });
    await router.signIn();
    expect(old.signIn).toHaveBeenCalledOnce();
  });

  it("keeps Studio on the fallback, and reports it only when that is Firebase", async () => {
    const api = fake("api");
    const fb = fake("firebase");
    const router = createRouterStore({ api, fallback: fb });
    expect(router.hasStudio).toBe(true);
    expect(await router.adminListEvents()).toBe("firebase:adminListEvents");
    expect(createRouterStore({ api, fallback: fake("demo") }).hasStudio).toBe(false);
    expect(api.calls).toEqual([]);
  });

  it("whenAuth with no slug is the Studio's, so it uses the fallback", async () => {
    const api = fake("api", { whenAuth: vi.fn(async () => ({ email: "a" })) });
    const fb = fake("firebase", { whenAuth: vi.fn(async () => ({ email: "g" })) });
    const router = createRouterStore({ api, fallback: fb });
    expect(await router.whenAuth()).toEqual({ email: "g" });
  });

  it("copes with a fallback that has no sign-in or preload (the demo store)", async () => {
    const router = createRouterStore({ api: fake("api"), fallback: fake("demo") });
    expect(await router.whenAuth("x")).toBeNull();
    expect(router.user).toBeNull();
    expect(await router.preload("x")).toBeUndefined();
  });
});

describe("isolated public demo", () => {
  it("keeps demo reads, uploads, settings and interactions local even before config loads", async () => {
    const api = fake("api");
    const firebase = fake("firebase");
    const demo = fake("demo");
    const router = createRouterStore({ api, fallback: firebase, demo });
    expect(await router.listMemories("demo")).toBe("demo:listMemories");
    expect(await router.addMemory("demo", {})).toBe("demo:addMemory");
    expect(await router.react("demo", "sample")).toBe("demo:react");
    expect(await router.addComment("demo", "sample", {})).toBe("demo:addComment");
    expect(router.getSettings("demo")).toEqual({ from: "demo", slug: "demo" });
    expect(router.isSecured("demo")).toBe(false);
    await router.loadEventConfig("demo");
    expect(api.loadEventConfig).not.toHaveBeenCalled();
    expect(firebase.loadEventConfig).not.toHaveBeenCalled();
    expect(api.calls).toEqual([]);
    expect(firebase.calls).toEqual([]);
    // The exception is exact: normal events keep their configured backend.
    await router.listMemories("demo-wedding");
    expect(firebase.calls).toEqual(["listMemories:demo-wedding"]);
  });

  it("also isolates the demo when the API is disabled", async () => {
    const firebase = fake("firebase");
    const router = createRouterStore({ api: null, fallback: firebase, demo: fake("demo") });
    expect(await router.addMemory("demo", {})).toBe("demo:addMemory");
    expect(await router.loadEventConfig("legacy")).toBeNull();
    expect(await router.listMemories("legacy")).toBe("firebase:listMemories");
  });
});

it("only enables automatic receipt recovery for the selected API or isolated demo backend", async () => {
  const api = fake("api", { loadEventConfig: async (slug: string) => slug === "new-event" ? { slug } : null });
  const fallback = fake("firebase"), demo = fake("demo");
  const store = createRouterStore({ api, fallback, demo });
  await store.loadEventConfig("new-event"); await store.loadEventConfig("old-event");
  expect(store.supportsUploadRecovery("new-event")).toBe(true);
  expect(store.supportsUploadRecovery("demo")).toBe(true);
  expect(store.supportsUploadRecovery("old-event")).toBe(false);
});

it("does not offer a successful upload switch on a legacy backend without that method", async () => {
  const api = fake("api", { setUploadsOpen: async () => {}, loadEventConfig: async (slug: string) => slug === "new-event" ? { slug } : null });
  const store = createRouterStore({ api, fallback: fake("firebase"), demo: fake("demo") });
  await store.loadEventConfig("new-event"); await store.loadEventConfig("old-event");
  expect(store.supportsUploadSwitch("new-event")).toBe(true);
  expect(store.supportsUploadSwitch("demo")).toBe(true);
  expect(store.supportsUploadSwitch("old-event")).toBe(false);
});
