// Warkah Kenang media Worker: guests upload photo / voice blobs, the wall reads them back.
//
//   PUT /upload/<slug>/<id>.<ext>   body = the file     -> 201 { path }   (refuses to overwrite)
//   GET /m/<slug>/<id>.<ext>        -> the file (immutable, cached)
//
// Keys are random ids that only appear in Firestore documents: pending items are readable only by the couple,
// approved ones by everyone, so an unapproved file is never linked from anywhere guests can see.
// Deleting (14 / 30 day expiry) is done by a scheduled job, not by this endpoint.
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

const json = (body, status, headers) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });

export default {
  async fetch(request, env) {
    const headers = cors(request, env);
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    const url = new URL(request.url);

    if (request.method === "PUT" && url.pathname.startsWith("/upload/")) {
      if (headers["Access-Control-Allow-Origin"] === "null") return json({ error: "origin" }, 403, headers);
      const key = url.pathname.slice("/upload/".length);
      const m = KEY.exec(key);
      if (!m) return json({ error: "bad key" }, 400, headers);
      const ext = m[3];
      const type = (request.headers.get("Content-Type") || "").split(";")[0];
      const wanted = TYPES[ext];
      const isAudio = wanted.startsWith("audio/");
      if (isAudio ? !type.startsWith("audio/") : type !== wanted) return json({ error: "bad type" }, 415, headers);
      const max = Number(env.MAX_BYTES);
      if (Number(request.headers.get("Content-Length") || 0) > max) return json({ error: "too large" }, 413, headers);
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
};
