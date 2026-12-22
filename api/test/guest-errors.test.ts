import { GUEST_RATE } from "../src/routes/memories";
import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { LIMITS } from "../../shared/limits";
import EN from "../../src/lib/i18n-en.js";
import { createApiStore } from "../../src/lib/api-store.js";
import { GUEST_ERROR_TEXTS, capacityView, commentError, reactionError, uploadError } from "../../src/lib/guest-errors.js";
import { grantPackage } from "../src/lib/entitlements";
import { harness, jpeg, mp4, uniq } from "./helpers";

const apiErr = (code: string, status: number) => Object.assign(new Error(code), { code, status });
const statusErr = (status: number) => Object.assign(new Error(`upload failed (${status})`), { status });

describe("uploadError: the reason a guest is given", () => {
  it.each([
    ["the wall has closed", apiErr("expired", 410), /sudah ditutup/, true],
    ["uploads were closed by the couple", apiErr("uploads_closed", 403), /menutup muat naik/, true],
    ["the photo limit was reached", apiErr("photo_limit", 403), /Had gambar.*ucapan atau nota suara/, true],
    ["the wall is full", apiErr("event_full", 403), /sudah penuh/, true],
    ["the package does not include it", apiErr("not_in_package", 403), /tidak tersedia/, true],
    ["the event does not exist", apiErr("not_found", 404), /tidak dijumpai/, true],
    ["the file is too large", apiErr("too_large", 413), /terlalu besar/, true],
    ["the file is not a supported kind", apiErr("unsupported_media", 415), /tidak disokong/, true],
    ["the memory is incomplete", apiErr("invalid_input", 400), /tidak lengkap/, true],
    ["too many are sending at once", apiErr("slow_down", 429), /Terlalu ramai/, false],
    ["the server is having trouble", apiErr("internal", 500), /Pelayan sedang sibuk/, false]
  ])("%s", (_label, err, text, final) => {
    const r = uploadError(err);
    expect(r.text).toMatch(text);
    expect(r.final).toBe(final);
  });

  it("tells the different 403 reasons apart by code, and gives a general message for a 403 with no reason", () => {
    const texts = ["uploads_closed", "photo_limit", "event_full", "not_in_package"].map((c) => uploadError(apiErr(c, 403)).text);
    expect(new Set(texts).size).toBe(4);
    expect(uploadError(statusErr(403))).toMatchObject({ kind: "authorization", final: true });
  });

  it("understands the older store's errors, which carry only a status", () => {
    expect(uploadError(statusErr(413)).text).toMatch(/terlalu besar/);
    expect(uploadError(statusErr(415)).text).toMatch(/tidak disokong/);
    expect(uploadError(statusErr(429)).text).toMatch(/Terlalu ramai/);
    expect(uploadError(statusErr(410))).toMatchObject({ final: true });
    expect(uploadError(statusErr(503)).text).toMatch(/Pelayan sedang sibuk/);
  });

  it("recognises a dropped connection however the browser words it, and treats it as worth retrying", () => {
    for (const err of [new TypeError("Failed to fetch"), new TypeError("Load failed"), new TypeError("NetworkError when attempting to fetch resource."), new DOMException("x", "AbortError"), new DOMException("x", "TimeoutError")]) {
      expect(uploadError(err), String(err)).toMatchObject({ text: "Tiada sambungan internet. Semak sambungan anda dan cuba lagi.", final: false });
    }
  });

  it("falls back to the general message for anything it does not know, and never throws", () => {
    for (const err of [new Error("boom"), undefined, null, {}, "text", 42]) {
      expect(uploadError(err as any), String(err)).toMatchObject({ text: "Maaf, tidak dapat menghantar. Cuba lagi.", final: false });
    }
  });
});

