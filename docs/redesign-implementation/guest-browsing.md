# Step 08 — Connected guest arrival and browsing

Implemented locally on 10 November 2026. References: S10 guest journey, S11 components/state corrections and S9 shared review/viewer. Existing routing, adapters, access rules, native event content and both protected animation families take precedence over prototype fixtures. Step 9 has not started.

## What changed

- Reusable event context/header and cream-white layouts connect code entry, wedding event selection, event home, create entry, gallery, quiz and sealed recovery. Event accents remain dynamic. BM/EN, A+, sound, event-home/change-event and available device-recovery actions remain accessible. The original photo hero and both envelope variants remain around the new home body.
- Event-code input retains its value/error through language changes, has a real submit/busy/error flow and prevents overlapping lookup. It explains the actual distinction: use the printed event code; some bundled/legacy events support hashtags. A cached API event's hashtag is no longer treated as a universal lookup service. A known wedding picker is remembered only after selecting one of its real events; direct event arrivals use code entry for Change event, without guessing a wedding slug or adding schema.
- The home exposes Create/Browse before the optional desktop composer. Recent thumbnails open the **exact selected memory**, in place, with focus returning to their opener. Native captions, sender, real media and sample labels use the shared MemoryCard. Challenges/receipt-based done marks, couple-memory gallery filter, quiz, hashtag copy, existing notices and recovery remain. Desktop quick-composer text/files/tab survive language/back navigation in this page session and release old object URLs.
- Create entry puts Photo, Strip, Boomerang and Video together before Upload/Wish/Voice, using current capacity and feature gates. Existing capture timers, drafts, media permissions, strip editing, wish/voice shared review and real submission/recovery paths are reused. Button names remain stable for keyboard and existing capture integration.
- A quiet gallery grid replaces the rope/drag presentation. Photos/strips and videos/boomerangs are correctly grouped; wishes, voice, challenges and couple memories retain their filters. Filters wrap on phones and support roving keyboard arrows/Home/End. Thumbnails alone may truncate long text; full cards show the entire caption/wish. No gallery clip/voice autoplay.
- The shared manual dialog retains arrows, counter, swipe, keyboard/Escape and focus containment/return. Comments/reactions now stay beside the selected memory on desktop and below it on phones. Existing Save/original and Story actions remain. Viewer reading position and native comment drafts survive language changes. In-flight comments lock their fields across replacement, share one request, and clear only after confirmation; failed retries retain their client ID. Editing a previously attempted comment starts a new comment identity.
- Gallery filter, scroll, pagination and last/opened memory are event-scoped, including a memory fallback when sessionStorage is unavailable. Returning from quiz or device recovery uses its actual same-event caller and avoids self-return loops. Quiz answers, progress, completed score and record indication survive language changes; changing the actual question fingerprint resets that quiz state. Existing device-local best scores remain.
- Explicit slideshow remains a separate action. It now renders shared cards, full captions and separate subtitles/transcripts, with original playback/pause/sound/fullscreen controls. A native modal contains focus, Escape closes it and restores the initiating control. This guest slideshow is distinct from the venue screen, whose redesign belongs to Step 9.

## Truthful access and lifecycle

Public adapter results are filtered defensively to exclude private, pending, rejected/hidden and receipt-only rows. Backend lists/rules remain the authority. Own receipts come only from `mine.js`: up to 20 entries from the last three days, with last-known receipt status and at most the retained thumbnail. The interface explains this when own receipts exist; it does not promise automatic erasure of browser storage or a complete original file. Pending/private receipts have no public interactions or unverified full-media fetch. A private receipt never becomes public merely because its status is approved.

Uploads closed and access expired are separate states. Closed uploads retain the legitimately open wall and reactions. Expired guest routes remain sealed; local recovery remains available without reopening the server wall or capture. Opening the gallery/picker does not start another event's upload retries. Demo comments/reactions remain actual browser-only storage, with sample labeling and device-only copy. No package, general-host, ownership, moderation or privacy-schema changes.

`guest-navigation.js` holds page-session per-event visit/comment/quiz/caller data; it never authorizes access or submits anything. Existing `kenang-wallview-{slug}`, mine, outbox, language, text and sound storage remain in use. These UI drafts are not durable cross-device drafts.

`hero-open.js` keeps its original states, timings and photo-to-hero geometry. Added disposal cancels timers/removes its resize listener without an abandoned sound/completion callback; Skip stays above an overlapping credit at large text without moving the animation. No-cover letter timers/player/listener are disposed by the landing screen. Sealed-envelope timers also cancel on departure. Once-per-visit welcome is now event-scoped rather than one global flag; switching language/returning does not replay it, including a preview within the same visit. Marketing opening, `envelope.js`, `postmark-send.js`, original animation CSS and photo developing remain intact.

## Validation

