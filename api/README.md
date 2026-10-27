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

## Status

Done: health, D1 schema (0001), rate limits (0002), email-code sign-in, sessions, logout, `/api/auth/me`, same-origin check.
Remote D1 has 0001 only; 0002 and the new routes are **not deployed**.
Next: Resend wiring, weddings and events, entitlements, CHIP adapter and webhook.
