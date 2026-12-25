import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { EVENT_KINDS, EVENT_KIND_INFO, displayNames, kindOf } from "../../shared/event-kinds";
import { expiryReminderEmail, uploadsClosingEmail } from "../src/lib/emails";
import { harness, uniq } from "./helpers";

type H = ReturnType<typeof harness>;
const create = (h: H, cookie: string, body: object) => h.call("POST", "/api/weddings", { weddingDate: "2027-01-15", ...body }, cookie);

describe("the event-kind table", () => {
  it("has six kinds, with two names and the quiz for weddings only", () => {
    expect(EVENT_KINDS).toEqual(["wedding", "birthday", "open_house", "corporate", "thanksgiving", "other"]);
    for (const id of EVENT_KINDS) {
      const k = EVENT_KIND_INFO[id];
      expect(k.twoNames).toBe(id === "wedding");
      expect(k.quiz).toBe(id === "wedding");
      expect(k.label.ms && k.label.en && k.host.ms && k.host.en && k.nameLabel.ms && k.nameLabel.en).toBeTruthy();
      expect(k.ideas.length).toBeGreaterThan(2);
    }
    expect(kindOf("nonsense")).toBe("wedding");
  });
  it("joins names without a dangling ampersand", () => {
    expect(displayNames("Aiman", "Alyana")).toBe("Aiman & Alyana");
    expect(displayNames("Mei Ling", "")).toBe("Mei Ling");
    expect(displayNames(" Keluarga Rajan ", null)).toBe("Keluarga Rajan");
  });
});

describe("creating each kind of event", () => {
  it("keeps weddings as before: two names required, kind 'wedding'", async () => {
    const h = harness();
    const cookie = await h.signIn(`k-${uniq()}@example.com`);
    expect((await create(h, cookie, { partner1: "Aiman" })).status).toBe(400); // a wedding needs the second name
    const res = await create(h, cookie, { partner1: "Aiman", partner2: "Alyana" });
    expect(res.status).toBe(201);
    const { wedding } = await h.json(res);
    expect(wedding).toMatchObject({ kind: "wedding", partner1: "Aiman", partner2: "Alyana", names: "Aiman & Alyana" });
  });

  it("creates every other kind with one name, ignoring a second one, and an address from that name", async () => {
    const h = harness();
    for (const kind of EVENT_KINDS.filter((k) => k !== "wedding")) {
      const cookie = await h.signIn(`k-${kind}-${uniq()}@example.com`);
      const res = await create(h, cookie, { kind, partner1: "Mei Ling", partner2: "should be dropped", partner2Full: "dropped too" });
      expect(res.status, kind).toBe(201);
      const { wedding } = await h.json(res);
      expect(wedding, kind).toMatchObject({ kind, partner1: "Mei Ling", partner2: "", partner2Full: null, names: "Mei Ling" });
      expect(wedding.slug, kind).toMatch(/^mei-ling/);
    }
  });

  it("refuses an unknown kind", async () => {
    const h = harness();
    const cookie = await h.signIn(`k-${uniq()}@example.com`);
    expect((await create(h, cookie, { kind: "funeral", partner1: "A" })).status).toBe(400);
  });

  it("tells guests the kind and the names in the public event config", async () => {
    const h = harness();
    const cookie = await h.signIn(`k-${uniq()}@example.com`);
    const { wedding } = await h.json(await create(h, cookie, { kind: "corporate", partner1: "Syarikat Contoh" }));
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Makan Malam Tahunan" }, cookie));
    const cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg).toMatchObject({ kind: "corporate", names: "Syarikat Contoh", couple: { first: "Syarikat Contoh", second: "" } });
  });
});

