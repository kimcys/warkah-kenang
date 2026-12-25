import { displayNames, kindOf } from "../../../shared/event-kinds";
import { dateLabel, myDate } from "../../../shared/access";
import type { EmailSender } from "./email";
import { expiryReminderEmail, removalReminderEmail, uploadsClosingEmail, type ReminderStage } from "./emails";
import { UPLOAD_WINDOW } from "../../../shared/access";
import { eventExpiresAt, eventRemovesAt } from "./views";
import type { EntitlementRow, EventRow, WeddingRow } from "./rows";

const DAY = 86_400_000;
/** The last-days reminder goes out when the wall closes within this long (a free event's window is only 3 days, so it gets one day). */
export const REMINDER_WINDOW = 2 * DAY;
export const FREE_REMINDER_WINDOW = 1 * DAY;
/** The "a week left" reminder, only for packages that stay open longer than this. */
export const WEEK_WINDOW = 7 * DAY;
/** The last call before the event's data is removed (REMOVAL_DAYS after the event, every package). */
export const REMOVAL_REMINDER_WINDOW = 7 * DAY;

export interface ReminderResult {
  sent: number;
  skipped: number;
  failed: number;
}

/** Each reminder is logged under its own kind, so it is sent once. "expiry_reminder" is the last-days one (its name predates the others). */
const KIND: Record<ReminderStage, string> = { final: "expiry_reminder", week: "expiry_week", start: "expiry_start" };
const KEY: Record<ReminderStage, (eventId: string) => string> = { final: (id) => `expiry-${id}`, week: (id) => `expiry-week-${id}`, start: (id) => `expiry-start-${id}` };

/**
 * Emails the couple before an event's wall closes, so nobody learns about it afterwards: the morning after the event ("you have N days"), a
 * week before the wall closes, and in the last days. Each one also says when everything is deleted (a later date: see sendRemovalReminders).
 * Only the most urgent reminder that applies is sent, and the less urgent ones are marked done, so a late first run never sends three at
 * once. An event with nothing on its wall is not mentioned. The email_log row is claimed BEFORE sending (the unique index on kind and ref
 * makes that atomic), so overlapping runs cannot send twice; if the send fails the claim is released and tomorrow's run tries again.
 */
export async function sendExpiryReminders(env: Cloudflare.Env, sender: EmailSender, now: number): Promise<ReminderResult> {
  const out: ReminderResult = { sent: 0, skipped: 0, failed: 0 };
  const due = await env.DB
    .prepare(
      "SELECT m.event_id, COUNT(*) AS n FROM memories m JOIN events e ON e.id = m.event_id " +
        "WHERE m.status != 'rejected' AND e.removed_at IS NULL GROUP BY m.event_id"
    )
    .all<{ event_id: string; n: number }>();

  for (const row of due.results) {
    const event = await env.DB.prepare("SELECT * FROM events WHERE id = ? AND deleted_at IS NULL").bind(row.event_id).first<EventRow>();
    const wedding = event ? await env.DB.prepare("SELECT * FROM weddings WHERE id = ?").bind(event.wedding_id).first<WeddingRow>() : null;
    const ent = wedding ? await env.DB.prepare("SELECT * FROM entitlements WHERE wedding_id = ?").bind(wedding.id).first<EntitlementRow>() : null;
    const owner = wedding ? await env.DB.prepare("SELECT id, email FROM users WHERE id = ?").bind(wedding.owner_user_id).first<{ id: string; email: string }>() : null;
    if (!event || !wedding || !ent || !owner) { out.skipped++; continue; }

    // The wall's own window (memories now stay past it, until the removal day, so it is worked out here rather than read off them).
    const closesAt = eventExpiresAt(event, wedding, ent.access_days);
    if (now > closesAt) continue; // already closed: what is left is the removal reminder's job
    // Which reminders apply now, most urgent first.
    const untilClose = closesAt - now;
    const eventEnded = now >= closesAt - ent.access_days * DAY; // the access window starts at the end of the majlis day
    const applicable: ReminderStage[] = [];
    if (untilClose <= (ent.access_days <= 3 ? FREE_REMINDER_WINDOW : REMINDER_WINDOW)) applicable.push("final");
    if (ent.access_days > 7 && untilClose <= WEEK_WINDOW) applicable.push("week");
    if (eventEnded) applicable.push("start");
    if (!applicable.length) continue; // not time yet
    const stage = applicable[0];

    const claim = await claimLog(env, owner.id, KIND[stage], event.id, now);
    if (!claim) { out.skipped++; continue; } // already reminded at this stage (or a more urgent one is waiting on it)
    // The stages below this one are now pointless; mark them so they never fire later.
    for (const lower of applicable.slice(1)) await claimLog(env, owner.id, KIND[lower], event.id, now, "superseded");

    const origin = env.PUBLIC_ORIGIN.replace(/\/$/, "");
    const message = expiryReminderEmail({
      stage,
      daysLeft: Math.max(1, Math.ceil(untilClose / DAY)),
      names: displayNames(wedding.partner1, wedding.partner2),
      kind: kindOf(wedding.kind),
      eventName: event.name,
      closesOn: dateLabel(myDate(closesAt)),
      removesOn: dateLabel(myDate(eventRemovesAt(event, wedding))),
      memories: row.n,
      dashboardUrl: `${origin}/${event.slug}/admin`,
      upgradeUrl: ent.package === "preview" ? `${origin}/app/upgrade/${wedding.id}` : undefined
    });
    try {
      const sent = await sender.send({ to: owner.email, ...message }, { idempotencyKey: KEY[stage](event.id) });
      await env.DB.prepare("UPDATE email_log SET provider_id = ? WHERE id = ?").bind(sent.id, claim).run();
      out.sent++;
    } catch (err) {
      await env.DB.prepare("DELETE FROM email_log WHERE id = ?").bind(claim).run(); // let the next run try again
      for (const lower of applicable.slice(1)) await env.DB.prepare("DELETE FROM email_log WHERE kind = ? AND ref = ? AND provider_id = 'superseded'").bind(KIND[lower], event.id).run();
      console.error("expiry reminder failed", event.id, (err as Error).message);
      out.failed++;
    }
  }
  return out;
}

