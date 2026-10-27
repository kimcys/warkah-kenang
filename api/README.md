# warkah-kenang-api

Cloudflare Worker (Hono, TypeScript, D1, R2). Plan: `../docs/ARCHITECTURE-C.md`.

## Local

```bash
npm install
cp .dev.vars.example .dev.vars          # OTP_PEPPER + EMAIL_MODE=fake (codes print in this terminal)
npm run migrate:local
npm run dev                             # http://localhost:8787
npm test                                # Vitest in the Workers runtime, local D1
npm run typecheck
```

Sign-in by hand:

```bash
curl -X POST localhost:8787/api/auth/otp/request -H 'Content-Type: application/json' -d '{"email":"me@example.com"}'
# read the code in the wrangler terminal, then
curl -i -X POST localhost:8787/api/auth/otp/verify -H 'Content-Type: application/json' -d '{"email":"me@example.com","code":"123456"}'
```

## Secrets (deployed Worker)

| Name | Purpose |
|---|---|
| `OTP_PEPPER` | Mixed into one-time code hashes. Required. `openssl rand -hex 32` |
| `RESEND_API_KEY`, `EMAIL_FROM` | Real email. Without both, sending **fails closed** (500 `email_not_configured`). |
| `CHIP_API_KEY`, `CHIP_BRAND_ID` | CHIP Collect. Without both, checkout **fails closed** (500 `payment_not_configured`). |
| `CHIP_ALLOW_TEST` | `true` on staging only: lets CHIP test-mode purchases grant packages. Never set in production. |

`EMAIL_MODE=fake` and `PAYMENT_MODE=fake` are for `.dev.vars` only and must never be set on a deployed Worker. The fake payment
provider trusts the request body, so anyone could mark an order paid.

Set with `npx wrangler secret put NAME`. Apply schema changes with `npx wrangler d1 migrations apply warkah-kenang --remote`.

## Routes

| Route | Who | Notes |
|---|---|---|
| `POST /api/auth/otp/request`, `/verify`, `/logout`, `GET /api/auth/me` | anyone / session | email code sign-in |
| `POST/GET /api/weddings`, `GET/PATCH /api/weddings/:id` | owner | max 3 weddings per user; new wedding gets the free `preview` package |
| `GET/POST /api/weddings/:id/events` | owner | slot limit enforced in the insert itself |
| `GET/PATCH/DELETE /api/events/:id` | owner | delete is soft and does not return the slot |
| `POST /api/billing/checkout` | owner | `{weddingId, package}`; upgrade price is the difference; one unpaid order per package |
| `GET /api/billing/weddings/:id` | owner | entitlement, orders, `pendingPayment` (for the "payment unfinished" banner) |
| `POST /api/billing/webhook/:provider` | payment provider | signature checked, purchase re-fetched from the provider, idempotent |
| `GET /api/e/:slug` | guest | public config in the shape of `events/*.json`; cached 10 s |
| `GET /api/codes/:code` | guest | event code to slug, rate limited |

Packages and limits live in `../shared/packages.ts` (Kenang Percuma, Kenang Warkah RM79, Kenang Warkah Penuh RM149). Access days are per event: each event expires that many days after its own date. Changing a package definition does not change entitlements already granted. Only `src/lib/entitlements.ts` writes the entitlements table, and
no route accepts a package or limit field.

## Local payments

With `PAYMENT_MODE=fake`, create a checkout, then simulate the provider:

```bash
curl -X POST localhost:8787/api/billing/webhook/fake -H 'Content-Type: application/json' \
  -d '{"orderId":"<order id>","status":"paid","amountSen":7900}'
```

Money rules (all covered by tests, and each one was checked by deliberately breaking it): the paid amount and currency must
equal the order; a processed event is never acted on twice; a payment can raise a wedding's package but never lower it;
test-mode payments grant nothing unless `CHIP_ALLOW_TEST=true`; anything odd leaves a `note` on the order for a person to resolve.

## Status

Done: health, schema (0001 to 0004), email-code sign-in, weddings, events, entitlements, public config, checkout, CHIP adapter, webhook.
Remote D1 has 0001 only; 0002 to 0004 and the new routes are **not deployed**.
The CHIP adapter follows CHIP's published docs but has **not been run against a live CHIP sandbox**.
Not built: promo codes, add-ons and Story credits, refund handling beyond flagging, receipts by Resend, an admin screen for flagged orders.
Next: Resend wiring, the memories API (phase 2), the couple app.