describe("changing an event's details", () => {
  it("keeps the two-name rule when editing, and clears the second name when a wedding becomes another kind", async () => {
    const h = harness();
    const cookie = await h.signIn(`k-${uniq()}@example.com`);
    const { wedding } = await h.json(await create(h, cookie, { partner1: "Aiman", partner2: "Alyana" }));
    expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, { partner2: "" }, cookie)).status).toBe(400);
    const changed = await h.json(await h.call("PATCH", `/api/weddings/${wedding.id}`, { kind: "birthday" }, cookie));
    expect(changed.wedding).toMatchObject({ kind: "birthday", partner2: "", names: "Aiman" });
    expect((await h.call("PATCH", `/api/weddings/${wedding.id}`, { kind: "wedding" }, cookie)).status).toBe(400); // back to a wedding needs a second name
    const back = await h.json(await h.call("PATCH", `/api/weddings/${wedding.id}`, { kind: "wedding", partner2: "Alyana" }, cookie));
    expect(back.wedding).toMatchObject({ kind: "wedding", names: "Aiman & Alyana" });
  });

  it("keeps rows from before the kind existed as weddings (the migration default)", async () => {
    const h = harness();
    const cookie = await h.signIn(`k-${uniq()}@example.com`);
    const { wedding } = await h.json(await create(h, cookie, { partner1: "A", partner2: "B" }));
    const row = await env.DB.prepare("SELECT kind FROM weddings WHERE id = ?").bind(wedding.id).first<{ kind: string }>();
    expect(row?.kind).toBe("wedding");
    await expect(env.DB.prepare("UPDATE weddings SET kind = 'funeral' WHERE id = ?").bind(wedding.id).run()).rejects.toThrow(); // the CHECK constraint
  });
});

describe("emails follow the kind", () => {
  const base = { eventName: "Majlis", closesOn: "31.10.2026", removesOn: "16.12.2026", memories: 3, dashboardUrl: "https://kenang.example/x/admin" };
  it("labels the names row for a wedding as before, and as the host for anything else", () => {
    expect(expiryReminderEmail({ ...base, names: "Aiman & Alyana" }).html).toContain("Pasangan / Couple");
    const other = expiryReminderEmail({ ...base, names: "Mei Ling", kind: "birthday" });
    expect(other.html).toContain("Tuan rumah / Host");
    expect(other.html).not.toContain("Pasangan / Couple");
    expect(other.subject).toBe("Dinding kenangan Mei Ling ditutup pada 31.10.2026");
    const closing = uploadsClosingEmail({ names: "Syarikat Contoh", eventName: "Makan Malam", closesOn: "17.01.2027", keptUntil: "29.01.2027", removesOn: "16.03.2027", memories: 0, dashboardUrl: "https://x/admin", guestUrl: "https://x", kind: "corporate" });
    expect(closing.subject).toBe("Muat naik tetamu Syarikat Contoh ditutup malam ini");
    expect(closing.html).toContain("Tuan rumah / Host");
  });

  it("sends the new-registration notice with the kind and one name", async () => {
    const h = harness();
    await env.DB.prepare("INSERT INTO users (id, email, role, created_at) VALUES (?, ?, 'admin', 1) ON CONFLICT(email) DO UPDATE SET role = 'admin'").bind(crypto.randomUUID(), `adm-${uniq()}@example.com`).run();
    const cookie = await h.signIn(`k-${uniq()}@example.com`);
    await create(h, cookie, { kind: "open_house", partner1: "Keluarga Rajan" });
    const notice = h.sent.find((m) => m.subject === "Pendaftaran baharu (percuma): Keluarga Rajan");
    expect(notice).toBeTruthy();
    expect(notice!.text).toContain("Rumah terbuka / Open house");
  });
});

describe("the app's wording follows the kind of event", async () => {
  const { t, setEventKind, setLang } = await import("../../src/lib/i18n.js");
  const { quizFor } = await import("../../src/lib/quiz.js");
  const line = "Pengantin telah menutup muat naik. Anda masih boleh melihat dinding dan memberi reaksi.";
  const plain = "Pengantin sudah tutup kiriman. Anda masih boleh lihat dinding dan beri reaksi.";
  it("reads exactly as before on a wedding page and on pages with no event", () => {
    setEventKind(null); expect(t(line)).toBe(plain);
    setEventKind("wedding"); expect(t(line)).toBe(plain);
    setEventKind(null);
  });
  it("names the host instead of the couple for other kinds, in BM and in English, and never rewrites a typed name", () => {
    try {
      setEventKind("birthday");
      expect(t(line)).toBe("Tuan rumah sudah tutup kiriman. Anda masih boleh lihat dinding dan beri reaksi.");
      expect(t("Gambar {names}", { names: "Pengantin Baru" })).toBe("Gambar Pengantin Baru");
      setEventKind("corporate");
      expect(t("Kenangan yang diluluskan pengantin boleh dilihat oleh semua tetamu.")).toBe("Kenangan yang diluluskan penganjur boleh dilihat oleh semua tetamu.");
      setLang("en");
      expect(t("Pasangan telah menutup muat naik buat masa ini.")).toBe("The organiser has closed uploads for now.");
      setEventKind("open_house");
      expect(t("Pasangan telah menutup muat naik buat masa ini.")).toBe("The host has closed uploads for now.");
    } finally { setLang("ms"); setEventKind(null); }
  });
  it("offers the couple quiz on weddings only", () => {
    const quiz = [{ q: "Siapa lebih awal?", options: ["A", "B"], answer: 0 }];
    expect(quizFor({ quiz }, {})).toEqual(quiz);
    expect(quizFor({ kind: "wedding", quiz }, {})).toEqual(quiz);
    expect(quizFor({ kind: "birthday", quiz }, { quiz })).toEqual([]);
  });
});

