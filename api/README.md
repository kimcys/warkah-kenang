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

`EMAIL_MODE=fake` prints emails to the console. It is for `.dev.vars` only and must never be set on a deployed Worker.

Set with `npx wrangler secret put NAME`. Apply schema changes with `npx wrangler d1 migrations apply warkah-kenang --remote`.

## Routes

| Route | Who | Notes |
|---|---|---|
| `POST /api/auth/otp/request`, `/verify`, `/logout`, `GET /api/auth/me` | anyone / session | email code sign-in |
| `POST/GET /api/weddings`, `GET/PATCH /api/weddings/:id` | owner | max 3 weddings per user; new wedding gets the free `preview` package |
| `GET/POST /api/weddings/:id/events` | owner | slot limit enforced in the insert itself |
| `GET/PATCH/DELETE /api/events/:id` | owner | delete is soft and does not return the slot |
| `GET /api/e/:slug` | guest | public config in the shape of `events/*.json`; cached 10 s |
| `GET /api/codes/:code` | guest | event code to slug, rate limited |

Packages and limits live in `../shared/packages.ts`. Only `src/lib/entitlements.ts` writes the entitlements table, and
no route accepts a package or limit field.

## Status

Done: health, D1 schema (0001 to 0003), email-code sign-in, weddings, events, entitlements (preview), public config.
Remote D1 has 0001 only; 0002, 0003 and the new routes are **not deployed**.
Next: CHIP adapter and webhook (fake provider first), upgrade-by-difference, Resend wiring, then the memories API (phase 2).
