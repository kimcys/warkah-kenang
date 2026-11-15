# Step 12 · Local acceptance

Completed 14 November 2026. **The redesign passes local automated acceptance. Physical-device and live Firebase acceptance remain open.** Nothing was committed, pushed, merged, deployed or written to customer data. The original design ZIP is unchanged.

## Findings resolved

- The shared viewer crashed on existing homepage samples/legacy cards without stored IDs. Reading-position restoration now requires both saved state and an actual matching ID. The existing homepage sample opens, advances and returns focus correctly.
- Pricing/privacy/terms did not register their page cleanup with the router. They now release header scroll listeners and mobile menu locks when leaving. Three route-lifecycle regressions cover this.
- Guest/result hashtag and pricing phone-copy actions reported success after clipboard refusal. They now show BM/EN manual-copy guidance and keep the actual submission state unchanged.
- The old `/papan` icon/motion review board was reachable in production. It now stays development-only, as do the foundation/card review tools. The actual build contains no board chunk, prototype runtime, review archives or fixture markers.

No new data migration, production permission change, package change or animation redesign was introduced in Step 12. The postmark helper changed only its stale explanatory comment.

## Exact validation

| Check | Final result |
| --- | --- |
| `npm --prefix api test` | **723 tests passed, 53 files**, no failed tests |
| `npm --prefix api run typecheck` | Passed |
| `npm run test:foundation` | **4 passed** |
| `npm run build` | Passed, Firebase-target frontend compilation only |
| `npm run build:edge` | Passed, API-target frontend compilation only |
| Existing fixture browser regression scripts | **24 scripts passed after one repaired-viewer rerun** |
| New clipboard/sample/sound checks | **5 groups passed**; real isolated demo IndexedDB and Web Audio scheduling, fixture event/API data |
| Route lifecycle | **3 checks passed**, included in the 24 scripts |
| Running isolated backend browser scripts | **5 existing scripts passed**, plus **3 new staff/receipt groups** |
| Production build browser | **3 groups passed**: public pages, manual sample and unavailable review controls |
| Production artifact scan | **63 files / 2,733,529 bytes**, zero forbidden artifacts/markers |
| Protected-animation comparison | **88 selector/case measurements**, zero differences; four normal/reduced phone/desktop cases, identical state sequences and helper timings |

The first complete browser matrix exposed the sample-viewer defect. Its initial failing log is retained; the same card regression subsequently passed **16 configurations / 160 cards** after the fix. This is recorded as a repair and rerun, not erased or counted as an initially clean run. The production-page checker also needed its selector corrected for the existing pricing container before passing; no application change was needed for that check.

Fixture browser coverage includes 60 owner layouts, 144 dashboard layouts, 96 guest layouts, 48 marketing layouts, 32 staff/Studio layouts, 40 venue/tool layouts, 16 capture configurations, 16 strip-editor configurations, 16 review layouts and 16 shared-card configurations. These are script-defined configurations, not physical devices or a count of unique pages. The strip compositor verified **132 real layout/paper combinations and 484 cell samples** with JPEG encode/decode, including 5a/5b and single-cell strips. All 11 strip papers remain available according to owner settings.

## Board and feature acceptance matrix

All **87 boards** retain their mapping in [board-map.md](board-map.md). Specimen/overview/checklist boards are requirements, not new production routes. Later S9–S11 guest corrections supersede early guest exclusions; final S4 sign-in supersedes S2 sign-in. The two existing [feature inventories](../redesign-review/feature-inventory.md) and [guest inventory](../guest-redesign-review/feature-inventory.md) were used with the [study](study.md) and [animation contract](animation-contract.md).

