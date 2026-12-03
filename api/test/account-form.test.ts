import { describe, expect, it } from "vitest";
import { errorMessage, isSignedOut, planLines, readySummary, todayMyt, validateNewEvent, validateNewWedding } from "../../src/lib/account-form.js";

const TODAY = "2027-01-15";
const good = { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-02-20", eventName: "Majlis Resepsi" };

describe("todayMyt", () => {
  it("uses Malaysia time, which is eight hours ahead of UTC", () => {
    expect(todayMyt(Date.parse("2027-01-15T15:59:00Z"))).toBe("2027-01-15");
    expect(todayMyt(Date.parse("2027-01-15T16:01:00Z"))).toBe("2027-01-16"); // already the next day in Kuala Lumpur
  });
});

describe("validateNewWedding", () => {
  it("accepts the minimum and builds the payloads the API expects", () => {
    const r = validateNewWedding(good, TODAY);
    expect(r.ok).toBe(true);
    expect(r.errors).toEqual({});
    expect(r.payload).toEqual({
      wedding: { kind: "wedding", partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-02-20" },
      event: { name: "Majlis Resepsi" }
    });
  });

  it("trims, drops empty optional fields and keeps the ones that are filled", () => {
    const r = validateNewWedding({ ...good, partner1: "  Aiman ", partner1Full: " Aiman Hakim ", partner2Full: "  ", venue: " Dewan ", slug: "  Aiman-Alyana " }, TODAY);
    expect(r.payload.wedding).toEqual({ kind: "wedding", partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-02-20", partner1Full: "Aiman Hakim", venue: "Dewan" });
    expect(r.payload.event).toEqual({ name: "Majlis Resepsi", slug: "aiman-alyana" }); // lower-cased like the server does
  });

  it("flags every missing required field at once, under the field's own key", () => {
    const r = validateNewWedding({}, TODAY);
    expect(r.ok).toBe(false);
    expect(Object.keys(r.errors).sort()).toEqual(["eventName", "partner1", "partner2", "weddingDate"]);
  });

  it("asks one name for any kind other than a wedding, and sends the kind", () => {
    const r = validateNewWedding({ ...good, kind: "birthday", partner1: "Mei Ling", partner2: "ignored", partner2Full: "ignored" }, TODAY);
    expect(r.ok).toBe(true);
    expect(r.payload.wedding).toEqual({ kind: "birthday", partner1: "Mei Ling", weddingDate: "2027-02-20" });
    const empty = validateNewWedding({ kind: "corporate" }, TODAY);
    expect(Object.keys(empty.errors).sort()).toEqual(["eventName", "partner1", "weddingDate"]); // no second name asked
    expect(validateNewWedding({ ...good, kind: "nonsense" }, TODAY).payload.wedding.kind).toBe("wedding");
  });

  it("enforces the same length limits as the server", () => {
    const r = validateNewWedding({ ...good, partner1: "x".repeat(61), partner1Full: "x".repeat(101), venue: "x".repeat(121), eventName: "x".repeat(81) }, TODAY);
    expect(Object.keys(r.errors).sort()).toEqual(["eventName", "partner1", "partner1Full", "venue"]);
    expect(validateNewWedding({ ...good, partner1: "x".repeat(60), partner1Full: "x".repeat(100), venue: "x".repeat(120), eventName: "x".repeat(80) }, TODAY).ok).toBe(true);
  });

  it("rejects an impossible date and a date that has already passed, but allows today", () => {
    expect(validateNewWedding({ ...good, weddingDate: "2027-02-31" }, TODAY).errors.weddingDate).toMatch(/betul/);
    expect(validateNewWedding({ ...good, weddingDate: "next friday" }, TODAY).errors.weddingDate).toMatch(/betul/);
    expect(validateNewWedding({ ...good, weddingDate: "2027-01-14" }, TODAY).errors.weddingDate).toMatch(/lepas/);
    expect(validateNewWedding({ ...good, weddingDate: TODAY }, TODAY).ok).toBe(true);
  });

  it("checks a custom link's shape", () => {
    for (const slug of ["-bad", "a", "has space", "UPPER_case", "ünicode", "x".repeat(42)]) {
      expect(validateNewWedding({ ...good, slug }, TODAY).errors.slug, slug).toBeTruthy();
    }
    for (const slug of ["aiman-alyana", "ab", "a1-b2-c3"]) expect(validateNewWedding({ ...good, slug }, TODAY).errors.slug, slug).toBeUndefined();
  });
});

describe("validateNewEvent", () => {
  it("makes the date optional for a first event and required for a later one", () => {
    expect(validateNewEvent({ name: "Akad" }, TODAY).ok).toBe(true);
    const later = validateNewEvent({ name: "Resepsi" }, TODAY, { requiredDate: true });
    expect(later.ok).toBe(false);
    expect(later.errors.date).toMatch(/tarikh/i);
    expect(validateNewEvent({ name: "Resepsi", date: "2027-04-10" }, TODAY, { requiredDate: true }).payload).toEqual({ name: "Resepsi", date: "2027-04-10" });
  });

  it("requires a name and refuses a past date", () => {
    expect(validateNewEvent({ name: "  " }, TODAY).errors.name).toBeTruthy();
    expect(validateNewEvent({ name: "Akad", date: "2020-01-01" }, TODAY).errors.date).toMatch(/lepas/);
  });
});

describe("error wording", () => {
  it("explains the API's refusals in Malay", () => {
    for (const code of ["wedding_limit", "event_limit", "slug_taken", "invalid_slug", "invalid_input", "rate_limited", "unauthorized"]) {
      expect(errorMessage({ code }), code).toMatch(/[a-z]/i);
      expect(errorMessage({ code })).not.toBe(errorMessage({ code: "something_else" }));
    }
    expect(errorMessage({ code: "slug_taken" })).toMatch(/digunakan/);
  });

  it("falls back to a general message and never shows a raw code", () => {
    expect(errorMessage(new Error("boom"))).toMatch(/Tidak dapat menyimpan/);
    expect(errorMessage(undefined)).toMatch(/Tidak dapat menyimpan/);
    expect(errorMessage({ code: "internal" })).not.toMatch(/internal/);
  });

  it("recognises an ended session", () => {
    expect(isSignedOut({ status: 401 })).toBe(true);
    expect(isSignedOut({ status: 403 })).toBe(false);
    expect(isSignedOut(new Error("x"))).toBe(false);
  });
});

describe("what the ready view shows", () => {
  const preview = { package: "preview", photoCap: null, memoryCap: 3, voiceMaxSeconds: 60, videoMaxSeconds: 15, accessDays: 3 };

  it("describes the free tier from the entitlement the API returned", () => {
    expect(planLines(preview)).toEqual(["Sehingga 3 kiriman (untuk semua tetamu)", "Nota suara sehingga 60 saat", "Video sehingga 15 saat", "Dinding aktif 3 hari selepas majlis"]);
  });

  it("describes a paid tier: unlimited photos and video", () => {
    expect(planLines({ package: "foto", photoCap: null, voiceMaxSeconds: 60, videoMaxSeconds: 15, accessDays: 14 }))
      .toEqual(["Gambar tanpa had", "Nota suara sehingga 60 saat", "Video sehingga 15 saat", "Dinding aktif 14 hari selepas majlis"]);
    expect(planLines(null)).toEqual([]);
  });

  it("builds the link, the code and the dates", () => {
    const s = readySummary(
      { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-02-20", entitlement: preview },
      { slug: "aiman-alyana", name: "Majlis", date: "2027-02-20", eventCode: "ABC234", hashtag: "#AimanAlyana", expiresAt: Date.parse("2027-02-23T23:59:59+08:00") },
      "https://kenang.example"
    );
    expect(s).toMatchObject({ names: "Aiman & Alyana", path: "/aiman-alyana", url: "https://kenang.example/aiman-alyana", code: "ABC234", hashtag: "#AimanAlyana", dateLabel: "20.02.2027", activeUntil: "23.02.2027" });
    expect(s.plan).toHaveLength(4);
  });

  it("copes with an event that has no date or code yet", () => {
    const s = readySummary({ partner1: "A", partner2: "B", weddingDate: null, entitlement: null }, { slug: "a-b" }, "https://x.test");
    expect(s).toMatchObject({ dateLabel: "", activeUntil: "", code: "", hashtag: "", plan: [] });
  });
});

import { dismissPending, eventStatus, pendingActivation, rememberPending } from "../../src/lib/account-form.js";
describe("event status for the list of weddings", () => {
  const DAY = 86_400_000;
  const now = 1_000_000_000_000;
  it("says active with the days left, ending in the last week, and ended afterwards", () => {
    expect(eventStatus({ expiresAt: now + 14 * DAY }, now)).toMatchObject({ kind: "active", days: 14 });
    expect(eventStatus({ expiresAt: now + 3 * DAY - 1 }, now)).toMatchObject({ kind: "ending", days: 3 });
    expect(eventStatus({ expiresAt: now + 7 * DAY }, now).kind).toBe("ending");
    expect(eventStatus({ expiresAt: now + 8 * DAY }, now).kind).toBe("active");
    expect(eventStatus({ expiresAt: now - 1 }, now).kind).toBe("ended");
    expect(eventStatus({}, now).kind).toBe("active");
  });
});
describe("a package asked for over WhatsApp and not yet activated", () => {
  const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
  it("is remembered until the wedding has that package or better, or the couple closes the note", () => {
    const s = store();
    rememberPending(s, "w1", "foto", 5);
    expect(pendingActivation(s, "w1", "preview")).toMatchObject({ package: "foto" });
    expect(pendingActivation(s, "w1", "foto")).toBeNull(); // activated
    expect(pendingActivation(s, "w1", "preview")).toBeNull(); // and it is forgotten
    rememberPending(s, "w2", "foto", 5);
    dismissPending(s, "w2");
    expect(pendingActivation(s, "w2", "preview")).toBeNull();
  });
  it("never throws on bad storage", () => {
    expect(pendingActivation({ getItem: () => "{{", setItem() {}, removeItem() {} } as any, "w", "preview")).toBeNull();
    expect(() => rememberPending({ setItem() { throw new Error("x"); } } as any, "w", "foto")).not.toThrow();
  });
});

import weddingsRoute from "../src/routes/weddings.ts?raw";
import { WEDDING_LIMIT } from "../../src/lib/account-form.js";
describe("the wedding limit the page tells the couple about", () => {
  it("is the same number the server enforces", () => {
    expect(Number(/MAX_WEDDINGS_PER_USER = (\d+)/.exec(weddingsRoute)?.[1])).toBe(WEDDING_LIMIT);
  });
});
