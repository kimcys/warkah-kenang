import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/index";
import { flushDue, PUSH_GAP } from "../src/lib/push";
import { encrypt, fromB64u, isPushEndpoint, toB64u, vapidHeader } from "../src/lib/webpush";
import { grantTestAdmin, ogg, uniq } from "./helpers";

const RFC = {
  p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg",
  devicePrivate: "q1dXpw3UpT5VOmu_cf_v6ih07Aems3njxI-JWgLcM94",
  publicKey: "BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8", privateKey: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw", salt: "DGv6ra1nlYgDCS1FRnbzlw"
};
const VAPID = { ...env, VAPID_PUBLIC_KEY: RFC.publicKey, VAPID_PRIVATE_KEY: RFC.privateKey } as Cloudflare.Env;

/** What the phone does with a message: the receiving half of RFC 8291. */
async function open(body: Uint8Array) {
  const hkdf = async (salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) =>
    new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));
  const t = (s: string) => new TextEncoder().encode(s), curve = { name: "ECDH", namedCurve: "P-256" };
  const salt = body.slice(0, 16), sender = body.slice(21, 86), device = fromB64u(RFC.p256dh);
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: toB64u(device.slice(1, 33)), y: toB64u(device.slice(33)), d: RFC.devicePrivate }, curve, false, ["deriveBits"]);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: await crypto.subtle.importKey("raw", sender, curve, false, []) } as any, key, 256));
  const ikm = await hkdf(fromB64u(RFC.auth), shared, new Uint8Array([...t("WebPush: info\0"), ...device, ...sender]), 32);
  const aes = await crypto.subtle.importKey("raw", await hkdf(salt, ikm, t("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["decrypt"]);
  const plain = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: await hkdf(salt, ikm, t("Content-Encoding: nonce\0"), 12) }, aes, body.slice(86)));
  return JSON.parse(new TextDecoder().decode(plain.slice(0, -1)));
}

let seq = 0;
function world(bindings = VAPID) {
  const clock = { now: 1_800_000_000_000 }, mail: { text: string }[] = [], ip = `10.77.${Math.floor(++seq / 250)}.${seq % 250}`;
  const pushed: { endpoint: string; body: Uint8Array; headers: Headers }[] = [], status = { code: 201 };
  const pushFetch = (async (url: string, init: RequestInit) => { pushed.push({ endpoint: url, body: init.body as Uint8Array, headers: new Headers(init.headers) }); return new Response(null, { status: status.code }); }) as unknown as typeof fetch;
  const app = createApp({ email: () => ({ send: async (m) => (mail.push(m), { id: "x" }) }), payments: () => { throw new Error("none"); }, now: () => clock.now, pushFetch });
  const call = (method: string, path: string, body?: unknown, cookie = "") => app.request(`https://kenang.test${path}`, { method, headers: { "Content-Type": "application/json", "cf-connecting-ip": ip, Cookie: cookie }, body: body === undefined ? undefined : JSON.stringify(body) }, bindings);
  const signIn = async (email: string) => {
    clock.now += 61_000; // the gap between two codes for one address
    await call("POST", "/api/auth/otp/request", { email });
    const res = await call("POST", "/api/auth/otp/verify", { email, code: mail.at(-1)!.text.match(/\d{6}/)![0] });
    return (res.headers.get("set-cookie") ?? "").split(";")[0];
  };
  const wish = async (slug: string, extra: Record<string, string> = {}, file?: File) => {
    const form = new FormData();
    for (const [k, val] of Object.entries({ type: "message", name: "Mak Long", message: "Tahniah rahsia", ...extra })) form.set(k, val);
    if (file) form.set("file", file);
    const res = await app.request(`https://kenang.test/api/e/${slug}/memories`, { method: "POST", headers: { "cf-connecting-ip": ip }, body: form }, bindings);
    expect(res.status).toBe(201);
  };
  const json = async (res: Response | Promise<Response>) => (await (await res).json()) as any;
  const host = async () => {
    const email = `push-${uniq()}@example.com`, cookie = await signIn(email);
    const { wedding } = await json(call("POST", "/api/weddings", { partner1: "Aiman", partner2: "Alyana" }, cookie));
    await bindings.DB.prepare("UPDATE entitlements SET package = 'foto' WHERE wedding_id = ?").bind(wedding.id).run(); // no three-memory limit
    const { event } = await json(call("POST", `/api/weddings/${wedding.id}/events`, { name: "Resepsi" }, cookie));
    return { email, cookie, event };
  };
  const device = () => ({ endpoint: `https://fcm.googleapis.com/fcm/send/${uniq()}${uniq()}`, p256dh: RFC.p256dh, auth: RFC.auth, lang: "ms" });
  const devices = async (endpoint: string) => (await bindings.DB.prepare("SELECT COUNT(*) AS n FROM push_subscriptions WHERE endpoint = ?").bind(endpoint).first<{ n: number }>())!.n;
  return { clock, pushed, status, pushFetch, call, signIn, wish, json, host, device, devices, mail };
}