describe("commentError and reactionError", () => {
  it("explain busy, closed, deleted and offline in the words of what failed", () => {
    expect(commentError(apiErr("slow_down", 429)).text).toMatch(/Terlalu banyak komen/);
    expect(reactionError(apiErr("slow_down", 429)).text).toMatch(/Terlalu banyak reaksi/);
    for (const f of [commentError, reactionError]) {
      expect(f(apiErr("expired", 410))).toMatchObject({ final: true, text: expect.stringMatching(/sudah ditutup/) });
      expect(f(apiErr("not_found", 404))).toMatchObject({ final: true, text: "Kenangan ini sudah tiada." });
      expect(f(new TypeError("Failed to fetch")).text).toMatch(/Tiada sambungan/);
      expect(f(new Error("x")).final).toBe(false);
    }
    expect(commentError(new Error("x")).text).toBe("Komen tidak dapat dihantar.");
    expect(reactionError(new Error("x")).text).toBe("Reaksi tidak dapat dihantar. Cuba lagi.");
  });
});

describe("translations", () => {
  it("has an English version, different from the Malay, for every message a guest can be shown", () => {
    for (const ms of GUEST_ERROR_TEXTS as string[]) {
      const en = (EN as Record<string, string>)[ms];
      expect(en, ms).toBeTruthy();
      expect(en, ms).not.toBe(ms);
    }
  });

  it("has no message used for two different reasons", () => {
    expect(new Set(GUEST_ERROR_TEXTS).size).toBe(GUEST_ERROR_TEXTS.length);
  });

  it("also covers the closed-uploads note on the landing page", () => {
    expect((EN as Record<string, string>)["Muat naik ditutup. Anda masih boleh melihat dinding kenangan."]).toMatch(/Uploads are closed/);
  });
});

/**
 * The contract: provoke each REAL refusal from the real API through the real store, and check the guest would be told the right thing.
 * If the server's codes or statuses ever change, this fails instead of guests seeing the wrong message.
 */
