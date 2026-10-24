# Media storage

Sizes (profile §08): photo ~300 KB (WebP/JPEG, 1600 px), voice note ~0.3 MB, a typical majlis ~200 MB.

| Option | Free tier | Notes |
|---|---|---|
| Cloudflare R2 (profile's pick) | 10 GB, 1M writes + 10M reads / month, free egress | Needs a Cloudflare account and a small Worker that issues upload URLs. |
| Firebase Storage | 5 GB + 100 GB downloads / month | Needs the Blaze plan (card on file). Simplest wiring with the rest of Firebase. |

## Flow (either option)
1. Guest taps Hantar: app asks `VITE_MEDIA_UPLOAD_URL` for a one-time upload URL for `events/<slug>/<id>.jpg`
   (Worker checks the slug exists, the size, and the content type; rate-limits by IP).
2. App uploads the blob, then creates `events/<slug>/memories/<id>` in Firestore with status `pending` and `mediaPath`.
3. Couple signs in, approves; the wall reads approved docs and the media URLs.
4. 14 / 30 days after the majlis a scheduled job zips the approved media for the couple, then deletes media + docs.
