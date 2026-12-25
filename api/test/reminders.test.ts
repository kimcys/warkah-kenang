import { createExecutionContext, createScheduledController, env, waitOnExecutionContext } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";
import type { EmailMessage, EmailSender, SendOptions } from "../src/lib/email";
import { grantPackage } from "../src/lib/entitlements";
import { runDaily } from "../src/lib/daily";
import { sendExpiryReminders, sendRemovalReminders } from "../src/lib/reminders";
import worker from "../src/index";
import { harness, uniq } from "./helpers";

type H = ReturnType<typeof harness>;
const DAY = 86_400_000;

/** A sender that records what it was asked to send, and can be told to fail. */
function recorder(failures = 0) {
  const sent: { message: EmailMessage; options?: SendOptions }[] = [];
  let remaining = failures;
  const sender: EmailSender = {
    async send(message, options) {
      if (remaining-- > 0) throw new Error("provider down");
      sent.push({ message, options });
      return { id: `msg-${sent.length}` };
    }
  };
  return { sender, sent };
}

/** A wedding on 15 Jan 2027 (free package: the wall closes 3 days later), one event, and `memories` rows on it. */
async function setup(h: H, { pkg = "preview" as "preview" | "foto", memories = 3, status = "approved" } = {}) {
  const cookie = await h.signIn(`rem-${uniq()}@example.com`);
  const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana", weddingDate: "2027-01-15" }, cookie));
  if (pkg !== "preview") await grantPackage(env.DB, wedding.id, pkg, h.clock.now);
  const { event } = await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Majlis Resepsi" }, cookie));
  const owner = (await h.json(await h.call("GET", "/api/auth/me", undefined, cookie))).user.email as string;
  if (memories) {
    await env.DB.batch(Array.from({ length: memories }, (_, i) =>
      env.DB.prepare("INSERT INTO memories (id, event_id, type, message, status, created_at, expire_at) VALUES (?, ?, 'message', 'x', ?, ?, ?)")
        .bind(`rem-${uniq()}-${i}`, event.id, status, h.clock.now, event.expiresAt)));
  }
  return { cookie, wedding, event, owner, closes: event.expiresAt as number, removes: event.removesAt as number };
}
const logRows = (eventId: string) => env.DB.prepare("SELECT * FROM email_log WHERE kind = 'expiry_reminder' AND ref = ?").bind(eventId).all<any>().then((r) => r.results);

