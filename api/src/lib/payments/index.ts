import { localChipTest } from "./local-test";
import { ChipProvider } from "./chip";
import { FakeProvider } from "./fake";
import type { PaymentProvider } from "./types";

export * from "./types";

let chip: { key: string; provider: ChipProvider } | null = null;

/** Fails closed: a deployed Worker without CHIP credentials must not pretend to take payment. */
export function providerFromEnv(env: Cloudflare.Env): PaymentProvider {
  if(env.PAYMENT_MODE==="chip-test"&&!localChipTest(env))throw new Error("payment_not_configured");
  const apiKey = env.CHIP_SECRET_KEY || env.CHIP_API_KEY;   // the same secret name as Warkah Kad, or the older one
  if (apiKey && env.CHIP_BRAND_ID) {
    const key = `${apiKey}:${env.CHIP_BRAND_ID}:${env.CHIP_ALLOW_TEST}:${env.PAYMENT_MODE}`;
    if (chip?.key !== key) chip = { key, provider: new ChipProvider({ apiKey, brandId: env.CHIP_BRAND_ID, allowTest: env.CHIP_ALLOW_TEST === "true", requireTest: env.PAYMENT_MODE === "chip-test" }) };
    return chip.provider; // reused so the public key cache survives between requests
  }
  if (env.PAYMENT_MODE === "fake") return new FakeProvider();
  throw new Error("payment_not_configured");
}
