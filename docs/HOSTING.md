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

## What was verified, and what was not

Verified locally with `wrangler dev --local` and a real browser: the app and SPA fallback, hashed assets with immutable caching,
`/api` and `/media` returning JSON (never `index.html`), ETag revalidation, a guest upload and emailed-code sign-in with no proxy,
approval, media on the wall, and the session surviving a reload.

**Not verified: a real Cloudflare deployment.** Confirm after the first deploy that the SPA fallback and `run_worker_first` behave as
they did locally (`/some-slug/create` returns the app, `/api/nope` returns JSON).

## Cutover checklist (before real couples use it)

1. Put `aimanhakimcy.com` (or the Warkah domain) on this Cloudflare account, then enable the `routes` line in `api/wrangler.toml`
   and set `PUBLIC_ORIGIN`.
2. Apply the remote migrations (`wrangler d1 migrations apply warkah-kenang --remote`): the remote database is still at 0001.
3. Set secrets with `wrangler secret put`: `OTP_PEPPER`, `RESEND_API_KEY`, `EMAIL_FROM`, `CHIP_API_KEY`, `CHIP_BRAND_ID`.
   Never set `EMAIL_MODE` or `PAYMENT_MODE` on the deployed Worker. Set `CHIP_ALLOW_TEST=true` on staging only.
4. Resend needs SPF and DKIM records on the sender domain.
5. Old events keep their printed QR codes (`warkah-kenang.web.app/<slug>`), so **leave Firebase Hosting running** until the last of them
   has expired. New events use the new host. If you also want old events reachable on the new host, add its origin to Firebase's
   authorised domains (Google sign-in) and to `ALLOWED_ORIGINS` in `workers/media/wrangler.toml`.
6. Do not print customer QR codes on a parked domain unless it will stay up for the whole access window.