| Boards / surface | Retained controls and authority | Acceptance evidence / limits |
| --- | --- | --- |
| S1/S11 foundation and navigation | Scoped Tailwind, cream paper, event accents, BM/EN/A+, native text, focus/menu/dialog semantics; no global reset on envelopes | Foundation test/browser; owner/dashboard/guest/staff phone and desktop matrices; CSS 200% text checks are not full browser zoom or screen-reader certification |
| S2 and final S4 sign-in; `/app`, editor | Actual OTP send/verify/resend/errors, safe authorized return, selected event, four-step creation, partial first-event recovery, custom stable slug; full names/details/optional venue, cover crop/remove, palettes/Royal Gold/custom-last, upload switch, preview, undo and confirmed deletion | Owner/auth/edit tests, 60 fixture layouts and actual isolated OTP/create/edit/crop/R2/reload/preview checks; no actual inbox delivery or live Google sign-in |
| S3 six dashboard paths | Ringkasan/Persediaan/Semakan/Kuiz/Muat turun/Tetapan; prominent editor and owner tools; previews open separately | Canonical navigation tests and browser event-switch/return tests; no prototype route replacement |
| S3 complete settings | off/text/all, upload switch, frames/enabled order, all 11 papers, custom PNG upload/replace/remove/guide, thank-you, three venue layouts, 5/7/10/15 seconds, wishes/QR/ticker/music, couple photo/caption | 144 layout states, full demo settings, autosave ordering/failure/race checks; real isolated saves/PNG operations/reload; no mount writes or silent approval of pending/private content |
| S3 review/readiness/quiz/downloads | Individual/bulk approve/reject/hide, private separation, comments/reactions, stack shortcuts, supported undo, named permanent deletion, accurate counts; real detail fingerprints/test receipt/caption and explicit QR/TV acknowledgements; quiz explicit Save | Relevant API/setup/review tests and fixture checks; actual isolated moderation/count/quiz checks; seed data cannot complete setup and queued work is not a receipt |
| S7 capture / S11 cancellation | Persistent Photo/Strip/Boomerang/Video, timer options, Group/facing/mirroring, gallery, filters/name-on-photo, wish/voice; event/mode drafts and cancellable work | Actual Chromium MediaRecorder with synthetic streams and encoded clips, permission/error/late-callback/cleanup checks; physical cameras/microphones remain unverified |
| S8/S11 strip editor | Independent count/layout/paper, source IDs, reorder/retake/replace/undo/set-aside, captions/filters/name; one strip equals one memory | Counts 1–6, all real layouts including 5a/5b, 11 papers and latest-render/failure checks; no replacement with prototype five-photo geometry |
| S9 shared card / S11 history | Photo/strip/boomerang/video/wish/voice; full captions, sender/event, no double framing, real playback/posters, distinct subtitle/transcript; immutable frame history | 160 fixture cards, real recorded clips, round-trip/privacy/outbox tests and actual isolated immutable PNG replacement/removal/private-access checks |
| S9/S10 review/results/device recovery | Caption 400 versus subtitle 600; stable immutable retry ID, retained typed fields, permanent failures, 24-hour retry stop, storage success before local-save claim; API/Firebase privacy capability differences | Outbox/submission tests, seven browser recovery journeys and four supplemental groups; actual accepted-then-lost-response retry creates one memory/capacity slot; demo uses real isolated browser storage |
| S10 arrival/home/code/gallery/quiz | Covered/no-cover envelope, code lookup/event picker, exact recent memory, manual arrows/counter/swipe/keyboard/Escape/focus, comments/reactions, explicit autoplay, reading/filter/scroll/quiz restoration, challenges/couple memories/hashtag/sound, empty/closed/sealed recovery | 96 layouts, state/interaction checks; actual isolated code/comment/reaction journeys; pending/private receipts fetch no unverified full media, sealed access stays sealed |
| S6/S10 venue and owner tools | All three layouts, public-approved live polling/arrivals, QR/ticker/music/start/fullscreen, muted clips, full-caption pages, unchanged saved timing; Link & QR, six templates, A6–A3, guide/print enquiry and readiness acknowledgements | Twelve venue timing cases; real QR decode, four browser-generated PDF sizes, QR-only PNG and caption PNG; clip duration injected where stated, YouTube/fullscreen physical screen not certified |
| S6 downloads/keepsake/report | ZIP/originals/voice download/merge/Story/reel retained; separate full-caption still PNG, honest empty/failure states and ownership/privacy limits | Export/frames/site-photos tests and browser actual artifact checks; no claim that CSS clip frames export a matching MP4/WebM, no designed-sheet PNG claim |
| S4 public marketing/pricing/buying/legal | Existing envelope, how-it-works, labelled manual sample, gallery versus screen, pause/FAQ; shared free 3 memories/3 days and paid 1–2 events/14 days, actual prices/offers/WhatsApp message/manual activation/order states; full legal/contact content | Marketing/pricing/billing/legal tests, 48 layouts, error/status/copy/return checks; exact real providers/offers retained; no bank transfer, WhatsApp handoff or live payment performed |
| S5 staff activation / legacy Studio | Separate auth/store paths; authoritative offers, amount/note, named confirmation, grant/audit/error/race handling; Studio Open/Dashboard/Edit and More QR/copy/delete, custom days/default, full names/stable slug/settings preservation | Staff/API tests, 32 layouts/four race groups; actual isolated staff grant and audit, updated offer and subsequent role-denial checks; Studio browser checks use Firebase stand-ins, not live permissions |

## Protected animation acceptance

