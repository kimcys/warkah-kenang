# Target architecture (Option C: Cloudflare-only, TypeScript)

Status: **proposed**, not started. Written after the Kisandah study (`docs/competitors/kisandah.md`). Decision taken:
move off Firestore and Firebase Hosting to Cloudflare Workers + D1 + R2, in steps, without breaking live events.

## 1. Why

| Problem today | Cost | Fix in C |
|---|---|---|
| Package, limits and access dates live in a client-readable event doc; `feature(event, name)` is checked in the browser | A guest can bypass a package limit; no way to enforce "10 photos" in Firestore rules | Limits enforced in the API at upload time |
| No orders, entitlements, upgrades, refunds | No checkout | Relational tables + payment webhook |
| One event per slug, owners typed by hand | No self-serve, no multi-event weddings | `users`, `weddings`, `events` |
| Firebase SDK is loaded on every guest phone | Large bundle on venue wifi | Plain `fetch` to our API; SDK removed |
| Cost per Firestore read; slideshow polls every 5 s | Grows with walls and guests | Edge-cached API reads on D1 |
| No tests, no staging, JS only | Risky to touch money code | TypeScript, Vitest, preview deploys |

Keep: Vite + vanilla JS guest app (small bundle is the performance edge), R2 for media, the `getStore()` seam,
the UX in `docs/design/`.

## 2. Shape

```
                 one origin, now https://kenang.aimanhakimcy.com (Warkah domain later)
 Guest phone ──┐
 Couple (PWA) ─┼─►  Cloudflare Worker "kenang"
 Warkah staff ─┘      ├─ static assets   (Vite build: guest app + couple app)
                      ├─ /api/*          (Hono, TypeScript)
                      ├─ /media/*        (R2 reads, signed by event + expiry)
                      └─ scheduled()     (expiry, reminders, cleanup)
                   D1 (SQLite)   R2 (media)   Resend/Brevo (email)   CHIP/Billplz (payments)
```

**Same origin on purpose.** No CORS, and the session cookie is `HttpOnly; SameSite=Lax; Secure`. This needs a
custom domain on Cloudflare, so hosting moves off `*.web.app`.

## 3. Repo layout (incremental, no big move)

```
src/                 guest + couple front end (existing, TS gradually via allowJs)
api/
  src/index.ts       Hono app, route mounting, scheduled()
  src/routes/        auth, events, memories, billing, admin
  src/lib/           db, auth, entitlements, email, payments/<provider>.ts, r2, ratelimit
  migrations/        0001_init.sql ...
  test/              Vitest + Miniflare
  wrangler.toml
shared/              types and limits used by both sides (packages, error codes)
workers/media/       existing; folded into api/ at phase 2, then deleted
```

## 4. Data model (D1)

```sql
users(id, email UNIQUE, name, phone, role CHECK(role IN ('couple','admin')), created_at)
sessions(id_hash PK, user_id, expires_at, created_at)
otp_codes(email, code_hash, expires_at, attempts, created_at)

weddings(id, owner_user_id, slug UNIQUE, partner1, partner2, wedding_date, venue, address,
         theme_json, created_at)
events(id, wedding_id, slug UNIQUE, name, starts_at, hashtag, event_code UNIQUE,
       settings_json,           -- autoApprove, thanks, quiz, prompts
       accepting_uploads, deleted_at, created_at)

entitlements(wedding_id PK, package, event_slots, photo_cap, video_max_s, voice_max_s,
             frames_cap, access_days, flags_json, expires_at, updated_at)
orders(id, wedding_id, sku, amount_sen, currency, status, provider, provider_ref,
       idempotency_key UNIQUE, created_at, paid_at)
payment_events(provider_event_id PK, order_id, payload, received_at, processed_at)

memories(id, event_id, type, name, message, frame, prompt, media_key, captions,
         status, private, created_at, expire_at)         -- private = couple-only blessing
reactions(memory_id, device_id, emoji, at, PRIMARY KEY(memory_id, device_id))
comments(id, memory_id, name, text, at)
email_log(id, user_id, kind, provider_id, sent_at)
```

Indexes: `memories(event_id, status, created_at)`, `events(wedding_id)`, `orders(wedding_id)`.
Entitlements are **only written by billing code or an admin**. There is no client write path.

## 5. API (first cut)

Guests (no login, rate limited per IP and per event):
- `GET  /api/e/:slug` public config
- `GET  /api/e/:slug/memories?status=approved&cursor=` edge-cached ~3 s
- `POST /api/e/:slug/memories` multipart: checks caps, status, expiry, writes row + R2 object atomically
- `POST /api/e/:slug/memories/:id/react`, `.../comments`
- `GET  /media/:eventSlug/:id`

Couple (session):
- `POST /api/auth/otp/request`, `POST /api/auth/otp/verify`, `POST /api/auth/logout`
- `GET/PATCH /api/weddings/:id`, `POST /api/weddings/:id/events`, `PATCH /api/events/:id`
- `POST /api/events/:id/memories/:mid/status` (approve, reject, bulk)
- `POST /api/billing/checkout` (sku, promo) returns provider checkout URL
- `GET  /api/billing/orders`, `GET /api/weddings/:id/entitlements`

Provider and staff:
- `POST /api/billing/webhook/:provider` verify signature, idempotent on `provider_event_id`
- `POST /api/admin/*` role `admin`

All inputs validated with a schema library (valibot or zod). Errors use a small fixed code list from `shared/`.