describe("web push messages", () => {
  it("encrypts exactly as the RFC 8291 example", async () => {
    expect(toB64u(await encrypt(RFC, "When I grow up, I want to be a watermelon", RFC))).toBe(
      "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN");
  });
  it("signs for the push service it is sent to", async () => {
    const header = await vapidHeader("https://web.push.apple.com/abc", { ...RFC, subject: "mailto:x@example.com" }, 1_800_000_000_000);
    const [, head, body, signature] = header.match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=/)!;
    expect(JSON.parse(new TextDecoder().decode(fromB64u(body)))).toEqual({ aud: "https://web.push.apple.com", exp: 1_800_043_200, sub: "mailto:x@example.com" });
    const key = await crypto.subtle.importKey("raw", fromB64u(RFC.publicKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    expect(await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, fromB64u(signature), new TextEncoder().encode(`${head}.${body}`))).toBe(true);
  });
  it("only ever calls the browsers' push services", () => {
    for (const ok of ["https://fcm.googleapis.com/fcm/send/x", "https://web.push.apple.com/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-sg2p.notify.windows.com/w/?token=x"]) expect(isPushEndpoint(ok), ok).toBe(true);
    for (const bad of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com:8443/x", "https://fcm.googleapis.com.evil.test/x", "https://evilpush.apple.com/x", "https://localhost/x", "https://u:p@fcm.googleapis.com/x", "nope"]) expect(isPushEndpoint(bad), bad).toBe(false);
  });
});

describe("a host's notifications", () => {
  it("says it works, then how many memories wait, without a guest's name or words", async () => {
    const w = world(), h = await w.host(), d = w.device();
    expect((await w.call("POST", "/api/push/subscriptions", d, h.cookie)).status).toBe(201);
    expect((await open(w.pushed[0].body)).title).toBe("Notifikasi dihidupkan");
    await w.wish(h.event.slug);
    expect(w.pushed).toHaveLength(2);
    const note = await open(w.pushed[1].body);
    expect(note).toMatchObject({ title: "1 kenangan menunggu kelulusan", body: "Aiman & Alyana · Resepsi", url: `/${h.event.slug}/admin?tab=semakan` });
    expect(JSON.stringify(note)).not.toMatch(/Mak Long|rahsia/);
    expect(w.pushed[1].headers.get("Topic")).toMatch(/^[\w-]{1,32}$/);
  });
  it("waits ten minutes before the next one, then counts them all", async () => {
    const w = world(), h = await w.host();
    await w.call("POST", "/api/push/subscriptions", { ...w.device(), lang: "en" }, h.cookie);
    await Promise.all([w.wish(h.event.slug), w.wish(h.event.slug), w.wish(h.event.slug)]);
    expect(w.pushed).toHaveLength(2);
    await flushDue(VAPID, w.pushFetch, w.clock.now + PUSH_GAP - 1);
    expect(w.pushed).toHaveLength(2);
    await w.wish(h.event.slug);
    await flushDue(VAPID, w.pushFetch, w.clock.now + PUSH_GAP);
    await flushDue(VAPID, w.pushFetch, w.clock.now + 3 * PUSH_GAP);
    expect(w.pushed).toHaveLength(3);
    expect((await open(w.pushed[2].body)).title).toBe("4 memories waiting for approval");
  });
  it("is silent for private wishes and for hosts who did not ask", async () => {
    const w = world(), h = await w.host();
    await w.wish(h.event.slug);
    expect(await env.DB.prepare("SELECT 1 FROM push_events WHERE event_id = ?").bind(h.event.id).first()).toBeNull();
    await w.call("POST", "/api/push/subscriptions", w.device(), h.cookie);
    await w.wish(h.event.slug, { type: "voice", message: "", private: "1" }, ogg());
    expect(w.pushed).toHaveLength(1);
  });
  it("still saves the memory when the push service fails, and forgets a device that is gone", async () => {
    const w = world(), h = await w.host(), d = w.device();
    await w.call("POST", "/api/push/subscriptions", d, h.cookie);
    w.status.code = 500; await w.wish(h.event.slug);
    expect(await w.devices(d.endpoint)).toBe(1);
    w.clock.now += PUSH_GAP; w.status.code = 410; await w.wish(h.event.slug);
    expect(await w.devices(d.endpoint)).toBe(0);
  });
  it("stops on that device when signing out, when its session is ended, and everywhere on log out everywhere", async () => {
    const w = world(), h = await w.host(), a = w.device(), b = w.device();
    await w.call("POST", "/api/push/subscriptions", a, h.cookie);
    const second = await w.signIn(h.email);
    await w.call("POST", "/api/push/subscriptions", b, second);
    await w.call("POST", "/api/auth/logout", {}, second);
    expect([await w.devices(a.endpoint), await w.devices(b.endpoint)]).toEqual([1, 0]);
    const third = await w.signIn(h.email);
    const { sessions } = await w.json(w.call("GET", "/api/auth/security", undefined, third));
    await w.call("DELETE", `/api/auth/sessions/${sessions.find((s: any) => !s.is_current).public_id}`, undefined, third);
    expect(await w.devices(a.endpoint)).toBe(0);
    await w.call("POST", "/api/push/subscriptions", a, third);
    await w.call("POST", "/api/auth/logout-all", {}, third);
    expect(await w.devices(a.endpoint)).toBe(0);
  });
  it("never passes from one account to another on a shared device", async () => {
    const w = world(), first = await w.host(), next = await w.host(), d = w.device();
    await w.call("POST", "/api/push/subscriptions", d, first.cookie);
    expect(await w.json(w.call("POST", "/api/push/subscriptions", { ...d, renew: true }, first.cookie))).toEqual({ on: true });
    await w.call("DELETE", "/api/push/subscriptions", { endpoint: d.endpoint }, next.cookie);
    expect(await w.devices(d.endpoint)).toBe(1);
    expect(await w.json(w.call("POST", "/api/push/subscriptions", { ...d, renew: true }, next.cookie))).toEqual({ on: false });
    expect(await w.devices(d.endpoint)).toBe(0);
  });
  it("keeps the ten newest devices and refuses bad input", async () => {
    const w = world(), h = await w.host(), all = Array.from({ length: 11 }, w.device);
    for (const d of all) { w.clock.now += 1; await w.call("POST", "/api/push/subscriptions", d, h.cookie); }
    expect([await w.devices(all[0].endpoint), await w.devices(all[1].endpoint)]).toEqual([0, 1]);
    for (const bad of [{ endpoint: "https://example.com/x" }, { p256dh: "AAAA" }, { auth: "%%" }, { lang: "zh" }]) expect((await w.call("POST", "/api/push/subscriptions", { ...w.device(), ...bad }, h.cookie)).status).toBe(400);
    expect((await w.call("GET", "/api/push/key")).status).toBe(401);
  });
  it("stays off until the keys are set", async () => {
    const w = world(env), h = await w.host();
    expect(await w.json(w.call("GET", "/api/push/key", undefined, h.cookie))).toEqual({ key: null });
    expect((await w.call("POST", "/api/push/subscriptions", w.device(), h.cookie)).status).toBe(503);
    await w.wish(h.event.slug);
    expect(w.pushed).toHaveLength(0);
  });
});

describe("staff notifications", () => {
  it("reach staff only, once, without the customer's details", async () => {
    const w = world(), email = `staff-${uniq()}@example.com`, cookie = await w.signIn(email), d = w.device();
    await grantTestAdmin(email);
    await w.call("POST", "/api/push/subscriptions", d, cookie);
    w.pushed.length = 0;
    const h = await w.host();
    const mine = w.pushed.filter((p) => p.endpoint === d.endpoint);
    expect(mine).toHaveLength(1);
    const note = await open(mine[0].body);
    expect(note).toMatchObject({ title: "Pendaftaran baharu", url: "/app/admin" });
    expect(JSON.stringify(note)).not.toMatch(/Aiman|Alyana|@/);
    await env.DB.prepare("UPDATE users SET role = 'couple' WHERE email = ?").bind(email).run();
    await w.host();
    expect(w.pushed.filter((p) => p.endpoint === d.endpoint)).toHaveLength(1);
    expect(h.event.slug).toBeTruthy();
  });
});
