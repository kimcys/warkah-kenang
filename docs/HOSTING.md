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

## Domain move to warkah.com.my (code changed, not deployed)

`api/wrangler.toml` (`routes`, `PUBLIC_ORIGIN`), `api/src/lib/emails.ts` (`BRAND_ORIGIN`), `public/sitemap.xml` and `public/robots.txt` now point at **https://warkah.com.my**.
Nothing is deployed from this repo until the steps in the move are done: the zone `warkah.com.my` must be on Cloudflare (nameservers changed at the registrar), the Resend domain
must be verified for `warkah.com.my`, and the secret `EMAIL_FROM` must be changed to an address on it. The older text below describes the previous staging address `kenang.aimanhakimcy.com`.

## Staging

Live at **https://kenang.aimanhakimcy.com** since 2026-10-27 (Worker `warkah-kenang-api`, D1 `warkah-kenang` in APAC, R2 `warkah-kenang-api-media`), with migrations 0001 to 0006 applied, the
secrets `OTP_PEPPER`, `RESEND_API_KEY`, `EMAIL_FROM` and `EMAIL_REPLY_TO` set, and the daily cron registered (`0 20 * * *`). Cloudflare created the DNS record and the certificate when the route
was deployed. **The old `*.workers.dev` address is switched off** (404): a custom route turns it off, and `workers_dev = false` in `api/wrangler.toml` says so explicitly. Everything that builds a link
(emails, QR codes, reminders, payment redirects) uses `PUBLIC_ORIGIN`, which is that same address.

**Verified on the real deployment:** TLS (a valid certificate, no warnings), the app and SPA fallback, `/api` and `/media` returning JSON, caching and security headers, and the earlier guest, sign-in
(emailed code, through Resend from `hello@aimanhakimcy.com`), upload and moderation checks.

**Not verified:** the couple's side on a real phone (checklist: `docs/PHONE-TEST.md`), payments (manual for now, see `docs/MANUAL-PAYMENTS.md`; CHIP untested), and the daily cleanup job (it first runs at 04:00 Malaysia time).

**Known gap: plain `http://` is not redirected to `https://`.** Typing the address without `https` serves the app, but signing in then fails to stick (the login cookie is `Secure`). Fix it in the Cloudflare
dashboard: the zone `aimanhakimcy.com`, SSL/TLS, Edge Certificates, turn on **Always Use HTTPS**.

## Cutover checklist (before real couples use it)

1. ~~Put the domain on this Cloudflare account and enable the route.~~ Done for `aimanhakimcy.com`. To move to the Warkah domain later, change `routes` and `PUBLIC_ORIGIN` together in `api/wrangler.toml`. **`PUBLIC_ORIGIN` must be a live, reachable origin before CHIP is switched on:** it is the address CHIP sends the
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


## Public pages and search engines

`/` (home) and `/harga` (pricing) are the only pages meant for search engines. Everything else (couples' wall pages, the account, the API) is sent with `X-Robots-Tag: noindex`; `public/_headers` sets it on every path except the root (`/:a` and `/:a/*` never match `/`; a plain `/*` rule with a detach on `/` did not work on Cloudflare) and detaches it for `/harga`, `/robots.txt` and `/sitemap.xml` (Firebase Hosting gets the blanket header in `firebase.json`). `public/robots.txt` and `public/sitemap.xml` name the live domain, so change them if the domain changes. The home and pricing pages only exist in the edge build (`VITE_API=1`); the Firebase build still opens the demo at `/`. The slugs `harga`, `pricing` and `demo` are reserved.