import { hashtagFor } from "../src/lib/text";

describe("the automatic hashtag", () => {
  it("uses the couple's first names for a wedding and the whole name for one honoree", () => {
    expect(hashtagFor("Aiman Hakim", "Nur Alyana")).toBe("#AimanNur");
    expect(hashtagFor("Aiman", "Alyana")).toBe("#AimanAlyana");
    expect(hashtagFor("Hari Jadi Sofea", "")).toBe("#HariJadiSofea");
    expect(hashtagFor("Mei Ling", "")).toBe("#MeiLing");
    expect(hashtagFor("Majlis Makan Malam Tahunan Syarikat Contoh Berhad", "").length).toBeLessThanOrEqual(31);
    expect(hashtagFor("Majlis Makan Malam Tahunan Syarikat Contoh Berhad", "")).toBe("#MajlisMakanMalamTahunan");
  });

  it("gives a birthday event its meaningful name", async () => {
    const h = harness();
    const cookie = await h.signIn(`k-${uniq()}@example.com`);
    const { wedding } = await h.json(await create(h, cookie, { kind: "birthday", partner1: "Hari Jadi Sofea" }));
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    expect(event.hashtag).toBe("#HariJadiSofea");
  });
});

describe("the couple quiz for guests", () => {
  it("never sends the answers with the questions, and grades a pick on the server", async () => {
    const h = harness();
    const cookie = await h.signIn(`quiz-${uniq()}@example.com`);
    const { wedding } = await h.json(await create(h, cookie, { partner1: "Aiman", partner2: "Alyana" }));
    const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
    const quiz = [{ q: "Siapa lebih awal?", options: ["Aiman", "Alyana", "Sama"], answer: 2, note: "Selalu serentak." }, { q: "Warna kegemaran?", options: ["Biru", "Hijau"], answer: 0 }];
    expect((await h.call("PATCH", `/api/events/${event.id}`, { settings: { quiz } }, cookie)).status).toBe(200);
    const cfg = (await h.json(await h.call("GET", `/api/e/${event.slug}`))).event;
    expect(cfg.quiz).toEqual([{ q: "Siapa lebih awal?", options: ["Aiman", "Alyana", "Sama"] }, { q: "Warna kegemaran?", options: ["Biru", "Hijau"] }]);
    expect(JSON.stringify(cfg)).not.toContain("Selalu serentak");
    const pick = (i: number, choice: unknown) => h.call("POST", `/api/e/${event.slug}/quiz/${i}/answer`, { choice });
    expect(await h.json(await pick(0, 0))).toEqual({ right: false, answer: 2, note: "Selalu serentak." });
    expect(await h.json(await pick(0, 2))).toEqual({ right: true, answer: 2, note: "Selalu serentak." });
    expect(await h.json(await pick(1, 0))).toEqual({ right: true, answer: 0 });
    expect((await pick(5, 0)).status).toBe(404);
    expect((await pick(1, 7)).status).toBe(404);
    expect((await pick(0, "x")).status).toBe(400);
    // the couple still sees the answers in their own event
    const own = (await h.json(await h.call("GET", `/api/events/${event.id}`, undefined, cookie))).event;
    expect(own.settings.quiz[0].answer).toBe(2);
  });
});
