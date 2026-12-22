import { env } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { ChipProvider } from "../src/lib/payments/chip";
import { providerFromEnv } from "../src/lib/payments";
import { FakeProvider } from "../src/lib/payments/fake";

const PURCHASE_ID = "7a1f3c52-9d0e-4f6b-8a2c-1e5d4b3a2c10";
const ORDER_ID = "0b6a7c1e-5d3f-4e2a-9c8b-aa11bb22cc33";

async function keypair() {
  const pair = (await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"])) as CryptoKeyPair;
  const spki = new Uint8Array((await crypto.subtle.exportKey("spki", pair.publicKey)) as ArrayBuffer);
  const b64 = btoa(String.fromCharCode(...spki)).match(/.{1,64}/g)!.join("\n");
  return { pair, pem: `-----BEGIN PUBLIC KEY-----\n${b64}\n-----END PUBLIC KEY-----` };
}

async function sign(pair: CryptoKeyPair, body: string) {
  const sig = new Uint8Array(await crypto.subtle.sign("RSASSA-PKCS1-v1_5", pair.privateKey, new TextEncoder().encode(body)));
  return btoa(String.fromCharCode(...sig));
}

const bytes = (s: string) => new TextEncoder().encode(s).buffer as ArrayBuffer;

function purchase(over: Record<string, unknown> = {}) {
  return { id: PURCHASE_ID, status: "paid", reference: ORDER_ID, is_test: false, purchase: { total: 7900, currency: "MYR" }, ...over };
}

/** A fake CHIP: records requests, serves the public key and a purchase. */
function fakeChip(opts: { pem: string; purchase?: object; retrieveStatus?: number; keys?: string[] }) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const keys = opts.keys ?? [opts.pem];
  let keyFetches = 0;
  const f = (async (url: string, init?: RequestInit) => {
    calls.push({ url, init });
    if (url.endsWith("/public_key/")) return new Response(JSON.stringify(keys[Math.min(keyFetches++, keys.length - 1)]), { status: 200 });
    if (url.endsWith("/purchases/") && init?.method === "POST") return new Response(JSON.stringify({ id: PURCHASE_ID, checkout_url: "https://gate.chip-in.asia/p/abc/", status: "created" }), { status: 201 });
    if (url.includes("/purchases/")) return new Response(JSON.stringify(opts.purchase ?? purchase()), { status: opts.retrieveStatus ?? 200 });
    return new Response("nope", { status: 404 });
  }) as unknown as typeof fetch;
  return { f, calls };
}

const chipWith = (f: typeof fetch, allowTest = false) => new ChipProvider({ apiKey: "sk_test", brandId: "brand-1", allowTest, fetch: f });

describe("ChipProvider.createCheckout", () => {
  it("posts the purchase the way CHIP documents it", async () => {
    const { pem } = await keypair();
    const { f, calls } = fakeChip({ pem });
    const out = await chipWith(f).createCheckout({
      orderId: ORDER_ID, amountSen: 7900, description: "Warkah Kenang: Kenang Foto", email: "a@example.com",
      successRedirect: "https://k.test/ok", failureRedirect: "https://k.test/no", callbackUrl: "https://k.test/api/billing/webhook/chip"
    });
    expect(out).toEqual({ providerRef: PURCHASE_ID, checkoutUrl: "https://gate.chip-in.asia/p/abc/" });
    expect(calls[0].url).toBe("https://gate.chip-in.asia/api/v1/purchases/");
    expect((calls[0].init!.headers as any).Authorization).toBe("Bearer sk_test");
    const body = JSON.parse(calls[0].init!.body as string);
    expect(body).toMatchObject({
      brand_id: "brand-1",
      client: { email: "a@example.com" },
      purchase: { currency: "MYR", products: [{ name: "Warkah Kenang: Kenang Foto", price: 7900, quantity: 1 }] },
      reference: ORDER_ID,
      success_callback: "https://k.test/api/billing/webhook/chip",
      success_redirect: "https://k.test/ok",
      failure_redirect: "https://k.test/no"
    });
    expect(body.purchase.success_callback).toBeUndefined(); // CHIP ignores it there
    // the CHIP page in Malay, a cancelled payment back to the same "not paid" page, and the request named as Warkah Kenang's
    expect(body).toMatchObject({ cancel_redirect: "https://k.test/no", creator_agent: "Warkah Kenang" });
    expect(body.purchase.language).toBe("ms");
  });

  it("throws when CHIP refuses", async () => {
    const f = (async () => new Response("bad", { status: 400 })) as unknown as typeof fetch;
    await expect(chipWith(f).createCheckout({ orderId: ORDER_ID, amountSen: 1, description: "x", email: "a@b.co", successRedirect: "", failureRedirect: "", callbackUrl: "" })).rejects.toThrow("chip_create_400");
  });
});