- Marketing seal split → flap → rising card → expanding photo, covered guest photo handoff and no-cover letter opening remain the original implementations. Normal/reduced motion, phone/desktop, keyboard, skip, event visit isolation and cancelled openings are checked.
- Photo, strip, wish, voice, video and boomerang pass the existing **12 normal/reduced ceremony cases**: postcard flip → dated DIHANTAR → Peti kenangan. Photo/strip developing, keyboard skip, receipt-only once, language remount and queued/failed/no-local-storage branches are covered.
- A separate **actual anonymous local-API wish** was observed to receive HTTP **201 before** its single normal-motion ceremony. It remained pending and excluded from the public wall; switching language did not send or celebrate again. No response was mocked for that journey.
- Real browser Web Audio scheduling obeys off/on/off. Audible speakers, volume, mobile audio unlock and sensory quality require hardware checks. The baseline helper directly exercises animation geometry with fixtures; it is not an upload integration test.

## What was real, and what remains open

Real backend browser tests used `http://127.0.0.1:5187` and its configured proxy to a separately persisted local Worker/D1/R2 on port 8791. Migration 0014 is present there. Actual sessions, fake-email console OTPs, ownership, uploads, moderation, code lookup, comments/reactions, lost-response retries, overlay bytes, audit rows and staff endpoint denial were exercised. Only newly generated synthetic records were changed or deleted. A temporary synthetic staff role in that guarded database was restored; the test grant used **RM0 and a TEST ONLY note, with no funds**. This proves activation mechanics and audit, not payment collection. API tests additionally cover expiry/purge/activation and entitlement transaction behavior.

Firebase-target compilation passes, but Firebase browser flows use adapter stand-ins. **Live Firebase rules/permissions, Google popup, real mail delivery, real payments/WhatsApp, physical iOS Safari/Android Chrome capture/audio/export, printer/venue hardware, screen readers and full browser zoom remain unverified.** Fonts outside local font assets can use fallbacks in network-isolated tests. No suitable playable demo voice/video asset was approved; the demo honestly reports their absence and ships no prototype test tone.

The ordinary local database on port 8787 **still requires migration 0014 before new API uploads**. Acceptance deliberately did not alter it. Use the isolated preview on 5187 for new API test events. Applying a database migration to another environment is a separate operation.

## Deliberately deferred product features

- General-event/host schema, programme moments and cultural content beyond optional editable wedding wording.
- Durable cross-device capture drafts and a universal hashtag/code-search contract.
- Private media extensions/free-cap parity for the legacy Firebase product.
- Pixel-matching framed clip MP4/WebM export; full designed-sheet PNG export.
- Studio slug/collision/alias migration, expanded reserved names and a general actor-audit trail.
- Automated online checkout/activation, restoration of purged files, paid/free rule changes and new retention policies.
- Suitable licensed/approved demo voice/video assets and the hardware/live-service checks above.

These are not silently presented as working features. This acceptance pass authorizes no deployment or next implementation stage.

## Reproduction and local previews

Run the validation commands above. Browser scripts use `WARKAH_PLAYWRIGHT_MODULE` and `WARKAH_CHROME` for the installed Playwright/Chromium paths. `node scripts/check-redesign-acceptance.mjs fixtures` runs the 24 checks; `backend` runs the five existing guarded local integrations. Also run `check-acceptance-interactions.mjs`, `check-acceptance-backend.mjs`, `check-production-assets.mjs`, and `check-production-browser.mjs` (production preview on 5188). These tests require the stated local servers; backend scripts intentionally refuse an unrecognized test environment. The staff test mutates only newly created isolated synthetic records and restores its temporary test role in `finally`.

- [Homepage](http://127.0.0.1:5186/) · [Pricing](http://127.0.0.1:5186/harga) · [Guest demo](http://127.0.0.1:5186/demo?welcome)
- [Complete demo settings](http://127.0.0.1:5186/demo/admin?tab=tetapan) · [Guest gallery](http://127.0.0.1:5186/demo/wall) · [Venue preview](http://127.0.0.1:5186/demo/slideshow?preview=1)
- [Isolated API account/create](http://127.0.0.1:5187/app) · [Staff](http://127.0.0.1:5187/app/admin) (separate admin authorization required) · [Legacy Studio](http://127.0.0.1:5186/studio) (separate Firebase authorization)
- [Built public preview](http://127.0.0.1:5188/) · [Acceptance evidence](http://127.0.0.1:5185/evidence/step-12/) · [Planning reader](http://127.0.0.1:5185/)

Compact results are in `evidence/step-12/`; full logs and baseline captures remain under `/private/tmp/warkah-step12` and `/private/tmp/warkah-foundation/step12-{before,final}`. Earlier galleries retain the detailed visual comparisons. No review material is included in production assets. Vite still reports its existing large-chunk warning; build success does not replace performance profiling on real devices.
