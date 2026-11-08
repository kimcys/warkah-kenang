# Warkah Kenang

Digital photobooth and memory wall for wedding guests. Guests scan a QR code at the majlis, take a selfie or
upload a photo, put it in a polaroid or photo-strip frame, add a message or a voice note, and send. The couple
approves what goes on the wall and downloads it afterwards.

This is a separate app from [`warkah-engine`](../warkah-engine) (the invitation cards). They share the event
slug (`events/<slug>`) and the Firebase project (`warkah-kad`), nothing else. Why separate: guest uploads, a
camera/recorder UI, approvals and expiring storage do not belong in the static card build. See `docs/DECISIONS.md`.

## Packages

| | Kenang Percuma (free) | Warkah Satu Majlis (RM79) | Warkah Dua Majlis (RM149) |
|---|---|---|---|
| Events per wedding | 1 | 1 | 2 |
| Access after each event’s date | 3 days | 14 days | 14 days per event |
| Total memories per event | 3 across all types | No package cap | No package cap |
| Voice note | 60 s | 60 s | 60 s |
| Camera frame selection | Full selection | Full selection | Full selection |
| Video message | 15 s | 15 s | 15 s |
| Photo strips of 1 to 6 photos, boomerang, ZIP, highlight reel | Yes | Yes | Yes |

Both paid packages have the same features; event count and price differ. Prices are one-time,
with no subscription. The public page derives its data from `shared/packages.ts`; personal
upgrade amounts come from the API’s billing offers. The published payment flow is WhatsApp
and bank transfer followed by manual activation. The public page shows no separate regular
or discount prices because these are not defined in billing.

The browser-only demo is separate from a real free event. Both offer all features; real free
events share three memory places across all guests and memory types, with three days of access
after the event date. Explicit event settings remain intact. Migration 0013 enables all features
for existing free entitlements without deleting memories or altering their access periods.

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

Website photos at `/site` are proxied too. For a frontend-only preview, set `VITE_SITE_PHOTOS_PROXY=https://kenang.aimanhakimcy.com`
to load public sample photos; API and guest uploads still use the local backend.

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

## Guest demo

`/demo` always uses this browser's IndexedDB, even when Firebase or the API is configured.
On first use it adds three labelled sample photos and a wish. A transaction marker prevents
refreshes or concurrent tabs from adding duplicates, preserves existing submissions and
interactions, and respects samples removed through the local dashboard. Only the exact
`demo` slug is seeded. New demo submissions default to local auto-approval; saved settings
are preserved. Sample photos and the demo cover are bundled in `public/demo-media`.

Suitable approved voice/video recordings are not included. The demo explains this and lets
visitors record their own instead. Demo actions do not upload media or write to a live backend.

## Event setup checklist

After event creation and at `/<slug>/admin?tab=persediaan`, couples can check details,
approval, a captioned test photo, QR preparation and an optional venue screen. Progress is
stored per event in this browser (`kenang-setup-v1-<slug>`); it is not synced to other devices
or written into event settings. No schema or package changes are required.

Checks use current saved details and approval mode plus explicit acknowledgements. Test
photos use the normal guest upload, limits and moderation rules and must be received,
opened and acknowledged; seeded samples do not count. Deleting a test photo invalidates
its completion. QR opening/export requests are tracked separately from the couple's saved-file
and physical-scan confirmations. The optional TV step requires playback to have started and
a confirmation from the couple. Printed-code scans and physical display quality cannot be
verified automatically by the app. Relevant changes to details, approval or layout invalidate
prior confirmations. The venue remains optional, as in event editing.

### Guest upload recovery

Authorized submissions are saved to `kenang-outbox` (IndexedDB) before transport. The snapshot
includes the rendered file, sender, photo caption, separate timed video captions, consent version,
client submission ID and setup-test intent. A reload retries that snapshot rather than edited
content. The API and demo deduplicate by event and client ID. Duplicate requests recover their
original receipt even after uploads close, and concurrent retries cannot consume another photo slot.

The selected event’s submission page checks every 20 seconds and on reconnection while open.
Retries stop after 24 hours, respect rate-limit cooldowns, and stop on permanent refusals. This is
not a background sync service: the wall/landing page links back to the event’s recovery list.
Expired/blocked copies remain until explicit discard or browser storage removal; downloading a
copy never removes it. Received records retain the receipt/text, without the original file, and
show that moderation may subsequently change visibility. Discard only removes the local copy;
it cannot undo a memory already accepted by the server. With unavailable/full storage, the page
reports that recovery after closing is unavailable and retains the foreground retry snapshot.

Foreground, manual and automatic sends share one transport per client ID. Web Locks serialize
across tabs where supported; backend idempotency also protects browsers without Web Locks.
Legacy Firebase events use stable document IDs to avoid duplicate documents, but their existing
rules cannot recover pending receipts for guests. Automatic recovery is disabled for these events;
no Firebase permissions or ownership rules were relaxed. `/demo` recovery stays in browser storage.

Expired or missing event links still offer local recovery (download/discard), without reopening
new submissions. Receipts recovered after wall access expires carry an explicit closed-window
state rather than claiming that other guests can currently view the memory.

### Couple navigation

Normal sign-in and completed event creation lead to `/app` (Majlis saya), with prominent dashboard and
edit actions for the selected event. The six section links live inside its dashboard. Links & QR has its own owned-event route at
`/app/links/<slug>`. The dashboard’s labelled My events action returns to the account shelf;
editors and QR/album/report tools retain their management return location. Guest, wall,
venue-screen and shared-wedding previews open in a separate tab. Mobile dashboard navigation
shows all six sections without horizontal scrolling. See `docs/couple-navigation.md` for the
route map, audit findings and distinction between event dashboards and Warkah staff admin.

### Free event allowance and deletion

`shared/packages.ts` defines all free features, a three-memory event-wide cap, and three days
of access after the event’s date (end of day in Malaysia). `memoryCapFor` derives the allowance
from the stored package ID, so older entitlement rows cannot bypass it. The API enforces the
limit atomically for guest and couple submissions. Photo, strip, text, voice, video and boomerang
each count as one memory. Pending, approved, hidden and private memories all count; comments,
reactions, cover photos and custom frame overlays do not consume memory places. Explicitly
deleting a memory frees a place. Retries with the same client ID do not consume another place.
Existing events over the allowance keep their content but cannot accept more until space is
freed or the package is upgraded. Paid prices, limits, event slots and 14-day access are unchanged.

After a free event expires, the existing daily job (04:00 Malaysia time) removes memories,
associated media, comments/reactions, cover photos and custom frame overlays. It also removes
unreferenced files under that expired free event’s own memories/covers/frames prefixes. Failures
leave retryable records/pointers, and the next job can finish interrupted cleanup. Account,
wedding, event, billing and entitlement records remain. Paid-cover and soft-delete recovery
retention remain as before. Server cleanup does not erase copies already saved on devices.
Local `wrangler dev` does not automatically run scheduled jobs; deletion is exercised in the
isolated test Worker, not against the developer’s existing uploaded content. Releases use
`npm run deploy:edge` from `main`; migration 0013 enables the existing free entitlements without
deleting memories or changing saved approval settings.


### Couple settings

The settings page groups controls by their purpose: submissions and approval, camera frames,
thank-you message, venue screen and couple photos. Each section shows the last confirmed values;
drafts have an unsaved marker. Approval saves immediately. Frames, venue-screen settings and the
thank-you message use explicit Save changes, discard and retry controls. The cream paper colour
is shared by all palettes, including custom colours. See `docs/settings-experience.md` for behaviour
and validation details.