- **322 tests in 23 affected suites passed**: guest state/caller isolation, unsafe owner/cross-event return rejection, own receipts/retention, public filtering, real API visibility/comments/reactions, settings/quiz compatibility, translations, capture/strip/frame history, setup receipts, consent, outbox/duplicates/capacity and adapters. **Four foundation CSS/font/isolation tests**, both production builds and API typecheck passed. The existing Firebase vendor-chunk warning remains.
- **96 layout states**: six entry/picker/home/gallery/create/quiz routes × 390/1440 px × BM/EN × normal/200% with A+ × normal/reduced motion. No horizontal page overflow or script errors. Visual review corrected inherited overlay-class collisions, thumbnail sizing, phone header/control layout and dark-button foregrounds.
- **Four journey checks**: bad/good code and native input retention; picker/event context; exact recent viewer/comments/focus; gallery filters/arrows, actual adapter interaction calls, explicit slideshow and quiz/caller; own private/pending receipt isolation; sealed recovery. These grouped checks use intercepted HTTP fixtures, not a running backend.
- **Five additional checks**: covered and no-cover keyboard openings cancel on an event switch and do not replay on return; useful empty and uploads-closed states; actual isolated demo comment/reaction persistence after reload without API writes.
- **Four interaction checks**: language change during a pending comment cannot duplicate it or lose native fields; failed comment retries keep ID/payload; keyboard filters, touch-style pointer swipe, arrows, viewer reading position and focus return survive language replacement; a completed quiz retains its score and returns to the gallery.
- **Three real local-backend journeys** use an anonymous guest against the separate running Worker/D1/R2: actual lowercase printed-code lookup, exact approved recent wish, actual comment/reaction persistence from home into gallery. The successful run creates one fresh synthetic memory/event; one earlier exploratory run also left one synthetic fixture. Console OTP uses a synthetic `example.test` account; no real inbox/OAuth or customer data. No mocked backend receipts in this script.
- Existing regression scripts passed: capture's **16 preference/viewport configurations across its four modes** plus source/recording/cancellation journeys; **four dashboard/moderation/save-failure checks**; submission's **12 normal/reduced receipt-ceremony cases, seven recovery/result journeys and 16 review layouts**. Foundation's **16 states and five receipt scenarios** passed.
- Protected animation comparison passed across four viewport/motion cases: **88 selector/case measurements** for marketing, covered/uncovered guest opening and postcard matched the original baseline. Only non-painted zero-width border colour is normalized; original state sequences remain exercised. Original ZIP SHA-256 remains `d0a928b8fe06fa0c67b3dd7021956f32fbf47b117be1689c022cb37c32700e16`.

## Limits and review

Browser fixture checks use real local image/media files and Chromium APIs with synthetic camera/microphone devices; these are not physical-device tests. Touch swipe is dispatched through pointer events. Physical iOS/Android, hardware permissions, screen readers, live OAuth/inbox and a live/emulated Firebase backend remain unverified. Legacy Firebase private media remains unsupported; existing capability-aware review rules are unchanged. No framed-clip export or new full-caption export is implied by a CSS frame; existing originals/Story behavior remains.

Step 4 migration **0014 is still applied only to the isolated temporary database**. Normal local API uploads require deliberately applying that earlier migration; the demo preview works independently. Step 8 adds no migration and changes no normal/customer database.

- [Guest demo](http://127.0.0.1:5186/demo) — original covered opening; create, browse and quiz remain in this event.
- [Guest gallery](http://127.0.0.1:5186/demo/wall).
- [Code entry](http://127.0.0.1:5186/join).
- [Screenshots/results](http://127.0.0.1:5185/evidence/step-08/).
- [Planning reader](http://127.0.0.1:5185/#doc-guest).

Reproduce with the Playwright/Chromium variables in `foundation.md`; fixture scripts require the local Vite preview and prior test-media fixtures. The backend script additionally requires the isolated migrated temporary Worker/D1/R2 service, never a production endpoint.

```sh
node scripts/check-guest-journey.mjs
node scripts/check-guest-states.mjs
node scripts/check-guest-interactions.mjs
node scripts/check-guest-backend.mjs
node scripts/check-capture.mjs
node scripts/check-dashboard-extra.mjs
node scripts/check-submission.mjs
npm run check:foundation
npm --prefix api test -- test/guest-navigation.test.ts test/mine.test.ts test/wall.test.ts test/couple-i18n.test.ts test/router-store.test.ts test/submission.test.ts test/outbox.test.ts test/memory-presentation.test.ts test/capture.test.ts test/strip-editor.test.ts test/setup-progress.test.ts test/memories.test.ts test/duplicates.test.ts test/free-plan.test.ts test/api-store.test.ts test/frames.test.ts test/strip-layouts.test.ts test/schema.test.ts test/overlay.test.ts test/consent.test.ts test/consent-record.test.ts test/review.test.ts test/weddings.test.ts
npm run test:foundation
npm run build
npm run build:edge
npm --prefix api run typecheck
```

Next: **Step 09**, `prompts/09-venue-tools.md`. Keep this guest flow, public/own-receipt distinction, shared card, real navigation and protected ceremonies while migrating venue/QR/exports. Step 9 and subsequent stages have not started. No commit, push, merge, deployment, review-archive publication or customer-data mutation.