describe("expiry reminders", () => {
  it("emails the owner once, when the wall is about to close, with the date, the count and the links", async () => {
    const h = harness();
    const { event, wedding, owner, closes } = await setup(h);
    const { sender, sent } = recorder();
    const result = await sendExpiryReminders(env, sender, closes - DAY);
    expect(result).toEqual({ sent: 1, skipped: 0, failed: 0 });
    expect(sent).toHaveLength(1);
    const { message, options } = sent[0];
    expect(message.to).toBe(owner);
    expect(message.subject).toBe("Dinding kenangan Aiman & Alyana ditutup pada 18.01.2027");
    expect(message.text).toContain("3 kenangan");
    expect(message.text).toContain(`${env.PUBLIC_ORIGIN}/${event.slug}/admin`);
    expect(message.tags).toEqual([{ name: "kind", value: "expiry_reminder" }]);
    expect(options).toEqual({ idempotencyKey: `expiry-${event.id}` });
    expect(message.text).toContain(`${env.PUBLIC_ORIGIN}/app/upgrade/${wedding.id}`); // the free package can be extended
  });

  it("does not offer an upgrade to a wedding that already paid", async () => {
    const h = harness();
    const paid = await setup(h, { pkg: "foto" }); // the mid package: its wall closes 14 days after the event
    const { sender, sent } = recorder();
    await sendExpiryReminders(env, sender, paid.closes - DAY);
    const mine = sent.find((s) => s.message.to === paid.owner)!;
    expect(mine.message.subject).toContain("ditutup pada");
    expect(mine.message.text).not.toContain("/app/upgrade/");
    expect(mine.message.html).not.toContain("/app/upgrade/");
  });

  it("waits until the event is over, and stops once the wall has closed", async () => {
    const h = harness();
    const { closes, event, owner } = await setup(h);
    const { sender, sent } = recorder();
    const eventEnd = closes - 3 * DAY; // a free wall stays open 3 days after the majlis day
    expect((await sendExpiryReminders(env, sender, eventEnd - 1000)).sent).toBe(0); // the majlis is still on
    expect((await sendExpiryReminders(env, sender, closes + 1000)).sent).toBe(0); // too late: cleanup deletes it
    expect(sent.filter((s) => s.message.to === owner)).toHaveLength(0);
    expect((await sendExpiryReminders(env, sender, eventEnd + 1000)).sent).toBeGreaterThanOrEqual(1);
    expect(sent.find((s) => s.options?.idempotencyKey === `expiry-start-${event.id}`)).toBeTruthy();
  });

  it("tells the couple the morning after the event how long they have", async () => {
    const h = harness();
    const { closes, event, owner, wedding } = await setup(h);
    const { sender, sent } = recorder();
    const morning = closes - 3 * DAY + 4 * 3600_000; // 04:00 the next day, when the daily job runs
    await sendExpiryReminders(env, sender, morning);
    const mine = sent.filter((s) => s.message.to === owner);
    expect(mine).toHaveLength(1);
    expect(mine[0].message.subject).toBe("Dinding kenangan Aiman & Alyana dibuka sehingga 18.01.2027");
    expect(mine[0].message.text).toContain("16.03.2027"); // and when everything is deleted
    expect(mine[0].message.text).toContain("3 hari lagi");
    expect(mine[0].message.text).toContain("3 kenangan");
    expect(mine[0].message.text).toContain(`${env.PUBLIC_ORIGIN}/${event.slug}/admin`);
    expect(mine[0].message.text).toContain(`/app/upgrade/${wedding.id}`);
    expect(mine[0].message.tags).toEqual([{ name: "kind", value: "expiry_start" }]);
    expect(mine[0].options).toEqual({ idempotencyKey: `expiry-start-${event.id}` });
    await sendExpiryReminders(env, sender, morning + 3600_000);
    expect(sent.filter((s) => s.message.to === owner)).toHaveLength(1); // once
  });

  it("gives Premium three reminders: the morning after, a week before, and the last days", async () => {
    const h = harness();
    const { closes, event, owner } = await setup(h, { pkg: "foto" }); // open 14 days after the majlis day
    const { sender, sent } = recorder();
    const mine = () => sent.filter((s) => s.message.to === owner);
    await sendExpiryReminders(env, sender, closes - 14 * DAY + 4 * 3600_000);
    await sendExpiryReminders(env, sender, closes - 10 * DAY); // nothing new between them
    expect(mine().map((s) => s.message.tags![0].value)).toEqual(["expiry_start"]);
    await sendExpiryReminders(env, sender, closes - 6.5 * DAY);
    expect(mine()[1].message.subject).toBe("Tinggal 7 hari: dinding kenangan Aiman & Alyana ditutup pada 29.01.2027");
    expect(mine()[1].message.tags).toEqual([{ name: "kind", value: "expiry_week" }]);
    expect(mine()[1].options).toEqual({ idempotencyKey: `expiry-week-${event.id}` });
    await sendExpiryReminders(env, sender, closes - 6 * DAY); // still the same week: no repeat
    await sendExpiryReminders(env, sender, closes - 1.5 * DAY);
    expect(mine()[2].message.subject).toBe("Dinding kenangan Aiman & Alyana ditutup pada 29.01.2027");
    await sendExpiryReminders(env, sender, closes - 0.5 * DAY);
    expect(mine()).toHaveLength(3);
    expect(mine().every((s) => !s.message.text.includes("/app/upgrade/"))).toBe(true);
  });

  it("sends a free event only the morning-after and last-day reminders (its wall is open just 3 days)", async () => {
    const h = harness();
    const { closes, owner } = await setup(h);
    const { sender, sent } = recorder();
    await sendExpiryReminders(env, sender, closes - 3 * DAY + 4 * 3600_000);
    await sendExpiryReminders(env, sender, closes - 1.5 * DAY);
    await sendExpiryReminders(env, sender, closes - 0.5 * DAY);
    expect(sent.filter((s) => s.message.to === owner).map((s) => s.message.tags![0].value)).toEqual(["expiry_start", "expiry_reminder"]);
  });

  it("sends only the most urgent reminder when the job was late, never three at once", async () => {
    const h = harness();
    const { closes, event, owner } = await setup(h, { pkg: "foto" });
    const { sender, sent } = recorder();
    await sendExpiryReminders(env, sender, closes - DAY); // the first run happens in the last days
    await sendExpiryReminders(env, sender, closes - DAY + 3600_000);
    await sendExpiryReminders(env, sender, closes - 0.2 * DAY);
    const mine = sent.filter((s) => s.message.to === owner);
    expect(mine).toHaveLength(1);
    expect(mine[0].message.tags).toEqual([{ name: "kind", value: "expiry_reminder" }]);
    const rows = await env.DB.prepare("SELECT kind FROM email_log WHERE ref = ? ORDER BY kind").bind(event.id).all<{ kind: string }>();
    expect(rows.results.map((r) => r.kind)).toEqual(["expiry_reminder", "expiry_start", "expiry_week"]); // the other two are marked done
  });

  it("says nothing about a wall with nothing on it, or only rejected items", async () => {
    const h = harness();
    const empty = await setup(h, { memories: 0 });
    const rejected = await setup(h, { memories: 2, status: "rejected" });
    const { sender, sent } = recorder();
    await sendExpiryReminders(env, sender, empty.closes - DAY);
    expect(sent.filter((s) => s.message.to === empty.owner || s.message.to === rejected.owner)).toEqual([]);
  });

  it("sends once however many times the job runs, and records the provider's id", async () => {
    const h = harness();
    const { closes, event, owner } = await setup(h);
    const { sender, sent } = recorder();
    await sendExpiryReminders(env, sender, closes - DAY);
    const again = await sendExpiryReminders(env, sender, closes - DAY + 3600_000);
    expect(sent.filter((s) => s.message.to === owner)).toHaveLength(1);
    expect(again.skipped).toBeGreaterThanOrEqual(1);
    const rows = await logRows(event.id);
    expect(rows).toHaveLength(1);
    expect(rows[0].provider_id).toMatch(/^msg-/);
  });

  it("never sends twice when two runs overlap", async () => {
    const h = harness();
    const { closes, owner } = await setup(h);
    const { sender, sent } = recorder();
    await Promise.all([sendExpiryReminders(env, sender, closes - DAY), sendExpiryReminders(env, sender, closes - DAY)]);
    expect(sent.filter((s) => s.message.to === owner)).toHaveLength(1);
  });

  it("releases its claim when sending fails, so the next run tries again", async () => {
    const h = harness();
    const { closes, event, owner } = await setup(h);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const down = recorder(1000);
    const first = await sendExpiryReminders(env, down.sender, closes - DAY);
    expect(first.failed).toBeGreaterThanOrEqual(1);
    expect(await logRows(event.id)).toHaveLength(0);
    const up = recorder();
    await sendExpiryReminders(env, up.sender, closes - DAY + 3600_000);
    expect(up.sent.filter((s) => s.message.to === owner)).toHaveLength(1);
    expect(await logRows(event.id)).toHaveLength(1);
  });

  it("skips a deleted event, and lets one failing event not stop another", async () => {
    const h = harness();
    const gone = await setup(h);
    await h.call("DELETE", `/api/events/${gone.event.id}`, undefined, gone.cookie);
    const live = await setup(h);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const sent: string[] = [];
    const flaky: EmailSender = { async send(m) { if (m.to === gone.owner) throw new Error("x"); sent.push(m.to); return { id: "ok" }; } };
    await sendExpiryReminders(env, flaky, live.closes - DAY);
    expect(sent).toContain(live.owner);
    expect(sent).not.toContain(gone.owner);
  });

  it("reminds about each event of a wedding on its own schedule", async () => {
    const h = harness();
    const cookie = await h.signIn(`two-${uniq()}@example.com`);
    const { wedding } = await h.json(await h.call("POST", "/api/weddings", { partner1: "A", partner2: "B", weddingDate: "2027-01-15" }, cookie));
    await grantPackage(env.DB, wedding.id, "foto", h.clock.now);
    await env.DB.prepare("UPDATE entitlements SET event_slots = 2 WHERE wedding_id = ?").bind(wedding.id).run(); // a second event, to test each event's own schedule
    const akad = (await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Akad", date: "2027-01-15" }, cookie))).event;
    const resepsi = (await h.json(await h.call("POST", `/api/weddings/${wedding.id}/events`, { name: "Resepsi", date: "2027-04-15" }, cookie))).event;
    for (const e of [akad, resepsi]) await env.DB.prepare("INSERT INTO memories (id, event_id, type, message, status, created_at, expire_at) VALUES (?, ?, 'message', 'x', 'approved', ?, ?)").bind(`m-${e.id}`, e.id, h.clock.now, e.expiresAt).run();
    const { sender, sent } = recorder();
    await sendExpiryReminders(env, sender, akad.expiresAt - DAY);
    const mine = sent.filter((s) => s.options?.idempotencyKey === `expiry-${akad.id}` || s.options?.idempotencyKey === `expiry-${resepsi.id}`);
    expect(mine.map((s) => s.options!.idempotencyKey)).toEqual([`expiry-${akad.id}`]); // the April event is months away
  });
});

describe("the daily job", () => {
  it("skips reminders without email credentials, but still cleans up", async () => {
    const h = harness();
    const { closes, removes, event } = await setup(h);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const locked = await runDaily(env, closes + DAY); // the wall closed yesterday: locked, nothing deleted yet
    expect(locked.reminders).toBe("skipped");
    const kept = await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(event.id).first<{ n: number }>();
    expect(kept?.n).toBe(3);
    const result = await runDaily(env, removes + DAY); // day 60 has passed
    expect(result.reminders).toBe("skipped");
    expect(result.removalReminders).toBe("skipped");
    expect(result.removed.memories).toBeGreaterThanOrEqual(3);
    const left = await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(event.id).first<{ n: number }>();
    expect(left?.n).toBe(0);
  });

  it("sends reminders and cleans up in one run when email is configured", async () => {
    const h = harness();
    const { closes, event } = await setup(h);
    vi.spyOn(console, "log").mockImplementation(() => {});
    const result = await runDaily({ ...env, EMAIL_MODE: "fake" }, closes - DAY);
    expect(result.reminders).toMatchObject({ sent: expect.any(Number) });
    expect((result.reminders as { sent: number }).sent).toBeGreaterThanOrEqual(1);
    expect(await logRows(event.id)).toHaveLength(1);
  });
});

describe("the Worker's scheduled handler (what Cloudflare's cron actually calls)", () => {
  it("runs the reminders and the cleanup for the time it was scheduled, and emails once however often it fires", async () => {
    const h = harness();
    const { closes, event, owner } = await setup(h);
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    const fire = async (scheduledTime: number) => {
      const ctx = createExecutionContext();
      await worker.scheduled(createScheduledController({ scheduledTime, cron: "0 20 * * *" }), { ...env, EMAIL_MODE: "fake" }, ctx);
      await waitOnExecutionContext(ctx);
    };
    const reminderLines = () => log.mock.calls.map((c) => String(c[0])).filter((line) => line.includes("[fake email]") && line.includes(`to=${owner}`) && line.includes("ditutup pada"));

    await fire(closes - DAY);
    expect(reminderLines()).toHaveLength(1);
    expect(reminderLines()[0]).toContain("ditutup pada 18.01.2027");
    await fire(closes - DAY + 3600_000);
    expect(reminderLines()).toHaveLength(1);

    const count = async () => (await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ?").bind(event.id).first<{ n: number }>())?.n;
    await fire(closes + DAY); // the wall has closed: locked, kept for the couple to download
    expect(await count()).toBe(3);
    await fire(event.removesAt + DAY); // 60 days after the event: cleanup removes it
    expect(await count()).toBe(0);
  });
});

describe("the removal reminder (a week before day 60)", () => {
  const removalLog = (eventId: string) => env.DB.prepare("SELECT * FROM email_log WHERE kind = 'removal_reminder' AND ref = ?").bind(eventId).all<any>().then((r) => r.results);

  it("emails the owner once, 7 days before the data is removed, for a free or a paid event alike", async () => {
    const h = harness();
    for (const pkg of ["preview", "foto"] as const) {
      const { event, owner, removes } = await setup(h, { pkg });
      expect(removes).toBe(Date.parse("2027-03-16T23:59:59+08:00")); // 60 days after 15.01.2027, end of the day in Malaysia
      const { sender, sent } = recorder();
      const mine = () => sent.filter((s) => s.message.to === owner);
      await sendRemovalReminders(env, sender, removes - 8 * DAY); // not yet
      expect(mine()).toHaveLength(0);
      await sendRemovalReminders(env, sender, removes - 7 * DAY + 3600_000);
      expect(mine()).toHaveLength(1);
      const { message, options } = mine()[0];
      expect(message.subject).toBe("Kenangan Aiman & Alyana dipadam pada 16.03.2027");
      expect(message.text).toContain("3 kenangan");
      expect(message.text).toContain("7 hari");
      expect(message.text).toContain(`${env.PUBLIC_ORIGIN}/${event.slug}/admin`);
      expect(message.text).not.toContain("/app/upgrade/"); // an upgrade does not move this date
      expect(message.tags).toEqual([{ name: "kind", value: "removal_reminder" }]);
      expect(options).toEqual({ idempotencyKey: `removal-${event.id}` });
      await sendRemovalReminders(env, sender, removes - 3 * DAY);
      await Promise.all([sendRemovalReminders(env, sender, removes - DAY), sendRemovalReminders(env, sender, removes - DAY)]);
      expect(mine()).toHaveLength(1); // once, however often the job runs
      const rows = await removalLog(event.id);
      expect(rows).toHaveLength(1);
      expect(rows[0].provider_id).toMatch(/^msg-/);
    }
  });

  it("says nothing for an empty wall, a deleted event, or once the day has passed, and retries after a failed send", async () => {
    const h = harness();
    const empty = await setup(h, { memories: 0 });
    const gone = await setup(h);
    await h.call("DELETE", `/api/events/${gone.event.id}`, undefined, gone.cookie);
    const late = await setup(h);
    const { sender, sent } = recorder();
    await sendRemovalReminders(env, sender, late.removes + 1000); // too late: the cleanup is about to remove it
    expect(sent.filter((s) => s.message.to === late.owner)).toEqual([]);
    await sendRemovalReminders(env, sender, empty.removes - DAY);
    expect(sent.filter((s) => [empty.owner, gone.owner].includes(s.message.to))).toEqual([]);

    const retry = await setup(h);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const down = recorder(1000);
    await sendRemovalReminders(env, down.sender, retry.removes - 2 * DAY);
    expect(await removalLog(retry.event.id)).toHaveLength(0);
    const up = recorder();
    await sendRemovalReminders(env, up.sender, retry.removes - DAY);
    expect(up.sent.filter((s) => s.message.to === retry.owner)).toHaveLength(1);
  });

  it("is not confused with the wall-closing reminders: those stop once the wall has closed", async () => {
    const h = harness();
    const { closes, owner } = await setup(h, { pkg: "foto" });
    const { sender, sent } = recorder();
    await sendExpiryReminders(env, sender, closes + DAY); // memories now outlive the wall, but the closing reminders do not
    await sendRemovalReminders(env, sender, closes + DAY); // and day 60 is still far away
    expect(sent.filter((s) => s.message.to === owner)).toHaveLength(0);
  });
});
