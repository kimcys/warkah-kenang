# CHIP payments: local sandbox

The CHIP test checkout is available locally. Production remains on its existing manual payment configuration until a separately approved live rollout. Never install test credentials or test fulfilment flags on production.

## Start locally

Store credentials in the ignored `api/.dev.vars`, never in frontend variables or tracked files:

```dotenv
CHIP_API_KEY=<CHIP test secret key>
CHIP_BRAND_ID=<your Brand ID>
PAYMENT_MODE=chip-test
CHIP_ALLOW_TEST=true
PUBLIC_ORIGIN=http://localhost:5193
```

Keep the existing local `OTP_PEPPER` and use `EMAIL_MODE=fake` for console-delivered local OTPs. These are real expiring OTP/session flows; there is no fixed-code bypass. Do not share console logs containing OTPs.

To receive actual login emails locally instead, add your Resend sending key and verified sender to the same ignored file:

```dotenv
RESEND_API_KEY=<your Resend sending key>
EMAIL_FROM="Warkah Kenang <warkah@warkah.com.my>"
EMAIL_REPLY_TO=warkah@warkah.com.my
```

Remove `EMAIL_MODE=fake` and restart `npm run dev:chip`. Production Worker secrets are not automatically available to Wrangler locally. The runner reports whether email uses Resend, console-only delivery or missing configuration, without printing credentials. Real Resend delivery is independent of CHIP test mode: payments still use the sandbox.

From the repository root:

```sh
npm run dev:chip
```

Open <http://localhost:5193/app>. Request a login code and read that code in the local API terminal. Create an isolated test wedding, open its package page, and choose **Bayar RM79 melalui CHIP**. Use CHIP's **test simulation** controls only. The local payment page is explicitly marked test mode; no real bank/card payment is needed.

This command applies migrations **locally**, starts Vite on 5193 and Wrangler on 8793, and uses `api/.wrangler/chip-local` for separate D1/R2 state. It never runs deployment or remote migrations. Existing regular local/production data is not reused. The public site-photo proxy retrieves existing public photography only.

## Payment flow and authority

1. An authenticated owner requests checkout. The server determines the payable amount: RM79 / 7900 sen. RM99 is reference pricing only.
2. The server uses its secret key to create the hosted CHIP purchase. Explicit local test mode refuses a purchase without `is_test: true` before returning a checkout link.
3. CHIP sends the browser back to the order result URL. A successful redirect alone does not activate anything.
4. Localhost cannot receive CHIP's internet callback. In this mode only, the signed-in owner can request `POST /api/billing/orders/:id/refresh`. The server retrieves the **recorded purchase** directly from CHIP, checks purchase/order identity, test status, amount and currency, then uses the existing idempotent fulfilment path.
5. Only an authoritative paid result activates Premium. Pending, failed, mismatched and inaccessible purchases do not. Repeated checks do not create repeated grants.

The refresh endpoint is disabled outside explicit loopback `chip-test` configuration. Browser request bodies cannot select payment status or amount. An existing unpaid checkout is reused only for the same provider and valid amount; an old fake-provider checkout is not sent to CHIP.

For publicly reachable live deployments, the existing signed CHIP webhook remains authoritative: RSA PKCS#1 v1.5 / SHA-256 verification of the raw `X-Signature` body, followed by a server-side purchase retrieval. Local refresh does not bypass production webhook authentication.

Closing the local result page means it cannot poll. Reopen the order result to check it again. Local sandbox does not demonstrate unattended callback delivery or real-money settlement.

## Diagnostic probe

```sh
npm --prefix api run chip:check
```

This creates a separate **RM1 test purchase**, checks provider responses/public key/amount/currency/reference and does not activate an app package. The application checkout uses RM79. Never confuse the probe purchase with the application order.

## Before a live rollout

Use a separate authorized staging environment with its own data and HTTPS callback to verify actual signed CHIP delivery, duplicates, cancelled payments and delayed/closed-tab outcomes. Do not use the production wedding database as staging. Live credentials, enabled payment methods, provider settings and updated public payment wording require a separate rollout. Do not deploy `PAYMENT_MODE=chip-test`, `PAYMENT_MODE=fake`, console email or `CHIP_ALLOW_TEST=true` to production.

Refund events are recorded for review; they do not automatically remove entitlements or send refunds. Current access/expiry and closed-upload rules remain unchanged.

Provider references: [CHIP API](https://developer.chip-in.asia/api.html), [CHIP webhook verification](https://blog.chip-in.asia/chip-api-webhooks/). Verification results and limitations are in `docs/chip-local-verification.md`.