describe("the real server's refusals, as the guest would meet them", () => {
  type H = ReturnType<typeof harness>;
  const guestStore = (h: H, fetchImpl?: typeof fetch) =>
    createApiStore({
      base: "https://kenang.test",
      storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
      fetch: (fetchImpl ?? (((url: string, init: RequestInit = {}) => h.app.request(url, { ...init, headers: { ...(init.headers as object), "cf-connecting-ip": h.ip } }, env)) as unknown as typeof fetch))
    });

  async function event(h: H, pkg: "preview" | "foto" = "preview") {
    const cookie = await h.signIn(`ge-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
    if (pkg !== "preview") await grantPackage(env.DB, wedding.id, pkg, h.clock.now);
    const { event: ev } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    return { cookie, wedding, ev };
  }
  const attempt = async (promise: Promise<unknown>) => promise.then(() => null, (e) => e);
  const photo = () => new Blob([jpeg(100)], { type: "image/jpeg" });

  it("the photo limit: the guest is told, and that sending again will not help", async () => {
    const h = harness();
    const { ev } = await event(h);
    await env.DB.prepare("UPDATE entitlements SET photo_cap = 1 WHERE wedding_id = (SELECT wedding_id FROM events WHERE id = ?)").bind(ev.id).run();
    const store = guestStore(h);
    await store.addMemory(ev.slug, { type: "photo", name: "Siti" }, photo());
    const failure = uploadError(await attempt(store.addMemory(ev.slug, { type: "photo", name: "Ali" }, photo())));
    expect(failure.text).toMatch(/Had gambar/);
    expect(failure.final).toBe(true);
    // and what the message promises is true: a wish and a voice note still go through
    await expect(store.addMemory(ev.slug, { type: "message", name: "Ali", message: "Tahniah" })).resolves.toBeTruthy();
  });

  it("uploads closed by the couple", async () => {
    const h = harness();
    const { cookie, ev } = await event(h);
    await h.call("PATCH", `/api/events/${ev.id}`, { acceptingUploads: false }, cookie);
    const r = uploadError(await attempt(guestStore(h).addMemory(ev.slug, { type: "message", name: "A", message: "x" })));
    expect(r).toMatchObject({ text: expect.stringMatching(/menutup muat naik/), final: true });
  });

  it("a wall past its window", async () => {
    const h = harness();
    const { ev } = await event(h);
    h.clock.now = Date.parse("2027-01-15T23:59:59+08:00") + 3 * 86_400_000 + 1;
    const r = uploadError(await attempt(guestStore(h).addMemory(ev.slug, { type: "message", name: "A", message: "x" })));
    expect(r).toMatchObject({ text: expect.stringMatching(/sudah ditutup/), final: true });
  });

  it("an unsupported video on the free package", async () => {
    const h = harness();
    const { ev } = await event(h);
    const r = uploadError(await attempt(guestStore(h).addMemory(ev.slug, { type: "video", name: "A" }, new Blob([new Uint8Array(40)], { type: "video/mp4" }))));
    expect(r).toMatchObject({ text: expect.stringMatching(/tidak disokong/), final: true });
  });

  it("a file that is too large, and one that is not what it claims", async () => {
    const h = harness();
    const { ev } = await event(h);
    const store = guestStore(h);
    const big = new Blob([jpeg(LIMITS.imageBytes + 1)], { type: "image/jpeg" });
    expect(uploadError(await attempt(store.addMemory(ev.slug, { type: "photo", name: "A" }, big)))).toMatchObject({ text: expect.stringMatching(/terlalu besar/), final: true });
    const fake = new Blob([new Uint8Array(100)], { type: "image/jpeg" });
    expect(uploadError(await attempt(store.addMemory(ev.slug, { type: "photo", name: "A" }, fake)))).toMatchObject({ text: expect.stringMatching(/tidak disokong/), final: true });
  });

  it("an event that does not exist", async () => {
    const h = harness();
    const r = uploadError(await attempt(guestStore(h).addMemory("no-such-event", { type: "message", name: "A", message: "x" })));
    expect(r).toMatchObject({ text: expect.stringMatching(/tidak dijumpai/), final: true });
  });

  it("a wall at the hard ceiling", async () => {
    const h = harness();
    const { ev } = await event(h, "foto");
    const limits = LIMITS as { maxMemoriesPerEvent: number };
    const original = limits.maxMemoriesPerEvent;
    limits.maxMemoriesPerEvent = 1;
    try {
      const store = guestStore(h);
      await store.addMemory(ev.slug, { type: "message", name: "A", message: "1" });
      expect(uploadError(await attempt(store.addMemory(ev.slug, { type: "message", name: "A", message: "2" })))).toMatchObject({ text: expect.stringMatching(/sudah penuh/), final: true });
    } finally {
      limits.maxMemoriesPerEvent = original;
    }
  });

  it("sending too fast", async () => {
    const h = harness();
    const { ev } = await event(h, "foto");
    const store = guestStore(h);
    let failure = null;
    for (let i = 0; i <= GUEST_RATE.uploadIp && !failure; i++) failure = await attempt(store.addMemory(ev.slug, { type: "message", name: "A", message: `m${i}` }));
    expect(uploadError(failure)).toMatchObject({ text: expect.stringMatching(/Terlalu ramai/), final: false });
  }, 30_000);   // 301 uploads through the real API: about 0.5 s here, but past 5 s on a busy CI runner

  it("no connection at all", async () => {
    const h = harness();
    const { ev } = await event(h);
    const offline = (async () => { throw new TypeError("Failed to fetch"); }) as unknown as typeof fetch;
    const r = uploadError(await attempt(guestStore(h, offline).addMemory(ev.slug, { type: "message", name: "A", message: "x" })));
    expect(r).toMatchObject({ text: expect.stringMatching(/Tiada sambungan/), final: false });
  });

  it("a comment or reaction on a memory the couple has since removed", async () => {
    const h = harness();
    const { ev } = await event(h);
    const store = guestStore(h);
    const gone = crypto.randomUUID();
    expect(commentError(await attempt(store.addComment(ev.slug, gone, { name: "A", text: "x" })))).toMatchObject({ text: "Kenangan ini sudah tiada.", final: true });
    expect(reactionError(await attempt(store.react(ev.slug, gone, "❤️")))).toMatchObject({ text: "Kenangan ini sudah tiada.", final: true });
  });
});

describe("capacityView: what the choose screen says about room", () => {
  it("shows nothing and blocks nothing when it knows nothing", () => {
    for (const cap of [null, undefined, { open: true, photoCap: null, photosLeft: null }]) {
      expect(capacityView(cap)).toMatchObject({ closed: false, photosBlocked: false, label: "", note: "" });
    }
  });
  it("counts photos left, in the singular for one", () => {
    expect(capacityView({ open: true, photoCap: 10, photosLeft: 7 })).toMatchObject({ photosBlocked: false, label: "Baki {n} gambar", labelVars: { n: 7 } });
    expect(capacityView({ open: true, photoCap: 10, photosLeft: 1 })).toMatchObject({ label: "Baki 1 gambar" });
  });
  it("switches the photo ways off at the limit, with the reason", () => {
    const v = capacityView({ open: true, photoCap: 10, photosLeft: 0 });
    expect(v).toMatchObject({ closed: false, photosBlocked: true, label: "Had gambar telah dicapai" });
    expect(v.note).toMatch(/ucapan atau nota suara/);
  });
  it("switches everything off when the couple has closed uploads", () => {
    expect(capacityView({ open: false, photoCap: 10, photosLeft: 5 })).toMatchObject({ closed: true, photosBlocked: true });
  });
  it("has an English line for every text it can show", () => {
    for (const cap of [{ open: true, photosLeft: 7 }, { open: true, photosLeft: 1 }, { open: true, photosLeft: 0 }, { open: false }]) {
      const v = capacityView(cap);
      for (const text of [v.label, v.note]) if (text) expect((EN as Record<string, string>)[text], text).toBeTruthy();
    }
  });
});

describe("the upload schedule, as the guest meets it", () => {
  it("turns the server's three new refusals into final, explained messages", () => {
    const err = (code: string) => Object.assign(new Error(code), { code, status: 403 });
    expect(uploadError(err("uploads_not_yet"))).toMatchObject({ final: true, kind: "uploadsNotYet", text: expect.stringMatching(/belum dibuka/) });
    expect(uploadError(err("uploads_ended"))).toMatchObject({ final: true, kind: "uploadsEnded", text: expect.stringMatching(/telah tamat/) });
    expect(uploadError(err("early_limit"))).toMatchObject({ final: true, kind: "earlyLimit", text: expect.stringMatching(/pada hari majlis/) });
  });

  it("says why the choose screen is off, and counts down the day-before places", () => {
    expect(capacityView({ open: false, phase: "not_yet" })).toMatchObject({ closed: true, note: expect.stringMatching(/belum dibuka/) });
    expect(capacityView({ open: false, phase: "ended" })).toMatchObject({ closed: true, note: expect.stringMatching(/telah tamat/) });
    expect(capacityView({ open: false })).toMatchObject({ closed: true, note: expect.stringMatching(/menutup muat naik/) }); // the couple's switch
    expect(capacityView({ open: true, phase: "early", earlyLeft: 4 })).toMatchObject({ label: expect.stringMatching(/sebelum hari majlis/), labelVars: { n: 4 } });
    expect(capacityView({ open: true, phase: "early", earlyLeft: 0 })).toMatchObject({ allBlocked: true, photosBlocked: true });
    // a free event with 2 places left in all: the smaller number is the one shown
    expect(capacityView({ open: true, phase: "early", earlyLeft: 8, memoryCap: 3, memoriesLeft: 2 })).toMatchObject({ labelVars: { n: 2 } });
  });
});