## 6. Cross-cutting rules

- **Entitlements are the single source of truth.** `shared/packages.ts` defines packages; `entitlements` rows are
  derived from paid orders. The browser may read them to show UI but the API re-checks every action.
- **Upload path:** keep Worker-mediated `PUT` (files are 300 KB to 10 MB, well inside Worker limits). Insert the
  memory row in the same request, inside the cap check, so two guests cannot both take the last slot.
- **Payments:** a `PaymentProvider` interface (`createCheckout`, `verifyWebhook`, `refund`). CHIP first (matches
  Kisandah, FPX + cards); Billplz or ToyyibPay are drop-in. Upgrade price = target minus already paid.
- **Auth:** email one-time code (6 digits, 10 min, hashed, 5 attempts, per-email and per-IP rate limit), session in
  D1, cookie `__Host-` prefixed. Google sign-in can be added later. Staff are users with `role='admin'`.
- **Expiry:** daily cron deletes R2 objects and rows past `expire_at`, and sends reminders at T minus 7, 3 and 1 days
  with a ZIP link. Soft-deleted events keep a short recovery window.
- **Live wall:** poll with `since` cursor + ETag + short edge cache first. Move to one Durable Object per event only
  if measured load needs it.
- **Privacy (PDPA Malaysia):** guest media may include children. Keep the consent line, honour expiry, log admin
  access, and set the D1 location hint to APAC.
- **Observability:** Workers logs on, structured error responses, alert on webhook failures and cron failures.
- **Tests:** Vitest + Miniflare for the API (auth, caps, webhook idempotency, expiry); Playwright smoke for the guest
  flow on a mobile viewport.

## 7. Migration plan (strangler, no data copy)

Events live 14 to 30 days, so old events **drain by themselves**. No Firestore to D1 data migration is needed.

| Phase | Deliverable | Exit criteria |
|---|---|---|
| 0 Foundations | `api/` skeleton (Hono, D1, migrations), TypeScript config, Vitest, CI, staging Worker, custom domain, preview deploys | `GET /api/health` on staging; one passing test in CI |
| 1 Accounts + billing | OTP auth, `weddings/events/entitlements/orders`, provider adapter + webhook, checkout, upgrade-by-difference, "payment unfinished" banner, Studio creates events in D1 | Test payment in sandbox grants a package; replayed webhook is a no-op; client cannot change entitlements |
| 2 API store | `src/lib/api-store.js` implementing the existing store interface; media routes moved into `api/`; per-event flag `backend: "firebase" | "api"`; **new events default to `api`** | A new event runs end to end on D1 and R2 with moderation, reactions, comments, quiz, slideshow |
| 3 Self-serve | Free preview, signup, per-package caps, preview banner | A stranger can sign up, run a preview event, hit a cap, pay and upgrade |
| 4 Email | Sign-in codes, receipts, expiry reminders | Reminder arrives, ZIP link works, bounce handling logged |
| 5 Features | Private blessing, add-ons (extra days, frames, Story credit), QR template upgrade, multi-event hub `/w/<slug>` | Each behind its entitlement flag |
| 6 Retire Firebase | Wait out the last Firestore event, remove SDK, rules, indexes, Hosting | Guest bundle smaller; no `firebase` import left |
| 7 Couple app | Rebuild admin/Studio/sign-in as a Preact app on `/app` (can start during phase 1) | Old `admin.js`/`studio.js` removed |

## 8. Risks and answers

| Risk | Answer |
|---|---|
| Two backends during the transition | Per-event flag, new events on `api` from phase 2, delete Firebase at phase 6 |
| Money bugs | Idempotent webhook, signed payloads, entitlements only from paid orders, sandbox tests in CI |
| Free-tier abuse | Verified email, per-IP and per-email limits, caps counted server-side |
| Wedding-night load | Edge cache on reads, single-statement cap-check writes, load test with k6 before launch (not done yet) |
| D1 limits | Verify current D1 and Workers limits and pricing before launch; budget the paid Workers plan |
| Domain change | Keep old `web.app` URLs redirecting until the last old event expires |
| Replay MP4 stays in the browser | Out of scope here; a separate render service later if needed |

## 9. Decisions

Decided (2026-10-27):
1. **Payments: CHIP**, behind the `PaymentProvider` interface.
2. **Email: Resend.** Sender domain needs SPF and DKIM once the domain exists.
3. **Guest URLs stay `/<slug>`.** Reserved slugs (`api`, `media`, `app`, `studio`, `w`, `join`, `assets`) are blocked at event creation.

4. **Domain: park on `aimanhakimcy.com` for now** (staging and early use, e.g. `kenang.aimanhakimcy.com`). The Warkah
   domain comes later. The hostname lives in one place (`PUBLIC_ORIGIN` in `api/wrangler.toml`, plus the Worker route),
   so moving is a config change. Cost of moving: sessions use a `__Host-` cookie bound to the origin, so everyone
   signs in again once, and Resend needs SPF/DKIM added on the new domain. Keep the old host redirecting until the last
   event created there has expired. Printed QR codes point at the hostname, so do not print customer QRs on the
   parked domain unless you are willing to keep it alive for the full access window.

Requires from the owner (not done): the `aimanhakimcy.com` zone on the Cloudflare account (nameservers pointed to
Cloudflare), then `wrangler login`, `wrangler d1 create warkah-kenang`, and an R2 bucket for the API.

Still open:
1. Staff list for `role='admin'`.
