export interface CheckoutInput {
  orderId: string;
  amountSen: number;
  description: string;
  email: string;
  successRedirect: string;
  failureRedirect: string;
  /** Server-to-server URL the provider calls when the payment completes. */
  callbackUrl?: string;
}

export interface Checkout {
  providerRef: string;
  checkoutUrl: string;
}

/** A payment event that has been authenticated AND confirmed with the provider. Safe to act on. */
export interface VerifiedPayment {
  /** Stable per (purchase, status): the same event delivered twice has the same id. */
  eventId: string;
  providerRef: string;
  orderId: string;
  status: "paid" | "failed" | "refunded" | "pending";
  amountSen: number;
  currency: string;
  isTest: boolean;
}

export interface PaymentProvider {
  readonly name: string;
  /** Whether provider test-mode payments may grant packages. */
  readonly allowTest: boolean;
  createCheckout(input: CheckoutInput): Promise<Checkout>;
  /** Server-authenticated lookup, used only by the owner-authorized local sandbox refresh. */
  retrievePayment?(providerRef: string): Promise<VerifiedPayment | null>;
  /** Returns null when the request cannot be authenticated (answer 401). Throws if the provider cannot be reached (answer 5xx so it retries). */
  verifyWebhook(rawBody: ArrayBuffer, headers: Headers): Promise<VerifiedPayment | null>;
}
