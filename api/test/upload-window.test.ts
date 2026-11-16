import { env } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";
import { UPLOAD_WINDOW, uploadWindow } from "../../shared/access";
import type { EmailMessage, EmailSender } from "../src/lib/email";
import { grantPackage } from "../src/lib/entitlements";
import { sendUploadClosingReminders } from "../src/lib/reminders";
import { harness, uniq } from "./helpers";

type H = ReturnType<typeof harness>;
const at = (ymd: string, hm = "12:00") => Date.parse(`${ymd}T${hm}:00+08:00`);
const DATE = "2027-01-15"; // the majlis day

async function setup(h: H, pkg: "preview" | "foto" = "foto") {
  const cookie = await h.signIn(`win-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: DATE }, cookie));
  if (pkg !== "preview") await grantPackage(env.DB, wedding.id, pkg, h.clock.now);
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis" }, cookie));
  return { cookie, wedding, event };
}
const send = (h: H, slug: string, n: number | string = 0) => h.upload(`/api/e/${slug}/memories`, { type: "message", name: "Siti", message: `ucapan ${n}`, clientId: `c-${uniq()}-${n}` }, null);
const cfg = async (h: H, slug: string) => (await h.json(await h.call("GET", `/api/e/${slug}`))).event;

describe("uploadWindow (the rule itself)", () => {
  it("is not open until the day before, limited that day, open on the day and two days after, then ended", () => {
    expect(UPLOAD_WINDOW).toEqual({ daysBefore: 1, earlyCap: 10, daysAfter: 2 });
    const phase = (d: string, hm?: string) => uploadWindow(DATE, at(d, hm)).phase;
    expect(phase("2027-01-13", "23:59")).toBe("not_yet");
    expect(phase("2027-01-14", "00:00")).toBe("early");
    expect(phase("2027-01-14", "23:59")).toBe("early");
    expect(phase("2027-01-15", "00:00")).toBe("open");
    expect(phase("2027-01-16")).toBe("open");
    expect(phase("2027-01-17", "23:59")).toBe("open");
    expect(phase("2027-01-18", "00:00")).toBe("ended");
  });
  it("treats an event with no date as always open", () => {
    expect(uploadWindow(null, 0)).toEqual({ phase: "open", opensAt: null, closesAt: null });
  });
});

describe("guest uploads follow the schedule", () => {
  it("refuses guests before the day before, and says why", async () => {
    const h = harness();
    const { event } = await setup(h);
    h.clock.now = at("2027-01-13");
    const res = await send(h, event.slug);
    expect(res.status).toBe(403);
    expect(await h.json(res)).toEqual({ error: "uploads_not_yet" });
    expect(await cfg(h, event.slug)).toMatchObject({ uploadsOpen: false, uploadsPhase: "not_yet", uploadsOpensOn: "14.01.2027", uploadsClosesOn: "17.01.2027" });
    expect(await h.json(await h.call("GET", `/api/e/${event.slug}/capacity`))).toMatchObject({ open: false, phase: "not_yet" });
  });

  it("lets guests send only 10 the day before, then asks them to come back on the day", async () => {
    const h = harness();
    const { event } = await setup(h);
    h.clock.now = at("2027-01-14");
    expect(await cfg(h, event.slug)).toMatchObject({ uploadsOpen: true, uploadsPhase: "early", uploadsEarlyCap: 10 });
    expect(await h.json(await h.call("GET", `/api/e/${event.slug}/capacity`))).toMatchObject({ open: true, phase: "early", earlyLeft: 10 });
    for (let i = 0; i < 10; i++) expect((await send(h, event.slug, i)).status).toBe(201);
    const eleventh = await send(h, event.slug, 10);
    expect(eleventh.status).toBe(403);
    expect(await h.json(eleventh)).toEqual({ error: "early_limit" });
    expect(await h.json(await h.call("GET", `/api/e/${event.slug}/capacity`))).toMatchObject({ phase: "early", earlyLeft: 0 });
  });

  it("is unlimited on the day (within the package) and still open the two days after", async () => {
    const h = harness();
    const { event } = await setup(h);
    h.clock.now = at("2027-01-14");
    for (let i = 0; i < 10; i++) await send(h, event.slug, i);
    h.clock.now = at(DATE, "09:00");
    expect(await cfg(h, event.slug)).toMatchObject({ uploadsOpen: true, uploadsPhase: "open" });
    for (let i = 10; i < 16; i++) expect((await send(h, event.slug, i)).status).toBe(201); // past the early ceiling
    h.clock.now = at("2027-01-17", "23:30");
    expect((await send(h, event.slug, "late")).status).toBe(201);
  });

  it("closes after the third day, but a lost reply can still be retried and the wall stays readable", async () => {
    const h = harness();
    const { event } = await setup(h);
    h.clock.now = at(DATE);
    const clientId = `retry-${uniq()}`;
    const first = await h.upload(`/api/e/${event.slug}/memories`, { type: "message", message: "doa", clientId }, null);
    expect(first.status).toBe(201);
    h.clock.now = at("2027-01-18", "00:30");
    const refused = await send(h, event.slug, "after");
    expect(refused.status).toBe(403);
    expect(await h.json(refused)).toEqual({ error: "uploads_ended" });
    const retry = await h.upload(`/api/e/${event.slug}/memories`, { type: "message", message: "doa", clientId }, null);
    expect(retry.status).toBe(200); // the receipt for what was already accepted
    expect((await h.json(retry)).duplicate).toBe(true);
    expect((await h.call("GET", `/api/e/${event.slug}/memories`)).status).toBe(200);
    expect(await cfg(h, event.slug)).toMatchObject({ uploadsOpen: false, uploadsPhase: "ended" });
  });

  it("keeps saying 'closed by the couple' when they switched uploads off", async () => {
    const h = harness();
    const { event, cookie } = await setup(h);
    await h.call("PATCH", `/api/events/${event.id}`, { acceptingUploads: false }, cookie);
    h.clock.now = at(DATE);
    expect(await h.json(await send(h, event.slug))).toEqual({ error: "uploads_closed" });
  });

  it("does not bind the couple's own uploads", async () => {
    const h = harness();
    const { event, cookie } = await setup(h);
    h.clock.now = at("2027-01-01"); // weeks before
    const fd = new FormData();
    fd.set("type", "message"); fd.set("message", "dari pengantin");
    const res = await h.app.request(`https://kenang.test/api/events/${event.id}/memories`, { method: "POST", headers: { Cookie: cookie, "cf-connecting-ip": h.ip }, body: fd }, env);
    expect(res.status).toBe(201);
  });

  it("the early ceiling counts guests only, not the couple's own memories", async () => {
    const h = harness();
    const { event, cookie } = await setup(h);
    h.clock.now = at("2027-01-14");
    for (let i = 0; i < 3; i++) {
      const fd = new FormData(); fd.set("type", "message"); fd.set("message", `pengantin ${i}`);
      await h.app.request(`https://kenang.test/api/events/${event.id}/memories`, { method: "POST", headers: { Cookie: cookie, "cf-connecting-ip": h.ip }, body: fd }, env);
    }
    expect(await h.json(await h.call("GET", `/api/e/${event.slug}/capacity`))).toMatchObject({ earlyLeft: 10 });
  });
});

