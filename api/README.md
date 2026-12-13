# warkah-kenang-api

Cloudflare Worker (Hono, TypeScript, D1, R2).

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
| `RESEND_API_KEY`, `EMAIL_FROM` | Real email (`EMAIL_FROM` is `address` or `Name <address>`). Without both, sending **fails closed** (500 `email_not_configured`). |
| `EMAIL_REPLY_TO` | Optional: where replies go. |
| `CHIP_API_KEY`, `CHIP_BRAND_ID` | CHIP Collect. Without both, checkout **fails closed** (500 `payment_not_configured`). |
| `CHIP_ALLOW_TEST` | `true` in the isolated local CHIP sandbox (or separately authorized staging) only: lets CHIP test-mode purchases grant packages. Never set in production. |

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
| `GET /api/billing/weddings/:id` | owner | entitlement, `offers` (what can be bought, with the exact amount), orders, `pendingPayment` (for the "payment unfinished" banner) |
| `POST /api/billing/orders/:id/refresh` | owner, explicit local CHIP test only | retrieve recorded CHIP purchase and apply verified test outcome; unavailable outside loopback sandbox |
| `GET /api/billing/orders/:id` | owner | one order and the wedding's package now; where the payment provider sends the couple back to |
| `GET /api/admin/weddings?q=` | admin | find a wedding by owner email, wedding id or event link (no query: the newest 20) |
| `POST /api/admin/weddings/:id/grant` | admin | activate a package after a manual payment: records a paid order, upgrades, extends memories; one payment however many clicks |
| `POST /api/billing/webhook/:provider` | payment provider | signature checked, purchase re-fetched from the provider, idempotent |
| `POST /api/e/:slug/memories` | guest | multipart: `type`, `name`, `message`, `frame`, `prompt`, `captions`, `private`, `file`. Sniffed, size-capped, package-gated; photo cap and event ceiling enforced inside the insert |
| `GET /api/e/:slug/memories` | guest | approved, non-private only; newest first; `?limit=&cursor=`; reaction counts; edge-cached 3 s |
| `PUT /api/e/:slug/memories/:id/reaction` | guest | `{deviceId, emoji or null}`: one per device, seven emoji |
| `GET/POST /api/e/:slug/memories/:id/comments` | guest | name 40, text 200 |
| `GET /media/:slug/:id` | anyone / couple | approved public files for anyone; pending, rejected and private only for the couple. Range supported |
| `GET/POST /api/events/:id/memories` | owner | all statuses + counts; POST is the couple's own throwback photo (approved, `source: couple`) |
| `POST /api/events/:id/memories/status` | owner | `{ids (max 200), status}` bulk approve / reject / un-approve |
| `DELETE /api/events/:id/memories/:mid`, `/comments/:cid` | owner | removes the file, reactions and comments too |
| `GET /api/e/:slug` | guest | public config in the shape of `events/*.json`; cached 10 s |
| `GET /api/codes/:code` | guest | event code to slug, rate limited |

Packages and limits live in `../shared/packages.ts` (Percuma and Warkah Premium, RM79). Access days are per event: each event expires that many days after its own date. Changing a package definition does not change entitlements already granted. Only `src/lib/entitlements.ts` writes the entitlements table, and
no route accepts a package or limit field.

## Local OTP delivery

`EMAIL_MODE=fake` logs codes in the local terminal without sending email. To use the real inbox, remove that setting and add `RESEND_API_KEY`, `EMAIL_FROM="Warkah Kenang <warkah@warkah.com.my>"` and `EMAIL_REPLY_TO=warkah@warkah.com.my` to ignored `.dev.vars`, then restart. Verify the domain in the sending key's Resend team. Production secrets do not automatically load locally.

## Local payments

For the real CHIP sandbox, configure test credentials in ignored `api/.dev.vars` and run `npm run dev:chip` from the repository root. Open <http://localhost:5193/app>; API port 8793 uses isolated local storage. Test mode is explicitly labelled and verifies the recorded purchase server-side before activating Premium.


With `PAYMENT_MODE=fake`, create a checkout, then simulate the provider:

```bash
curl -X POST localhost:8787/api/billing/webhook/fake -H 'Content-Type: application/json' \
  -d '{"orderId":"<order id>","status":"paid","amountSen":7900}'
```

Money rules (all covered by tests, and each one was checked by deliberately breaking it): the paid amount and currency must
equal the order; a processed event is never acted on twice; a payment can raise a wedding's package but never lower it;
test-mode payments grant nothing unless `CHIP_ALLOW_TEST=true`; anything odd leaves a `note` on the order for a person to resolve.

## Memories

Limits mirror the old backend (`../shared/limits.ts`): name 60, message 400, captions 600, comment name 40 and text 200, photo and
voice 3 MB, video and boomerang 15 MB, seven reactions. Files are identified by their first bytes, not the browser's label.
Voice and video **duration** is not checked on the server (the app limits it while recording); the byte caps are the backstop.

A daily cron (`src/lib/cleanup.ts`, 04:00 Malaysia time) deletes memories and their files once their event's window has ended, and
those of events deleted more than 30 days ago. Memories carry their own `expire_at`, which is re-stamped whenever an event date,
the wedding date, or the package changes. R2 files that lost their row (a crash between upload and insert) are not swept yet.

## Status

Done: health, schema (0001 to 0005), email-code sign-in, weddings, events, entitlements, public config, payments (CHIP), memories API
(upload, list, moderation, reactions, comments, media, cleanup).
Deployed to staging at `https://kenang.warkah.com.my`: migrations 0001 to 0006 applied, secrets set, cron registered.
Production OTP delivery was repaired through a secret-only Resend configuration update on 21 November 2026; requests are accepted again. Checkout still fails closed when an online provider is not configured.
The real CHIP test API and hosted success/failure simulations have been verified against an isolated local database. Public signed callback delivery and live-money settlement remain unverified.
The app side is `../src/lib/api-store.js` (store interface over these routes) and `../src/lib/router-store.js` (picks the backend per event).
Verified in a real browser (guest upload, emailed-code sign-in, moderation, reactions, comments, settings) against a local Worker.
The couple's create-wedding screen is `../src/screens/account.js` at `/app` (sign in with a code, create a wedding and first event, get the link, QR and event code; list weddings; add a second event).
The upgrade and payment screens are `../src/screens/billing.js`: `/app/upgrade/<weddingId>` (offers from the API, the unfinished-payment banner, checkout) and `/app/billing/success|failed?order=<id>` (waits for the provider's confirmation before saying anything final; checked against the real CHIP test checkout with isolated local data).
Production payment remains manual; the isolated local sandbox uses CHIP. Without configured online payment: the billing response says `payment.online` false and gives the WhatsApp number (`CONTACT_WHATSAPP`), the app sends couples to WhatsApp, and an admin (`npm run make-admin`) activates the package at `/app/admin`.
Not built: bounce and complaint handling, a CAPTCHA on sign-in, editing wedding details, deleting an event, promo codes, add-ons, a screen for flagged orders, and any link to `/app` from the landing page.
The Worker also serves the built app (static assets, SPA fallback), so app and API share one origin.
Email is built (hardened Resend sender with retries and idempotency, sign-in code, daily expiry reminders, `npm run email:test` to check a key). Never run against live Resend.
Before live CHIP rollout: verify real signed callback delivery on separately authorized HTTPS staging, configure live credentials without test fulfilment flags, and update public payment wording when CHIP is actually enabled.