/**
 * Emails the couple once, a week before their event's data is removed (REMOVAL_DAYS after the event, the same for every package): the wall
 * has long been closed, and this is the last call to download. Same rules as the other reminders: only events with something on the wall,
 * claimed in email_log before sending (kind "removal_reminder"), released if the send fails. A run after the removal day sends nothing.
 */
export async function sendRemovalReminders(env: Cloudflare.Env, sender: EmailSender, now: number): Promise<ReminderResult> {
  const out: ReminderResult = { sent: 0, skipped: 0, failed: 0 };
  const rows = await env.DB
    .prepare(
      "SELECT e.*, w.partner1 AS w_p1, w.partner2 AS w_p2, w.kind AS w_kind, w.owner_user_id AS w_owner, w.wedding_date AS w_date, w.created_at AS w_created, " +
        "(SELECT COUNT(*) FROM memories m WHERE m.event_id = e.id AND m.status != 'rejected') AS n " +
        "FROM events e JOIN weddings w ON w.id = e.wedding_id WHERE e.deleted_at IS NULL AND e.removed_at IS NULL"
    )
    .all<EventRow & { w_p1: string; w_p2: string; w_kind: string; w_owner: string; w_date: string | null; w_created: number; n: number }>();

  for (const r of rows.results) {
    const removesAt = eventRemovesAt(r, { wedding_date: r.w_date, created_at: r.w_created } as WeddingRow);
    if (!r.n || now > removesAt || removesAt - now > REMOVAL_REMINDER_WINDOW) continue; // nothing to save, too late, or not yet
    const owner = await env.DB.prepare("SELECT id, email FROM users WHERE id = ?").bind(r.w_owner).first<{ id: string; email: string }>();
    if (!owner) { out.skipped++; continue; }
    const claim = await claimLog(env, owner.id, "removal_reminder", r.id, now);
    if (!claim) { out.skipped++; continue; } // already sent
    const origin = env.PUBLIC_ORIGIN.replace(/\/$/, "");
    const message = removalReminderEmail({
      names: displayNames(r.w_p1, r.w_p2),
      kind: kindOf(r.w_kind),
      eventName: r.name,
      removesOn: dateLabel(myDate(removesAt)),
      daysLeft: Math.ceil((removesAt - now) / DAY),
      memories: r.n,
      dashboardUrl: `${origin}/${r.slug}/admin?tab=muat`
    });
    try {
      const sent = await sender.send({ to: owner.email, ...message }, { idempotencyKey: `removal-${r.id}` });
      await env.DB.prepare("UPDATE email_log SET provider_id = ? WHERE id = ?").bind(sent.id, claim).run();
      out.sent++;
    } catch (err) {
      await env.DB.prepare("DELETE FROM email_log WHERE id = ?").bind(claim).run(); // let the next run try again
      console.error("removal reminder failed", r.id, (err as Error).message);
      out.failed++;
    }
  }
  return out;
}

