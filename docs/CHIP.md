# CHIP sandbox test

Status: **on hold: payment is manual for now (`docs/MANUAL-PAYMENTS.md`) until a business bank account and CHIP merchant account exist.** The CHIP adapter has never run against CHIP. It is built from CHIP's documentation and tested against a fake CHIP (and, for the
signature, against a real RSA key pair in the tests). This page is how to prove it against the real service. Nothing in it needs a live key.

## What you need

From the CHIP merchant portal, <https://portal.chip-in.asia/collect/developers/api-keys>, in **test mode**:

- a **secret key** (`CHIP_API_KEY`) and your **brand id** (`CHIP_BRAND_ID`).

Keep them out of chat and out of git. Put them in `api/.dev.vars` (gitignored, your editor), and on staging set them with
`npx wrangler secret put CHIP_API_KEY` / `CHIP_BRAND_ID`, which prompt for the value.

## What the docs already settled

- Create: `POST https://gate.chip-in.asia/api/v1/purchases/`, bearer secret key, prices in sen, `success_callback` at the top level.
- Retrieve: `GET .../purchases/{id}/` gives `status`, `purchase.total`, `purchase.currency`, `reference`, `is_test`.
- `GET .../public_key/` returns a JSON string holding a `-----BEGIN PUBLIC KEY-----` PEM, which is what the adapter imports.
- Callbacks carry `X-Signature` (base64 RSA PKCS#1 v1.5 over SHA-256 of the raw body); they can arrive more than once, up to 8 retries over 36 hours.
- In test mode the hosted payment page lets you **simulate a successful payment**: no real bank, no card.

## Stage 1: what can be checked without a public URL

```bash
cd api
npm run chip:check              # creates a RM1 test purchase and checks everything that does not need a payment
npm run chip:check -- --pay     # also waits while you simulate the payment, then checks the paid purchase
```

It uses the **real adapter** (`src/lib/payments/chip.ts`) and checks: the public key is the format the adapter imports and WebCrypto accepts it;
the request the adapter builds is accepted; the purchase is `is_test`; `reference`, amount (sen) and currency come back as we sent them; a new
purchase maps to `pending`; and after payment it maps to `paid`. It **stops at once if the key turns out to be live**. It prints the raw CHIP
status names it saw, so any we have not mapped show up.

## Stage 2: staging, with CHIP's real signed callback

Only CHIP can sign a callback, so this needs CHIP to reach the Worker. Sign-in is not available on staging yet (no email provider), so a test couple
is planted straight into the staging database with a ready-made session.

1. Build and deploy staging with the test settings. `--var` lasts only for that deploy:

   ```bash
   npm run build:edge
   cd api && npx wrangler deploy \
     --var PUBLIC_ORIGIN:https://warkah-kenang-api.warkah-kenang-media.workers.dev \
     --var CHIP_ALLOW_TEST:true
   ```

   `PUBLIC_ORIGIN` is where CHIP sends the couple back and calls for confirmation. `CHIP_ALLOW_TEST` lets a test-mode payment grant a package.

2. Plant the test couple (prints a cookie valid for 2 hours; treat it like a password):

   ```bash
   npm run test-couple -- plant --remote
   ```

3. Start a checkout as that couple, then open the link and simulate the payment:

   ```bash
   curl -s -X POST "$STAGING/api/billing/checkout" -H "Cookie: <the cookie>" -H 'Content-Type: application/json' \
     -d '{"weddingId":"chip-e2e-wedding","package":"foto"}'        # prints checkoutUrl and the order id
   ```

4. **Expect, within seconds:** CHIP calls `/api/billing/webhook/chip`; the order becomes `paid` and the wedding's package `foto`:

   ```bash
   curl -s "$STAGING/api/billing/orders/<order id>" -H "Cookie: <the cookie>"      # status paid, entitlement.package foto
   npx wrangler tail                                                                # POST /api/billing/webhook/chip 200
   npx wrangler d1 execute warkah-kenang --remote --command "SELECT provider_event_id, processed_at IS NOT NULL AS done FROM payment_events"
   ```

   That one result proves the signature check, the re-fetch from CHIP, the amount and currency checks and the grant, on the real service.

5. **A forged callback is refused:**

   ```bash
   curl -s -X POST "$STAGING/api/billing/webhook/chip" -H 'X-Signature: AAAA' -H 'Content-Type: application/json' -d '{"id":"7a1f3c52-9d0e-4f6b-8a2c-1e5d4b3a2c10"}'   # 401
   ```

6. **Test payments must not grant packages in production.** Deploy again **without** `CHIP_ALLOW_TEST`, plant and pay a second time: the order must stay
   `pending` with the note `test_payment_rejected` and the package must not change. This is the guard that stops a test payment from ever unlocking
   a real wedding.

7. Clean up: `npm run test-couple -- cleanup --remote`, then a normal `npm run deploy:edge` so the test `--var`s are gone. Delete the secrets if you do not want
   test keys left on the Worker (`npx wrangler secret delete CHIP_API_KEY`).

## What could still differ from the docs (watch for these)

- A status name CHIP uses that we have not mapped (Stage 1 prints the raw name).
- Whether CHIP retries or re-signs differently than described, or sends the signature in a different header (step 4 would show a 401 on a real callback).
- Whether your CHIP brand has FPX and cards switched on for the payment page.
- How CHIP behaves when a purchase is paid after the couple closed the tab (the success page already waits, and the webhook is what grants the package).

## Before real money

Use a **live** key only with `CHIP_ALLOW_TEST` unset, `PUBLIC_ORIGIN` set to the live origin, and the test in step 6 passing. Refund handling beyond flagging the order is
not built: a refund marks the order `refunded` with the note `refund_needs_review` and leaves the package for a person to decide.
