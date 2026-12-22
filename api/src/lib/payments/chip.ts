import type { Checkout, CheckoutInput, PaymentProvider, VerifiedPayment } from "./types";

export interface ChipConfig {
  apiKey: string;
  brandId: string;
  allowTest?: boolean;
  /** Explicit local test mode refuses any purchase not marked is_test by CHIP. */
  requireTest?: boolean;
  baseUrl?: string;
  /** Injected in tests. */
  fetch?: typeof fetch;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// CHIP Collect purchase statuses, mapped to what we act on. Anything not listed means "not paid yet".
const PAID = new Set(["paid", "cleared", "settled"]);
const FAILED = new Set(["error", "blocked", "cancelled", "overdue", "expired"]);
const REFUNDED = new Set(["refunded", "pending_refund", "chargeback"]);

/** CHIP's purchase status, as what we act on. Anything not listed means "not paid yet". */
export function chipStatus(raw: string): VerifiedPayment["status"] {
  return PAID.has(raw) ? "paid" : FAILED.has(raw) ? "failed" : REFUNDED.has(raw) ? "refunded" : "pending";
}

const b64ToBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

/**
 * CHIP Collect (https://docs.chip-in.asia/chip-collect). Uses the real hosted checkout API; see docs/CHIP.md for recorded sandbox verification boundaries.
 * Two independent checks guard every payment: the X-Signature on the callback (RSA PKCS#1 v1.5, SHA-256, raw body) and a
 * server-to-server GET of the purchase using our secret key. Only the second one's data is ever trusted.
 */
export class ChipProvider implements PaymentProvider {
  readonly name = "chip";
  readonly allowTest: boolean;
  private base: string;
  private f: typeof fetch;
  private keyCache: { pem: string; at: number } | null = null;

  constructor(private cfg: ChipConfig) {
    this.allowTest = cfg.allowTest ?? false;
    this.base = (cfg.baseUrl ?? "https://gate.chip-in.asia/api/v1").replace(/\/$/, "");
    this.f = cfg.fetch ?? ((...a) => fetch(...a));
  }

  private headers() {
    return { Authorization: `Bearer ${this.cfg.apiKey}`, "Content-Type": "application/json" };
  }

  async createCheckout(i: CheckoutInput): Promise<Checkout> {
    const res = await this.f(`${this.base}/purchases/`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        brand_id: this.cfg.brandId,
        client: { email: i.email },
        purchase: { currency: "MYR", language: "ms", products: [{ name: i.description, price: i.amountSen, quantity: 1 }] },
        reference: i.orderId,
        success_redirect: i.successRedirect,
        failure_redirect: i.failureRedirect,
        cancel_redirect: i.failureRedirect,   // a couple who leaves the CHIP page comes back to the same "not paid" page
        success_callback: i.callbackUrl, // top level; CHIP silently ignores it inside `purchase`
        send_receipt: true,
        creator_agent: "Warkah Kenang"
      })
    });
    if (!res.ok) {
      console.error("chip create purchase failed", res.status, (await res.text().catch(() => "")).slice(0, 500));
      throw new Error(`chip_create_${res.status}`);
    }
    const body = (await res.json()) as { id?: unknown; checkout_url?: unknown; is_test?: unknown };
    if (typeof body.id !== "string" || typeof body.checkout_url !== "string") throw new Error("chip_create_bad_response");
    if(this.cfg.requireTest && body.is_test!==true) throw new Error("chip_test_mode_required");
    return { providerRef: body.id, checkoutUrl: body.checkout_url };
  }

  private async publicKeyPem(forceRefresh: boolean): Promise<string> {
    if (!forceRefresh && this.keyCache && Date.now() - this.keyCache.at < 3_600_000) return this.keyCache.pem;
    const res = await this.f(`${this.base}/public_key/`, { headers: this.headers() });
    if (!res.ok) throw new Error(`chip_public_key_${res.status}`);
    const pem = (await res.json()) as unknown; // the endpoint returns the PEM as a JSON string
    if (typeof pem !== "string") throw new Error("chip_public_key_bad_response");
    this.keyCache = { pem, at: Date.now() };
    return pem;
  }

  private async signatureValid(raw: ArrayBuffer, signatureB64: string, pem: string): Promise<boolean> {
    try {
      const der = b64ToBytes(pem.replace(/-----(BEGIN|END)[A-Z ]*-----/g, "").replace(/\s+/g, ""));
      const key = await crypto.subtle.importKey("spki", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
      return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64ToBytes(signatureB64), raw);
    } catch {
      return false;
    }
  }

  async verifyWebhook(raw: ArrayBuffer, headers: Headers): Promise<VerifiedPayment | null> {
    const signature = headers.get("X-Signature");
    if (!signature) return null;

    // 1. Authenticate the callback. A failure may mean CHIP rotated the key, so refetch once before giving up.
    let ok = await this.signatureValid(raw, signature, await this.publicKeyPem(false));
    if (!ok) ok = await this.signatureValid(raw, signature, await this.publicKeyPem(true));
    if (!ok) return null;

    // 2. Never trust the payload's contents: take only the purchase id from it and ask CHIP what really happened.
    let id: unknown;
    try {
      id = JSON.parse(new TextDecoder().decode(raw))?.id;
    } catch {
      return null;
    }
    if (typeof id !== "string" || !UUID.test(id)) return null;

    return this.retrievePayment(id);
  }

  async retrievePayment(id: string): Promise<VerifiedPayment | null> {
    if(!UUID.test(id))return null;
    const res = await this.f(`${this.base}/purchases/${id}/`, { headers: this.headers() });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`chip_retrieve_${res.status}`);
    const p = (await res.json()) as any;
    if (p?.id !== id || typeof p.reference !== "string") return null;
    if(this.cfg.requireTest && p.is_test!==true)throw new Error("chip_test_mode_required");

    const raw_status = String(p.status);
    const status = chipStatus(raw_status);
    return {
      eventId: `chip:${id}:${raw_status}`,
      providerRef: id,
      orderId: p.reference,
      status,
      amountSen: Number(p.purchase?.total),
      currency: String(p.purchase?.currency ?? ""),
      isTest: p.is_test === true
    };
  }
}
