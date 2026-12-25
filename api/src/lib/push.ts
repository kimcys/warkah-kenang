// Who is told what by push notification. A notification can be read on a locked phone, so it never carries a guest's name, words or
// photo, nor a customer's details: only a count and the host's own event, or the kind of thing that waits for Warkah staff.
import BUSINESS from "../../../shared/business.json";
import { displayNames } from "../../../src/lib/names.js";
import { sendPush, type PushTarget, type VapidKeys } from "./webpush";

export type Lang = "ms" | "en";
export interface PushMessage { title: string; body: string; url: string; tag: string }
type Row = PushTarget & { lang: Lang };

/** During the event memories arrive by the second: a host hears about one event at most this often. */
export const PUSH_GAP = 10 * 60_000;
export const MAX_DEVICES = 10;

/** Null until both keys are set on the Worker; the app then hides everything about notifications. */
export function vapidKeys(env: Cloudflare.Env): VapidKeys | null {
  if (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY) return null;
  return { publicKey: env.VAPID_PUBLIC_KEY, privateKey: env.VAPID_PRIVATE_KEY, subject: `mailto:${BUSINESS.email}` };
}

export async function deliver(env: Cloudflare.Env, send: typeof fetch, rows: Row[], message: (lang: Lang) => PushMessage, now: number, topic?: string): Promise<number> {
  const keys = vapidKeys(env);
  if (!keys) return 0;
  const results = await Promise.all(rows.map(async (row) => {
    try {
      const result = await sendPush(send, row, JSON.stringify(message(row.lang)), keys, now, topic);
      if (result === "gone") await env.DB.prepare("DELETE FROM push_subscriptions WHERE endpoint = ?").bind(row.endpoint).run();
      return result === "sent";
    } catch (err) {
      console.error("push failed", (err as Error).message);
      return false;
    }
  }));
  return results.filter(Boolean).length;
}

const waiting = (n: number, lang: Lang) => lang === "en" ? `${n} ${n === 1 ? "memory" : "memories"} waiting for approval` : `${n} kenangan menunggu kelulusan`;

/** Tells the host of one event how many memories wait, if something new arrived and the last notification is old enough. */
async function flushEvent(env: Cloudflare.Env, send: typeof fetch, eventId: string, now: number): Promise<void> {
  const claim = await env.DB.prepare("UPDATE push_events SET due = 0, sent_at = ? WHERE event_id = ? AND due = 1 AND sent_at <= ? RETURNING event_id")
    .bind(now, eventId, now - PUSH_GAP).first(); // one winner when many guests send at once
  if (!claim) return;
  const event = await env.DB.prepare(
    "SELECT e.slug, e.name, w.partner1, w.partner2, w.owner_user_id AS owner, (SELECT COUNT(*) FROM memories m WHERE m.event_id = e.id AND m.status = 'pending' AND m.private = 0) AS n " +
      "FROM events e JOIN weddings w ON w.id = e.wedding_id WHERE e.id = ? AND e.deleted_at IS NULL"
  ).bind(eventId).first<{ slug: string; name: string; partner1: string; partner2: string; owner: string; n: number }>();
  if (!event?.n) return; // already looked at
  const rows = await env.DB.prepare("SELECT endpoint, p256dh, auth, lang FROM push_subscriptions WHERE user_id = ?").bind(event.owner).all<Row>();
  await deliver(env, send, rows.results, (lang) => ({
    title: waiting(event.n, lang), body: `${displayNames(event.partner1, event.partner2)} · ${event.name}`, url: `/${event.slug}/admin?tab=semakan`, tag: `pending-${eventId}`
  }), now, eventId.replace(/-/g, "").slice(0, 32));
}

/** A guest's memory waits for approval. Never throws: the guest's memory is already saved. */
export async function memoryWaiting(env: Cloudflare.Env, send: typeof fetch, eventId: string, now: number): Promise<void> {
  if (!vapidKeys(env)) return;
  try {
    // nothing is written for hosts who did not ask for notifications
    const marked = await env.DB.prepare(
      "INSERT INTO push_events (event_id, due) SELECT e.id, 1 FROM events e JOIN weddings w ON w.id = e.wedding_id " +
        "WHERE e.id = ? AND EXISTS (SELECT 1 FROM push_subscriptions p WHERE p.user_id = w.owner_user_id) ON CONFLICT(event_id) DO UPDATE SET due = 1"
    ).bind(eventId).run();
    if (marked.meta.changes) await flushEvent(env, send, eventId, now);
  } catch (err) { console.error("host push failed", (err as Error).message); }
}

/** Every ten minutes: the memories that arrived too soon after the last notification. */
export async function flushDue(env: Cloudflare.Env, send: typeof fetch, now: number): Promise<void> {
  if (!vapidKeys(env)) return;
  const due = await env.DB.prepare("SELECT event_id FROM push_events WHERE due = 1 AND sent_at <= ? ORDER BY sent_at LIMIT 100").bind(now - PUSH_GAP).all<{ event_id: string }>();
  for (const { event_id } of due.results) await flushEvent(env, send, event_id, now).catch((err) => console.error("host push failed", (err as Error).message));
}

const STAFF: Record<string, Record<Lang, string>> = {
  admin_new_wedding: { ms: "Pendaftaran baharu", en: "New sign-up" },
  admin_upgrade_request: { ms: "Permintaan naik taraf", en: "Upgrade request" },
  admin_payment: { ms: "Bayaran diterima", en: "Payment received" }
};

/** The same notices staff get by email. The role is read when sending, so a former admin hears nothing. Never throws. */
export async function pushAdmins(env: Cloudflare.Env, send: typeof fetch, notice: { kind: string; ref: string }, now: number): Promise<void> {
  const title = STAFF[notice.kind];
  if (!title || !vapidKeys(env)) return;
  try {
    const rows = await env.DB.prepare("SELECT p.endpoint, p.p256dh, p.auth, p.lang FROM push_subscriptions p JOIN users u ON u.id = p.user_id WHERE u.role = 'admin'").all<Row>();
    await deliver(env, send, rows.results, (lang) => ({
      title: title[lang], body: lang === "en" ? "Open Warkah Admin for details." : "Buka Admin Warkah untuk butiran.", url: "/app/admin", tag: `${notice.kind}-${notice.ref}`
    }), now);
  } catch (err) { console.error("staff push failed", (err as Error).message); }
}