/** A sender that records what it was asked to send. */
function recorder(failures = 0) {
  const sent: EmailMessage[] = [];
  let remaining = failures;
  const sender: EmailSender = { async send(m) { if (remaining-- > 0) throw new Error("provider down"); sent.push(m); return { id: `msg-${sent.length}` }; } };
  return { sender, sent };
}

describe("the 'uploads close tonight' email", () => {
  it("goes to the couple on the last upload day, in both languages, with the dates and links, once", async () => {
    const h = harness();
    const { event } = await setup(h);
    const owner = (await env.DB.prepare("SELECT u.email FROM users u JOIN weddings w ON w.owner_user_id = u.id JOIN events e ON e.wedding_id = w.id WHERE e.id = ?").bind(event.id).first<{ email: string }>())!.email;
    const { sender, sent } = recorder();
    const morning = at("2027-01-17", "04:00");
    await sendUploadClosingReminders(env, sender, morning);
    const mine = sent.filter((m) => m.to === owner);
    expect(mine).toHaveLength(1);
    expect(mine[0].subject).toBe("Muat naik tetamu Aiman & Alyana ditutup malam ini");
    for (const part of [mine[0].text, mine[0].html!]) {
      expect(part).toContain("17.01.2027"); // closes tonight
      expect(part).toContain("29.01.2027"); // kept until (14 days after the majlis day)
    }
    expect(mine[0].text).toContain("Uploads close tonight");
    expect(mine[0].text).toContain(`${env.PUBLIC_ORIGIN}/${event.slug}/admin`);
    expect(mine[0].text).toContain(`${env.PUBLIC_ORIGIN}/${event.slug}\n`);
    expect(mine[0].tags).toEqual([{ name: "kind", value: "uploads_closing" }]);
    await sendUploadClosingReminders(env, sender, morning + 3600_000);
    expect(sent.filter((m) => m.to === owner)).toHaveLength(1);
  });

  it("is not sent on other days, when the couple already switched uploads off, or for a deleted event", async () => {
    const h = harness();
    const open = await setup(h);
    const off = await setup(h);
    await h.call("PATCH", `/api/events/${off.event.id}`, { acceptingUploads: false }, off.cookie);
    const gone = await setup(h);
    await h.call("DELETE", `/api/events/${gone.event.id}`, undefined, gone.cookie);
    const { sender, sent } = recorder();
    for (const day of ["2027-01-14", "2027-01-15", "2027-01-16", "2027-01-18"]) await sendUploadClosingReminders(env, sender, at(day, "04:00"));
    expect(sent).toEqual([]);
    await sendUploadClosingReminders(env, sender, at("2027-01-17", "04:00"));
    const subjects = sent.map((m) => m.subject);
    expect(subjects).toHaveLength(1); // only the open one (the other two events belong to other owners and stay silent)
    void open;
  });

  it("is sent even when the wall is empty, and a failed send is retried by the next run", async () => {
    const h = harness();
    const { event } = await setup(h, "preview");
    vi.spyOn(console, "error").mockImplementation(() => {});
    const down = recorder(1000);
    const first = await sendUploadClosingReminders(env, down.sender, at("2027-01-17", "04:00"));
    expect(first.failed).toBeGreaterThanOrEqual(1);
    const up = recorder();
    await sendUploadClosingReminders(env, up.sender, at("2027-01-17", "05:00"));
    expect(up.sent.length).toBeGreaterThanOrEqual(1);
    expect(up.sent[0].text).toContain("0 kenangan");
    const rows = await env.DB.prepare("SELECT COUNT(*) AS n FROM email_log WHERE kind = 'uploads_closing' AND ref = ?").bind(event.id).first<{ n: number }>();
    expect(rows?.n).toBe(1);
  });
});
