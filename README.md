# Warkah Kenang

Digital photobooth and memory wall for wedding guests. Guests scan a QR code at the majlis, take a selfie or
upload a photo, put it in a polaroid or photo-strip frame, add a message or a voice note, and send. The couple
approves what goes on the wall and downloads it afterwards.

This is a separate app from [`warkah-engine`](../warkah-engine) (the invitation cards). They share the event
slug (`events/<slug>`) and the Firebase project (`warkah-kad`), nothing else. Why separate: guest uploads, a
camera/recorder UI, approvals and expiring storage do not belong in the static card build. See `docs/DECISIONS.md`.

## Packages

| | Kenang Percuma (free) | Kenang Warkah (RM79) | Kenang Warkah Penuh (RM149) |
|---|---|---|---|
| Events per wedding | 1 | 1 | 2 |
| Access | 3 days (placeholder) | 14 days | 14 days **per event**, from each event's own date |
| Photos, selfie camera with timer, polaroid, 1-2 photo strips, messages, voice notes | limited | yes | yes |
| Video message | no | 15 s | 15 s |
| Photo strips of 1 to 6 photos in 12 layouts | 2 photos | yes | yes |
| Boomerang, ZIP, highlight reel | no | no | yes |

Internal ids stay `preview`, `foto` and `penuh` (existing events and orders store them); only the names changed. The API's
source of truth is `shared/packages.ts`; the app's copy is `src/lib/packages.js`.

## Run

```bash
npm install
npm run dev          # http://localhost:5180/demo      (demo store: saved on this phone only)
```

Camera and microphone need HTTPS or localhost. Open the demo on a phone through the dev server's network URL
with a tunnel, or deploy to a Firebase preview channel.

### Running against the new API (optional)

The app can run next to the new backend in `api/`. Each event is served by whichever backend knows it: the API is asked first, and
an event it does not know falls back to Firebase (or the demo store), so old and new events work side by side.

```bash
# terminal 1: the API (see api/README.md for .dev.vars and local migrations)
cd api && npm run dev                                  # http://localhost:8787
# terminal 2: the app, with the API on and Firebase off
VITE_API=1 VITE_FIREBASE_API_KEY= VITE_FIREBASE_PROJECT_ID= VITE_MEDIA_UPLOAD_URL= npm run dev
```

`VITE_API=1` makes Vite proxy `/api` and `/media` to `VITE_API_PROXY` (default `http://localhost:8787`), so the app and the API share
one origin, as they must in production (the API refuses cross-origin writes). Events in the API are signed in to with an emailed
six-digit code; with `EMAIL_MODE=fake` the code is printed in the API terminal. Add `VITE_API=1` to `.env` to keep it on.

Routes: `/app` (the couple creates a wedding and event, and upgrades at `/app/upgrade/<id>`; for now they pay by WhatsApp and an admin activates the package at `/app/admin`, see `docs/MANUAL-PAYMENTS.md`: new API only) · `/<slug>` landing · `/<slug>/create` · `/<slug>/wall` · `/<slug>/admin` (couple) · `/<slug>/report` (shareable summary).

The local `.env` points at the real Firebase project. To try the flow without writing to it, blank the variables: `VITE_FIREBASE_API_KEY= VITE_FIREBASE_PROJECT_ID= VITE_MEDIA_UPLOAD_URL= npm run dev` (demo store, saved in the browser only).

## Add a client

Copy `events/demo.json` to `events/<slug>.json` (same slug as the card in warkah-engine), set the names, date and
theme colours. Later this moves to Firestore (`events/<slug>/kenang`) so a new client needs no redeploy.

## Status

Built: guest flow end to end on a local demo store (IndexedDB), plus filters/stickers, themed frame, name on photo,
prompts, hearts, share/save, slideshow (`/<slug>/slideshow`), QR standee (`/standee`), keepsake album (`/keepsake`),
event-code entry (`/join`), couple dashboard with stats, bulk and auto-approve, thank-you note and memory lane.
See `docs/DECISIONS.md` for what is built vs held. Not built yet, in order:
1. Firebase store + security rules deployed (`firestore.rules` is written, project `warkah-kad` not created yet)
2. Media storage + upload Worker (Cloudflare R2, `docs/STORAGE.md`)
3. Couple sign-in (Firebase Auth, owners listed in `events/<slug>`), real approval
4. Auto-expiry (done) (14 days) + deletion after ZIP
5. Hook the card: `features.kenang` + button in warkah-engine
