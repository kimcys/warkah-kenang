import type { Checkout, CheckoutInput, PaymentProvider, VerifiedPayment } from "./types";

/**
 * Local development only (PAYMENT_MODE=fake). It trusts the request body completely, so it must never run on a deployed Worker:
 * providerFromEnv only returns it when PAYMENT_MODE is exactly "fake".
 */
export class FakeProvider implements PaymentProvider {
  readonly name = "fake";
  readonly allowTest: boolean = true;
  calls: CheckoutInput[] = [];

  async createCheckout(input: CheckoutInput): Promise<Checkout> {
    this.calls.push(input);
    return { providerRef: `fake_${input.orderId}`, checkoutUrl: `https://fake-pay.invalid/pay/${input.orderId}` };
  }

  async verifyWebhook(rawBody: ArrayBuffer): Promise<VerifiedPayment | null> {
    try {
      const b = JSON.parse(new TextDecoder().decode(rawBody));
      if (typeof b.orderId !== "string") return null;
      return {
        eventId: b.eventId ?? `fake:${b.orderId}:${b.status}`,
        providerRef: b.providerRef ?? `fake_${b.orderId}`,
        orderId: b.orderId,
        status: b.status ?? "paid",
        amountSen: b.amountSen,
        currency: b.currency ?? "MYR",
        isTest: b.isTest ?? false
      };
    } catch {
      return null;
    }
  }
}