describe("ChipProvider.verifyWebhook", () => {
  const callback = JSON.stringify({ id: PURCHASE_ID, event_type: "purchase.paid", status: "paid" });

  async function verify(opts: { purchase?: object; retrieveStatus?: number; tamper?: boolean; noHeader?: boolean; body?: string; wrongKey?: boolean }) {
    const { pair, pem } = await keypair();
    const other = await keypair();
    const { f, calls } = fakeChip({ pem: opts.wrongKey ? other.pem : pem, purchase: opts.purchase, retrieveStatus: opts.retrieveStatus });
    const body = opts.body ?? callback;
    const signature = await sign(pair, body);
    const headers = new Headers(opts.noHeader ? {} : { "X-Signature": signature });
    const sent = opts.tamper ? body.replace("paid", "pAid") : body;
    const result = await chipWith(f).verifyWebhook(bytes(sent), headers);
    return { result, calls };
  }

  it("accepts a signed callback and reads the truth from CHIP, not from the payload", async () => {
    const { result, calls } = await verify({});
    expect(result).toEqual({ eventId: `chip:${PURCHASE_ID}:paid`, providerRef: PURCHASE_ID, orderId: ORDER_ID, status: "paid", amountSen: 7900, currency: "MYR", isTest: false });
    expect(calls.some((c) => c.url === `https://gate.chip-in.asia/api/v1/purchases/${PURCHASE_ID}/`)).toBe(true);
  });

  it("rejects a missing signature, a bad signature and a tampered body without asking CHIP about the purchase", async () => {
    for (const opts of [{ noHeader: true }, { wrongKey: true }, { tamper: true }]) {
      const { result, calls } = await verify(opts);
      expect(result).toBeNull();
      expect(calls.some((c) => c.url.includes(`/purchases/${PURCHASE_ID}`))).toBe(false);
    }
  });

  it("a callback that claims 'paid' cannot grant anything when CHIP says it is not paid", async () => {
    const { result } = await verify({ purchase: purchase({ status: "created" }) });
    expect(result?.status).toBe("pending");
  });

  it("maps CHIP statuses", async () => {
    const map: Record<string, string> = { paid: "paid", cleared: "paid", settled: "paid", created: "pending", sent: "pending", viewed: "pending", expired: "failed", cancelled: "failed", error: "failed", blocked: "failed", overdue: "failed", refunded: "refunded", chargeback: "refunded", pending_refund: "refunded" };
    for (const [chip, ours] of Object.entries(map)) {
      const { result } = await verify({ purchase: purchase({ status: chip }) });
      expect(result?.status, chip).toBe(ours);
    }
  });

  it("flags test purchases", async () => {
    const { result } = await verify({ purchase: purchase({ is_test: true }) });
    expect(result?.isTest).toBe(true);
  });

  it("rejects a callback whose purchase id is not a UUID", async () => {
    const { result } = await verify({ body: JSON.stringify({ id: "../../admin", status: "paid" }) });
    expect(result).toBeNull();
  });

  it("returns null for an unknown purchase and throws when CHIP is unreachable (so CHIP retries)", async () => {
    expect((await verify({ retrieveStatus: 404 })).result).toBeNull();
    await expect(verify({ retrieveStatus: 500 })).rejects.toThrow("chip_retrieve_500");
  });

  it("survives a key rotation by refetching the public key once", async () => {
    const oldKey = await keypair();
    const newKey = await keypair();
    const { f } = fakeChip({ pem: oldKey.pem, keys: [oldKey.pem, newKey.pem] });
    const provider = chipWith(f);
    // First delivery signed with the old key primes the cache.
    expect(await provider.verifyWebhook(bytes(callback), new Headers({ "X-Signature": await sign(oldKey.pair, callback) }))).not.toBeNull();
    // CHIP rotates: the next delivery is signed with the new key.
    expect(await provider.verifyWebhook(bytes(callback), new Headers({ "X-Signature": await sign(newKey.pair, callback) }))).not.toBeNull();
  });
});

describe("providerFromEnv", () => {
  const bare = { ...env, CHIP_SECRET_KEY: undefined, CHIP_API_KEY: undefined, CHIP_BRAND_ID: undefined, PAYMENT_MODE: undefined, CHIP_ALLOW_TEST: undefined };

  it("fails closed without credentials", () => {
    expect(() => providerFromEnv(bare)).toThrow("payment_not_configured");
  });

  it("uses the fake provider only when PAYMENT_MODE is exactly 'fake'", () => {
    expect(providerFromEnv({ ...bare, PAYMENT_MODE: "fake" })).toBeInstanceOf(FakeProvider);
    expect(() => providerFromEnv({ ...bare, PAYMENT_MODE: "true" })).toThrow();
  });

  it("uses CHIP when both credentials are set, and only allows test payments when told to", () => {
    const live = providerFromEnv({ ...bare, CHIP_API_KEY: "k", CHIP_BRAND_ID: "b" });
    expect(live.name).toBe("chip");
    expect(live.allowTest).toBe(false);
    expect(providerFromEnv({ ...bare, CHIP_API_KEY: "k", CHIP_BRAND_ID: "b", CHIP_ALLOW_TEST: "true" }).allowTest).toBe(true);
  });

  it("reads the secret under Warkah Kad's name, CHIP_SECRET_KEY, as well as the older CHIP_API_KEY", () => {
    expect(providerFromEnv({ ...bare, CHIP_SECRET_KEY: "k", CHIP_BRAND_ID: "b" }).name).toBe("chip");
    expect(() => providerFromEnv({ ...bare, CHIP_SECRET_KEY: "k" })).toThrow("payment_not_configured");
  });
});
