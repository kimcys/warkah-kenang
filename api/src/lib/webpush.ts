// Web push with nothing but WebCrypto: the message is encrypted for one device (RFC 8291, aes128gcm) and signed with our VAPID key
// (RFC 8292), so the push service (Google, Apple, Mozilla, Microsoft) can deliver it but not read it.
import { randomToken } from "./crypto";

export interface PushTarget { endpoint: string; p256dh: string; auth: string }
export interface VapidKeys { publicKey: string; privateKey: string; subject: string }

const text = new TextEncoder();
const concat = (...parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
};
export const toB64u = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (ch) => ch.charCodeAt(0));

/** Only the browsers' own push services. The address comes from the browser, so anything else would let a caller aim our server at any site. */
export function isPushEndpoint(value: string): boolean {
  let url: URL;
  try { url = new URL(value); } catch { return false; }
  if (url.protocol !== "https:" || url.port || url.username || url.password) return false;
  return url.hostname === "fcm.googleapis.com" || [".push.apple.com", ".push.services.mozilla.com", ".notify.windows.com"].some((end) => url.hostname.endsWith(end));
}

async function hkdf(salt: Uint8Array, ikm: Uint8Array, info: Uint8Array, bytes: number) {
  const key = await crypto.subtle.importKey("raw", ikm, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, key, bytes * 8));
}

/** A P-256 private key from its raw parts (`publicKey` is the uncompressed point). */
const privateJwk = (publicKey: string, d: string) => {
  const point = fromB64u(publicKey);
  return { kty: "EC", crv: "P-256", x: toB64u(point.slice(1, 33)), y: toB64u(point.slice(33, 65)), d };
};

/** `fixed` (the sender's one-time key and the salt) is for the RFC's worked example in the tests; real messages always use fresh ones. */
export async function encrypt(target: Pick<PushTarget, "p256dh" | "auth">, message: string, fixed?: { publicKey: string; privateKey: string; salt: string }): Promise<Uint8Array> {
  const curve = { name: "ECDH", namedCurve: "P-256" };
  let senderKey: CryptoKey, senderPublic: Uint8Array;
  if (fixed) {
    senderKey = await crypto.subtle.importKey("jwk", privateJwk(fixed.publicKey, fixed.privateKey), curve, false, ["deriveBits"]);
    senderPublic = fromB64u(fixed.publicKey);
  } else {
    const pair = (await crypto.subtle.generateKey(curve, true, ["deriveBits"])) as CryptoKeyPair;
    senderKey = pair.privateKey;
    senderPublic = new Uint8Array((await crypto.subtle.exportKey("raw", pair.publicKey)) as ArrayBuffer);
  }
  const salt = fixed ? fromB64u(fixed.salt) : crypto.getRandomValues(new Uint8Array(16));
  const devicePublic = fromB64u(target.p256dh);
  const deviceKey = await crypto.subtle.importKey("raw", devicePublic, curve, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: deviceKey } as unknown as SubtleCryptoDeriveKeyAlgorithm, senderKey, 256));
  const ikm = await hkdf(fromB64u(target.auth), shared, concat(text.encode("WebPush: info\0"), devicePublic, senderPublic), 32);
  const cek = await hkdf(salt, ikm, text.encode("Content-Encoding: aes128gcm\0"), 16);
  const nonce = await hkdf(salt, ikm, text.encode("Content-Encoding: nonce\0"), 12);
  const aes = await crypto.subtle.importKey("raw", cek, "AES-GCM", false, ["encrypt"]);
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, aes, concat(text.encode(message), new Uint8Array([2]))));
  return concat(salt, new Uint8Array([0, 0, 16, 0, senderPublic.length]), senderPublic, body);
}

export async function vapidHeader(endpoint: string, keys: VapidKeys, now: number): Promise<string> {
  const part = (value: unknown) => toB64u(text.encode(JSON.stringify(value)));
  const unsigned = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: keys.subject })}`;
  const key = await crypto.subtle.importKey("jwk", privateJwk(keys.publicKey, keys.privateKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signature = new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, text.encode(unsigned)));
  return `vapid t=${unsigned}.${toB64u(signature)}, k=${keys.publicKey}`;
}

/** "gone" = the device unsubscribed or removed the app, so its row should be deleted. */
export async function sendPush(send: typeof fetch, target: PushTarget, message: string, keys: VapidKeys, now: number, topic?: string): Promise<"sent" | "gone" | "failed"> {
  if (!isPushEndpoint(target.endpoint)) return "gone";
  const res = await send(target.endpoint, {
    method: "POST", redirect: "manual", signal: AbortSignal.timeout(10_000),
    headers: {
      Authorization: await vapidHeader(target.endpoint, keys, now), "Content-Encoding": "aes128gcm", "Content-Type": "application/octet-stream",
      TTL: "43200", Urgency: "high", Topic: topic ?? randomToken(24) // a newer message with the same topic replaces one still waiting for the phone
    },
    body: await encrypt(target, message)
  });
  await res.body?.cancel();
  if (res.status === 404 || res.status === 410) return "gone";
  if (!res.ok) console.error("push refused", new URL(target.endpoint).hostname, res.status);
  return res.ok ? "sent" : "failed";
}
