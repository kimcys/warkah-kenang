// Warkah Kenang media Worker: guests upload photo / voice blobs, the wall reads them back.
//
//   PUT /upload/<slug>/<id>.<ext>   body = the file     -> 201 { path }   (refuses to overwrite)
//   GET /m/<slug>/<id>.<ext>        -> the file (immutable, cached)
//
//   Photos + voice up to MAX_BYTES; video messages and boomerangs (.webm / .mp4 sent as video/*) up to VIDEO_MAX_BYTES.
// Keys are random ids that only appear in Firestore documents: pending items are readable only by the couple,
// approved ones by everyone, so an unapproved file is never linked from anywhere guests can see.
// Uploads are accepted only for known events (bundled in expiry.json, or created in /studio and read from Firestore)
// and before their access window ends.
// Deleting (14 / 30 day expiry) is the daily scheduled job below, not an endpoint.
import EXPIRY from "../expiry.json";
const TYPES = { jpg: "image/jpeg", webm: "audio/webm", mp4: "audio/mp4", m4a: "audio/mp4", ogg: "audio/ogg" };
const KEY = /^([a-z0-9][a-z0-9-]{1,40})\/([A-Za-z0-9-]{8,64})\.(jpg|webm|mp4|m4a|ogg)$/;

function cors(request, env) {
  const origin = request.headers.get("Origin") || "";
  const ok = env.ALLOWED_ORIGINS.split(",").map((s) => s.trim()).includes(origin);
  return {
    "Access-Control-Allow-Origin": ok ? origin : "null",
    "Access-Control-Allow-Methods": "GET, PUT, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

// Expiry (epoch ms, or null = never) of an event, undefined if there is no such event. Bundled events first; everything
// else comes from the public config doc events/<slug>/settings/event that /studio writes. Cached briefly at the edge.
async function expiryOf(slug, env, ctx) {
  if (slug in EXPIRY) return EXPIRY[slug];
  const url = `https://firestore.googleapis.com/v1/projects/${env.FIRESTORE_PROJECT}/databases/(default)/documents/events/${slug}/settings/event`;
  const cache = caches.default;
  const cacheKey = new Request(url);
  let res = await cache.match(cacheKey);
  if (!res) {
    res = await fetch(url);
    if (res.status === 200 || res.status === 404) {
      const copy = new Response(res.body, res);
      copy.headers.set("Cache-Control", res.status === 200 ? "max-age=60" : "max-age=10");
      ctx.waitUntil(cache.put(cacheKey, copy.clone()));
      res = copy;
    }
  }
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`firestore ${res.status}`);
  const v = (await res.json()).fields?.expiresAt;
  if (!v || "nullValue" in v) return null;
  return Number(v.integerValue ?? v.doubleValue);
}

const json = (body, status, headers) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });

export default {
  async fetch(request, env, ctx) {
    const headers = cors(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const url = new URL(request.url);

    if (request.method === "PUT" && url.pathname.startsWith("/upload/")) {
      if (headers["Access-Control-Allow-Origin"] === "null") return json({ error: "origin" }, 403, headers);
      const key = url.pathname.slice("/upload/".length);
      const m = KEY.exec(key);
      if (!m) return json({ error: "bad key" }, 400, headers);
      const ext = m[3];
      const slug = m[1];
      let expiry;
      try { expiry = await expiryOf(slug, env, ctx); } catch { return json({ error: "try again" }, 503, { ...headers, "Retry-After": "5" }); }
      if (expiry === undefined) return json({ error: "unknown event" }, 403, headers);
      if (expiry !== null && Date.now() > expiry) return json({ error: "expired" }, 410, headers);
      const type = (request.headers.get("Content-Type") || "").split(";")[0];
      const wanted = TYPES[ext];
      // webm / mp4 carry either a voice note (audio/*) or a video message / boomerang (video/*, larger cap)
      const isMedia = wanted.startsWith("audio/");
      const isVideo = isMedia && type.startsWith("video/");
      if (isMedia ? !(type.startsWith("audio/") || (isVideo && (ext === "webm" || ext === "mp4"))) : type !== wanted) return json({ error: "bad type" }, 415, headers);
      const max = Number(isVideo ? env.VIDEO_MAX_BYTES : env.MAX_BYTES);
      if (Number(request.headers.get("Content-Length") || 0) > max) return json({ error: "too large" }, 413, headers);
      // Cheap checks first; the limiters only count requests that passed them, so junk cannot burn a guest's allowance.
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const [byIp, byEvent] = await Promise.all([env.LIMIT_IP.limit({ key: ip }), env.LIMIT_EVENT.limit({ key: slug })]);
      if (!byIp.success || !byEvent.success) return json({ error: "slow down" }, 429, { ...headers, "Retry-After": "60" });
      const body = await request.arrayBuffer();
      if (body.byteLength === 0 || body.byteLength > max) return json({ error: "size" }, 413, headers);
      const put = await env.BUCKET.put(`events/${key}`, body, { httpMetadata: { contentType: type }, onlyIf: { etagDoesNotMatch: "*" } });
      if (!put) return json({ error: "exists" }, 409, headers);
      return json({ path: `events/${key}` }, 201, headers);
    }

    if (request.method === "GET" && url.pathname.startsWith("/m/")) {
      const key = url.pathname.slice("/m/".length);
      if (!KEY.test(key)) return new Response("Not found", { status: 404, headers });
      const object = await env.BUCKET.get(`events/${key}`);
      if (!object) return new Response("Not found", { status: 404, headers });
      return new Response(object.body, {
        headers: { ...headers, "Content-Type": object.httpMetadata?.contentType || "application/octet-stream", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff" }
      });
    }

    return new Response("Warkah Kenang media", { status: 200, headers });
  }

  ,

  // Daily cron (wrangler.toml): delete the media of events whose access window has passed, and files left under slugs
  // that are not (or no longer) in expiry.json once they are a week old. Firestore documents go by their own TTL.
  async scheduled(event, env, ctx) {
    ctx.waitUntil(cleanup(env, Date.now(), ctx));
  }
};

export async function cleanup(env, now, ctx = { waitUntil() {} }) {
  const WEEK = 7 * 24 * 60 * 60 * 1000;
  const removed = {};
  const top = await env.BUCKET.list({ prefix: "events/", delimiter: "/", limit: 1000 });
  for (const prefix of top.delimitedPrefixes) {
    const slug = prefix.split("/")[1];
    let expiry;
    try { expiry = await expiryOf(slug, env, ctx); } catch { continue; }   // cannot tell: delete nothing
    let cursor;
    do {
      const page = await env.BUCKET.list({ prefix, cursor, limit: 1000 });
      const doomed = page.objects.filter((o) => (expiry === undefined ? now - o.uploaded.getTime() > WEEK : expiry !== null && now > expiry));
      if (doomed.length) {
        await env.BUCKET.delete(doomed.map((o) => o.key));
        removed[slug] = (removed[slug] || 0) + doomed.length;
      }
      cursor = page.truncated ? page.cursor : undefined;
    } while (cursor);
  }
  console.log("cleanup removed", JSON.stringify(removed));
  return removed;
}
