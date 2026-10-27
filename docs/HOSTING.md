# Hosting the app from the Worker

The Worker in `api/` serves the built app (`dist/`) as static assets **and** the API, so they share one origin. That is a
requirement, not a preference: the API refuses cross-origin writes and its session cookie is same-origin (`__Host-session`).

```
browser ──► Cloudflare Worker "warkah-kenang-api"
             ├─ /api/*   runs the Worker (Hono)        JSON, Cache-Control: no-store unless a route says otherwise
             ├─ /media/* runs the Worker (R2 + D1)     access checked per file
             └─ anything else: static assets from ../dist, unknown paths get index.html (the SPA fallback)
```

Configured in `api/wrangler.toml` under `[assets]` (`run_worker_first = ["/api/*", "/media/*"]`). Headers for the app are in
`public/_headers` (copied into `dist/`): immutable caching for `/assets/*`, HTML always revalidated, `nosniff`, a referrer policy
and a permissions policy that allows the camera and microphone for the app itself. These reproduce the old Firebase Hosting
rules (`firebase.json`), which now ignores `_headers`.

## Commands

```bash
npm run dev:edge       # build with VITE_API=1, then `wrangler dev` (app + API on http://localhost:8787, local D1 and R2)
npm run deploy:edge    # build with VITE_API=1, then `wrangler deploy`
```

`VITE_API=1` is what makes the app ask the API first (see `src/lib/router-store.js`). Keep the Firebase `VITE_*` values in `.env` if
events on the old backend should keep working from the new host (they fall back to Firebase).

Tests do not need `dist/` to exist.

## Slugs

Guest URLs are `/<slug>`, so slugs must not collide with app routes or folders: `api`, `media`, `assets`, `brand`, `studio`, `join`
and others are reserved (`shared/slugs.ts`). If you add a top-level folder under `public/`, add its name there.

## Staging

Deployed 2026-10-27 to `https://warkah-kenang-api.warkah-kenang-media.workers.dev` (Worker `warkah-kenang-api`, D1 `warkah-kenang` in APAC,
R2 `warkah-kenang-api-media`), with migrations 0001 to 0005 applied, the `OTP_PEPPER` secret set, and the daily cleanup cron registered
(`0 20 * * *`). The custom domain is not enabled yet.

**Verified on the real deployment:** the app and SPA fallback, hashed assets (immutable) and HTML (revalidated), `/api` and `/media`
returning JSON and never the app, `nosniff` and the other headers, then a planted test event (since removed) exercised through the guest
endpoints against real D1 and R2: public config and code lookup, photo upload (the file is in R2), a script disguised as a photo
refused (415), video refused on the free tier (403), pending media hidden, approved media served with correct headers, Range requests
(206), a reaction and a comment. Sign-in, checkout and the payment webhook fail closed (500 `email_not_configured`,
401, 500 `payment_not_configured`) and a cross-origin write is refused (403).

**Not verified on staging:** sign-in and the couple's side (no email provider yet), payments (no CHIP credentials; the adapter has also
never run against a CHIP sandbox), and the daily cleanup job (tested locally only; it first runs at 04:00 Malaysia time).

## Cutover checklist (before real couples use it)

1. Put `aimanhakimcy.com` (or the Warkah domain) on this Cloudflare account, then enable the `routes` line in `api/wrangler.toml`
   and set `PUBLIC_ORIGIN`. **`PUBLIC_ORIGIN` must be a live, reachable origin before CHIP is switched on:** it is the address CHIP sends the
   couple back to (`/app/billing/success|failed`) and calls for payment confirmation (`/api/billing/webhook/chip`, no explicit port).
2. ~~Apply the remote migrations.~~ Done on staging.
3. **Payment is manual for now** (`docs/MANUAL-PAYMENTS.md`): run `npm run make-admin -- <your email> --remote` once, and keep `CONTACT_WHATSAPP` right in `api/wrangler.toml`. When a provider is ready: CHIP, run the sandbox test in `docs/CHIP.md` first. Set the remaining secrets with `wrangler secret put`: `RESEND_API_KEY`, `EMAIL_FROM`, `CHIP_API_KEY`, `CHIP_BRAND_ID`
   (`OTP_PEPPER` is set). Never set `EMAIL_MODE` or `PAYMENT_MODE` on the deployed Worker. Set `CHIP_ALLOW_TEST=true` on staging only.
4. Email: verify a sending domain in Resend (SPF and DKIM), check the key with `npm run email:test` in `api/`, then set the secrets. The whole
   procedure is in `docs/EMAIL.md`. Until then sign-in fails closed on staging.
5. Old events keep their printed QR codes (`warkah-kenang.web.app/<slug>`), so **leave Firebase Hosting running** until the last of them
   has expired. New events use the new host. If you also want old events reachable on the new host, add its origin to Firebase's
   authorised domains (Google sign-in) and to `ALLOWED_ORIGINS` in `workers/media/wrangler.toml`.
6. Do not print customer QR codes on a parked domain unless it will stay up for the whole access window.