/** Claims a reminder for an event. Returns the log row's id, or null when that reminder was already claimed. */
async function claimLog(env: Cloudflare.Env, userId: string, kind: string, eventId: string, now: number, providerId: string | null = null): Promise<string | null> {
  const id = crypto.randomUUID();
  const res = await env.DB
    .prepare("INSERT INTO email_log (id, user_id, kind, ref, provider_id, sent_at) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING")
    .bind(id, userId, kind, eventId, providerId, now)
    .run();
  return res.meta.changes === 0 ? null : id;
}

/**
 * Emails the couple the morning of the last day guests can upload (see UPLOAD_WINDOW): it closes tonight. It does not depend on there being
 * memories (a couple with an empty wall needs it most), only on uploads being switched on and the event having a date. Once per event.
 */
export async function sendUploadClosingReminders(env: Cloudflare.Env, sender: EmailSender, now: number): Promise<ReminderResult> {
  const out: ReminderResult = { sent: 0, skipped: 0, failed: 0 };
  const lastDay = myDate(now - UPLOAD_WINDOW.daysAfter * DAY); // events whose majlis day is this many days ago close tonight
  const rows = await env.DB
    .prepare(
      "SELECT e.*, w.partner1 AS w_p1, w.partner2 AS w_p2, w.kind AS w_kind, w.owner_user_id AS w_owner, w.wedding_date AS w_date, w.created_at AS w_created, w.id AS w_id, ent.access_days AS ent_days, ent.package AS ent_package " +
        "FROM events e JOIN weddings w ON w.id = e.wedding_id JOIN entitlements ent ON ent.wedding_id = w.id " +
        "WHERE e.deleted_at IS NULL AND e.accepting_uploads = 1 AND COALESCE(date(e.starts_at / 1000 + 28800, 'unixepoch'), w.wedding_date) = ?"
    )
    .bind(lastDay)
    .all<EventRow & { w_p1: string; w_p2: string; w_kind: string; w_owner: string; w_date: string | null; w_created: number; w_id: string; ent_days: number; ent_package: string }>();

  for (const r of rows.results) {
    const keptUntil = eventExpiresAt(r, { wedding_date: r.w_date, created_at: r.w_created } as WeddingRow, r.ent_days);
    if (now > keptUntil) { out.skipped++; continue; }
    const owner = await env.DB.prepare("SELECT id, email FROM users WHERE id = ?").bind(r.w_owner).first<{ id: string; email: string }>();
    if (!owner) { out.skipped++; continue; }
    const claim = await claimLog(env, owner.id, "uploads_closing", r.id, now);
    if (!claim) { out.skipped++; continue; }
    const count = await env.DB.prepare("SELECT COUNT(*) AS n FROM memories WHERE event_id = ? AND status != 'rejected'").bind(r.id).first<{ n: number }>();
    const origin = env.PUBLIC_ORIGIN.replace(/\/$/, "");
    const message = uploadsClosingEmail({
      names: displayNames(r.w_p1, r.w_p2),
      kind: kindOf(r.w_kind),
      eventName: r.name,
      closesOn: dateLabel(myDate(now)), // it closes tonight
      keptUntil: dateLabel(myDate(keptUntil)),
      removesOn: dateLabel(myDate(eventRemovesAt(r, { wedding_date: r.w_date, created_at: r.w_created } as WeddingRow))),
      memories: count?.n ?? 0,
      dashboardUrl: `${origin}/${r.slug}/admin`,
      guestUrl: `${origin}/${r.slug}`
    });
    try {
      const sent = await sender.send({ to: owner.email, ...message }, { idempotencyKey: `uploads-closing-${r.id}` });
      await env.DB.prepare("UPDATE email_log SET provider_id = ? WHERE id = ?").bind(sent.id, claim).run();
      out.sent++;
    } catch (err) {
      await env.DB.prepare("DELETE FROM email_log WHERE id = ?").bind(claim).run(); // tomorrow's run is too late to say "tonight", but it is retried today if the job runs again
      console.error("uploads closing reminder failed", r.id, (err as Error).message);
      out.failed++;
    }
  }
  return out;
}
