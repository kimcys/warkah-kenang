#!/usr/bin/env node --experimental-transform-types --no-warnings
// Checks the CHIP integration against the LIVE CHIP service with a TEST-mode key, using the real adapter (src/lib/payments/chip.ts).
// It cannot test the signed callback (only CHIP can sign one): that needs the staging run described in docs/CHIP.md.
//
//   put CHIP_API_KEY and CHIP_BRAND_ID (test mode, from portal.chip-in.asia > Developers) in api/.dev.vars, then:
//   npm run chip:check                       create a RM1 purchase and check everything that can be checked without paying
//   npm run chip:check -- --pay              also wait for you to pay it in the sandbox, then check the paid purchase
//
// Nothing is stored. The key is never printed. A purchase created with a LIVE key is detected and the script stops.
import { ChipProvider, chipStatus } from "../src/lib/payments/chip.ts";

const { CHIP_API_KEY, CHIP_BRAND_ID, CHIP_BASE_URL = "https://gate.chip-in.asia/api/v1" } = process.env;
const args = process.argv.slice(2);
const waitForPayment = args.includes("--pay");
const email = args.find((a) => a.includes("@")) ?? "chip-sandbox-test@example.com";
const callback = args.find((a) => a.startsWith("--callback="))?.slice(11) ?? undefined;
const AMOUNT = 100; // RM1.00, in sen

if (!CHIP_API_KEY || !CHIP_BRAND_ID) {
  console.error("Set CHIP_API_KEY and CHIP_BRAND_ID (test mode) in api/.dev.vars, then run: npm run chip:check");
  process.exit(2);
}

let failures = 0;
const check = (label, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"} ${label}${detail ? `  ${detail}` : ""}`);
  if (!ok) failures++;
};
const headers = { Authorization: `Bearer ${CHIP_API_KEY}`, "Content-Type": "application/json" };
const get = async (path) => {
  const res = await fetch(`${CHIP_BASE_URL}${path}`, { headers, signal: AbortSignal.timeout(15000) });
  return { status: res.status, body: await res.json().catch(() => null) };
};
const stop = (msg) => { console.error(msg); process.exit(1); };

console.log("== public key (used to check callback signatures)");
const key = await get("/public_key/");
if (key.status === 401 || key.status === 403) stop(`CHIP refused the key (HTTP ${key.status}). Check CHIP_API_KEY is a secret key from Developers > API keys.`);
check("public key endpoint answers", key.status === 200, `HTTP ${key.status}`);
check("it is a JSON string holding a PEM", typeof key.body === "string" && key.body.includes("BEGIN"), typeof key.body);
check("the PEM is a generic public key (BEGIN PUBLIC KEY), which is what the adapter imports", typeof key.body === "string" && key.body.includes("-----BEGIN PUBLIC KEY-----"), String(key.body).split("\n")[0]);
try {
  const der = Uint8Array.from(atob(String(key.body).replace(/-----(BEGIN|END)[A-Z ]*-----/g, "").replace(/\s+/g, "")), (c) => c.charCodeAt(0));
  await crypto.subtle.importKey("spki", der, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  check("WebCrypto accepts it as an RSA SHA-256 verification key", true);
} catch (err) {
  check("WebCrypto accepts it as an RSA SHA-256 verification key", false, err.message);
}

console.log("\n== create a purchase with the real adapter");
const provider = new ChipProvider({ apiKey: CHIP_API_KEY, brandId: CHIP_BRAND_ID, baseUrl: CHIP_BASE_URL, requireTest: true });
const orderId = crypto.randomUUID();
let checkout;
try {
  checkout = await provider.createCheckout({
    orderId, amountSen: AMOUNT, description: "Warkah Kenang sandbox test", email,
    successRedirect: "https://example.com/ok", failureRedirect: "https://example.com/failed", callbackUrl: callback
  });
} catch (err) {
  stop(`createCheckout failed: ${err.message}. ${/_40[01]$/.test(err.message) ? "Check the key and brand id belong to the same CHIP account." : ""}`);
}
check("the adapter's request was accepted", !!checkout?.providerRef, checkout?.providerRef);
check("a hosted checkout link came back", /^https:\/\//.test(checkout.checkoutUrl), checkout.checkoutUrl);

console.log("\n== read it back, as the webhook handler will");
const created = await get(`/purchases/${checkout.providerRef}/`);
const p = created.body;
if (p?.is_test !== true) stop(`\n!! This purchase is NOT in test mode (is_test=${p?.is_test}). You are using a LIVE key. Do not pay it. Use a test-mode key.`);
check("it is a test-mode purchase (is_test)", true);
check("reference is our order id", p.reference === orderId, p.reference);
check("amount is in sen (RM1 = 100)", p.purchase?.total === AMOUNT, String(p.purchase?.total));
check("currency is MYR", p.purchase?.currency === "MYR", p.purchase?.currency);
check("it starts unpaid and maps to 'pending'", chipStatus(p.status) === "pending", `${p.status} -> ${chipStatus(p.status)}`);
check(callback ? "the webhook URL was stored at the top level (not inside purchase)" : "no unreachable local webhook is configured", callback ? p.success_callback === callback : p.success_callback == null || p.success_callback === "");

if (!waitForPayment) {
  console.log(`\nTo test a payment: open this link and use the sandbox "simulate payment" option, then run again with --pay:\n${checkout.checkoutUrl}`);
  process.exit(failures ? 1 : 0);
}

console.log(`\n== pay it: open this in a browser and simulate a successful payment\n${checkout.checkoutUrl}\nwaiting up to 5 minutes...`);
let paid = null;
for (let i = 0; i < 60 && !paid; i++) {
  await new Promise((r) => setTimeout(r, 5000));
  const now = (await get(`/purchases/${checkout.providerRef}/`)).body;
  if (chipStatus(now?.status ?? "") !== "pending") paid = now;
}
if (!paid) stop("No payment seen after 5 minutes.");
check("the status flipped, and the adapter maps it to 'paid'", chipStatus(paid.status) === "paid", `${paid.status} -> ${chipStatus(paid.status)}`);
check("the paid amount still equals the order", paid.purchase?.total === AMOUNT);
check("it is still the same order and still test mode", paid.reference === orderId && paid.is_test === true);
console.log(`\nraw status names CHIP used (add any new one to chip.ts): ${paid.status}`);
process.exit(failures ? 1 : 0);
