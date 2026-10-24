# Media storage

Sizes (profile §08): photo ~300 KB (WebP/JPEG, 1600 px), voice note ~0.3 MB, a typical majlis ~200 MB.

| Option | Free tier | Notes |
|---|---|---|
| Cloudflare R2 (profile's pick) | 10 GB, 1M writes + 10M reads / month, free egress | Needs a Cloudflare account and a small Worker that issues upload URLs. |
| Firebase Storage | 5 GB + 100 GB downloads / month | Needs the Blaze plan (card on file). Simplest wiring with the rest of Firebase. |

## Decision: Cloudflare R2 + Worker (chosen)
Worker in `workers/media/` (PUT /upload/<slug>/<id>.<ext>, GET /m/<slug>/<id>.<ext>; type + 3 MB checks, never
overwrites). Setup: `cd workers/media && npx wrangler login && npx wrangler r2 bucket create warkah-kenang-media &&
npx wrangler deploy`, then put the Worker URL in `.env` as `VITE_MEDIA_UPLOAD_URL`. Still to add: per-IP rate limit
(Cloudflare rate-limiting rule), and the scheduled expiry job that zips then deletes after 14 / 30 days.

## Flow (either option)
1. Guest taps Hantar: app asks `VITE_MEDIA_UPLOAD_URL` for a one-time upload URL for `events/<slug>/<id>.jpg`
   (Worker checks the slug exists, the size, and the content type; rate-limits by IP).
2. App uploads the blob, then creates `events/<slug>/memories/<id>` in Firestore with status `pending` and `mediaPath`.
3. Couple signs in, approves; the wall reads approved docs and the media URLs.
4. 14 / 30 days after the majlis a scheduled job zips the approved media for the couple, then deletes media + docs.
