const DAY = 86_400_000;
const DELETED_EVENT_GRACE = 30 * DAY; // soft-deleted events keep their data this long, for recovery by an admin

export interface CleanupResult {
  memories: number;
  files: number;
}

/** Deletes the files (R2 takes up to 1000 keys at a time) and then the rows of memories matching `select`. */
async function purge(env: Cloudflare.Env, select: string, bind: unknown[]): Promise<CleanupResult> {
  const out: CleanupResult = { memories: 0, files: 0 };
  for (let round = 0; round < 40; round++) {
    const rows = await env.DB.prepare(`${select} LIMIT 500`).bind(...bind).all<{ id: string; media_key: string | null }>();
    if (!rows.results.length) break;
    const keys = rows.results.map((r) => r.media_key).filter((k): k is string => !!k);
    if (keys.length) await env.MEDIA.delete(keys);
    const ids = rows.results.map((r) => r.id);
    const stmts: D1PreparedStatement[] = [];
    for (let i = 0; i < ids.length; i += 50) {
      const part = ids.slice(i, i + 50);
      stmts.push(env.DB.prepare(`DELETE FROM memories WHERE id IN (${part.map(() => "?").join(",")})`).bind(...part));
    }
    await env.DB.batch(stmts);
    out.memories += ids.length;
    out.files += keys.length;
  }
  return out;
}

/**
 * Daily job: removes memories (and their files) once their event's access window has ended, and those of events deleted more
 * than 30 days ago; also prunes counters, one-time codes and sessions that can no longer matter. Event rows are kept, because
 * a deleted event still counts against its wedding's event slots.
 */
export async function cleanup(env: Cloudflare.Env, now: number): Promise<CleanupResult> {
  const expired = await purge(env, "SELECT id, media_key FROM memories WHERE expire_at < ?", [now]);
  const deleted = await purge(
    env,
    "SELECT m.id, m.media_key FROM memories m JOIN events e ON e.id = m.event_id WHERE e.deleted_at IS NOT NULL AND e.deleted_at < ?",
    [now - DELETED_EVENT_GRACE]
  );
  await env.DB.batch([
    env.DB.prepare("DELETE FROM rate_limits WHERE window_start < ?").bind(now - 2 * DAY),
    env.DB.prepare("DELETE FROM otp_codes WHERE expires_at < ?").bind(now - DAY),
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now),
    env.DB.prepare("DELETE FROM email_log WHERE kind = 'otp' AND sent_at < ?").bind(now - 30 * DAY)
  ]);
  const total = { memories: expired.memories + deleted.memories, files: expired.files + deleted.files };
  console.log("cleanup", JSON.stringify(total));
  return total;
}
