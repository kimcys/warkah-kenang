import type { EmailMessage, EmailSender } from "./email";

/** A message for Warkah staff: what happened (so it is sent once per `kind` + `ref`) and the email itself. */
export interface AdminNotice {
  /** What happened, e.g. "admin_new_wedding". */
  kind: string;
  /** What it happened to (a wedding or order id, with a day for requests that can repeat). Together with `kind` it makes the notice once-only. */
  ref: string;
  content: Omit<EmailMessage, "to">;
}

/**
 * Emails every account with the admin role about something staff should act on (a new free sign-up, someone asking to upgrade, a payment).
 * Best effort by design: it never throws, so the sign-up or payment it reports can never fail because an email did. The email_log row is claimed
 * before sending (unique on kind and ref), so a repeat or an overlapping call does not email the staff twice; if nothing could be sent the
 * claim is released.
 */
export async function notifyAdmins(env: Cloudflare.Env, getSender: (env: Cloudflare.Env) => EmailSender, notice: AdminNotice, now: number, push?: (notice: AdminNotice) => Promise<void>): Promise<void> {
  const db = env.DB;
  let claimed: string | null = null;
  try {
    claimed = crypto.randomUUID();
    const claim = await db
      .prepare("INSERT INTO email_log (id, user_id, kind, ref, provider_id, sent_at) VALUES (?, NULL, ?, ?, NULL, ?) ON CONFLICT DO NOTHING")
      .bind(claimed, notice.kind, notice.ref, now)
      .run();
    if (claim.meta.changes === 0) return; // already told
    await push?.(notice); // the same news on the phones of staff who switched notifications on (never throws)
    const admins = await db.prepare("SELECT id, email FROM users WHERE role = 'admin' ORDER BY created_at").all<{ id: string; email: string }>();
    if (!admins.results.length) throw new Error("no admin accounts");
    const sender = getSender(env);
    let delivered = 0;
    for (const admin of admins.results) {
      try {
        const sent = await sender.send({ to: admin.email, ...notice.content }, { idempotencyKey: `${notice.kind}-${notice.ref}-${admin.id}` });
        if (!delivered) await db.prepare("UPDATE email_log SET provider_id = ? WHERE id = ?").bind(sent.id, claimed).run();
        delivered++;
      } catch (err) {
        console.error("admin notice not sent to one admin", notice.kind, (err as Error).message);
      }
    }
    if (!delivered) throw new Error("no admin could be emailed");
  } catch (err) {
    console.error("admin notice failed", notice.kind, (err as Error).message);
    if (claimed) await db.prepare("DELETE FROM email_log WHERE id = ?").bind(claimed).run().catch(() => {});
  }
}
