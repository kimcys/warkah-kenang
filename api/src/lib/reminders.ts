import { dateLabel, myDate } from "../../../shared/access";
import type { EmailSender } from "./email";
import { expiryReminderEmail } from "./emails";
import type { EntitlementRow, EventRow, WeddingRow } from "./rows";

const DAY = 86_400_000;
/** A wall is reminded about when it closes within this long. The job runs daily, so each event is caught once. */
export const REMINDER_WINDOW = 2 * DAY;

export interface ReminderResult {
  sent: number;
  skipped: number;
  failed: number;
}

/**
 * Emails the couple once, shortly before an event's wall closes and its memories are deleted, so nobody learns about it afterwards.
 * An event with nothing on its wall is not mentioned. The email_log row is claimed BEFORE sending (the unique index on kind and
 * ref makes that atomic), so overlapping runs cannot send twice; if the send fails the claim is released and tomorrow's run tries again.
 */
export async function sendExpiryReminders(env: Cloudflare.Env, sender: EmailSender, now: number): Promise<ReminderResult> {
  const out: ReminderResult = { sent: 0, skipped: 0, failed: 0 };
  const due = await env.DB
    .prepare(
      "SELECT event_id, MIN(expire_at) AS closes_at, COUNT(*) AS n FROM memories " +
        "WHERE status != 'rejected' AND expire_at > ? AND expire_at <= ? GROUP BY event_id"
    )
    .bind(now, now + REMINDER_WINDOW)
    .all<{ event_id: string; closes_at: number; n: number }>();

  for (const row of due.results) {
    const event = await env.DB.prepare("SELECT * FROM events WHERE id = ? AND deleted_at IS NULL").bind(row.event_id).first<EventRow>();
    const wedding = event ? await env.DB.prepare("SELECT * FROM weddings WHERE id = ?").bind(event.wedding_id).first<WeddingRow>() : null;
    const ent = wedding ? await env.DB.prepare("SELECT * FROM entitlements WHERE wedding_id = ?").bind(wedding.id).first<EntitlementRow>() : null;
    const owner = wedding ? await env.DB.prepare("SELECT id, email FROM users WHERE id = ?").bind(wedding.owner_user_id).first<{ id: string; email: string }>() : null;
    if (!event || !wedding || !ent || !owner) { out.skipped++; continue; }

    const logId = crypto.randomUUID();
    const claim = await env.DB
      .prepare("INSERT INTO email_log (id, user_id, kind, ref, provider_id, sent_at) VALUES (?, ?, 'expiry_reminder', ?, NULL, ?) ON CONFLICT DO NOTHING")
      .bind(logId, owner.id, event.id, now)
      .run();
    if (claim.meta.changes === 0) { out.skipped++; continue; } // already reminded

    const origin = env.PUBLIC_ORIGIN.replace(/\/$/, "");
    const message = expiryReminderEmail({
      names: `${wedding.partner1} & ${wedding.partner2}`,
      eventName: event.name,
      closesOn: dateLabel(myDate(row.closes_at)),
      memories: row.n,
      dashboardUrl: `${origin}/${event.slug}/admin`,
      upgradeUrl: ent.package === "preview" ? `${origin}/app/upgrade/${wedding.id}` : undefined
    });
    try {
      const sent = await sender.send({ to: owner.email, ...message }, { idempotencyKey: `expiry-${event.id}` });
      await env.DB.prepare("UPDATE email_log SET provider_id = ? WHERE id = ?").bind(sent.id, logId).run();
      out.sent++;
    } catch (err) {
      await env.DB.prepare("DELETE FROM email_log WHERE id = ?").bind(logId).run(); // let the next run try again
      console.error("expiry reminder failed", event.id, (err as Error).message);
      out.failed++;
    }
  }
  return out;
}
