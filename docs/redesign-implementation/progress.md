# Implementation progress

## Step 01 — complete locally

Added scoped Tailwind 3.4/ESM compilation, shared tokens and locally hosted redesign fonts, the adapted guest component style layer, reusable vanilla-JS primitives and a development-only interactive review. Existing screens have not yet been visually migrated.

Both protected animation families remain active and their implementation files are unchanged. No backend/schema/settings changes, commits, pushes, merges or deployments were made. The original redesign ZIP is unchanged.

Validation: 4 foundation tests and 138 existing tests passed; API typecheck and both production build modes passed; 16 browser component states and five mocked/local submission scenarios passed. See [foundation.md](foundation.md) for commands, scope, evidence and limitations.

Preview: http://127.0.0.1:5186/papan?foundation

## Step 02 — complete locally

Added the selected-event owner shell, readable My events, final Stage 4 sign-in with real OTP/Google handlers, four-step creation and partial-failure recovery, and redesigned Details/Appearance/Events. Canonical dashboard routes, previews in new tabs, all palettes/custom-last, cover controls, upload switch and immutable event links/codes remain. Save failures retain their drafts and retry independently; language changes preserve native input. Existing dashboard/tool bodies remain for their designated steps.

Validation: 142 relevant regression tests and four foundation tests; API typecheck and both builds; 60 browser layout states; 16 foundation states and five mocked/local submission cases; protected animations matched across 36 measurement groups. A separate local Worker/D1/R2 verified actual OTP, create/recovery, edit, cover upload, upload-switch persistence and guest preview. Fixtures, live OAuth/inbox and physical-device limitations are documented in [owner-experience.md](owner-experience.md).

Both protected animation families and the original ZIP are unchanged. No backend/schema changes, customer-data mutations, commits, pushes, merges or deployments.

Preview: http://127.0.0.1:5186/app · [Screenshot gallery](http://127.0.0.1:5185/evidence/step-02/).

## Step 03 — complete locally

Implemented all six dashboard bodies, with Settings first: an index, effect/audience/save guidance, all frames and 11 strip papers, full PNG controls, thank-you and venue autosave. The event queue retains independent failures and current drafts, validates music, serializes other settings actions and guards navigation. Quiz keeps explicit Save. The demo exposes the full settings and persists its PNG locally without creating a memory.

Review connects real pending/private/public/hidden counts, visible bulk selection, approval/rejection/hiding/restoration, stack/keyboard interaction, detail comments/reactions and named permanent deletion. Existing readiness fingerprints and acknowledgements remain. Owner exports retain approved private content with accurate copy. Main preview proxy connectivity is restored without editing environment files.

Validation: **159 relevant tests + 4 foundation tests**, API typecheck and both builds passed; 144 browser layout states, six interaction journeys and four extra checks passed. A separate running local Worker/D1/R2 passed seven journeys using only fresh synthetic test records. Protected animations matched all 36 measured groups; 16 foundation states and five receipt scenarios passed. See [dashboard.md](dashboard.md) for evidence, commands and limitations.

Preview: http://127.0.0.1:5186/demo/admin?tab=tetapan · [Screenshot gallery](http://127.0.0.1:5185/evidence/step-03/).

No backend/schema changes, customer-data changes, commit, push, merge or deployment. Original ZIP unchanged.

## Step 04 — complete locally

Added one shared MemoryCard for six memory types, real playback/posters, full captions and separate approximate subtitles/transcripts. The manual viewer, moderation/setup details and clip compose now consume it. Existing composited photos/strips receive no second frame; receipt-only copies never request unavailable full media. New clips retain enabled frame choice, style/identity and immutable PNG versions through save/read/outbox/retry. Private/owner access, stable duplicate identity and package capacity remain enforced.

Added nullable migration 0014 and retained versioned API/demo PNG assets across replacement/removal with normal event-retention cleanup. **Migration applied only to a temporary test DB**; normal/customer databases remain untouched. Normal API writes require the migration before testing. Optional Firebase snapshot rules are local changes, not deployed/emulator-verified, and do not add a legacy PNG-history service.

Validation: **208 relevant tests + 4 foundation tests**, API typecheck and both builds passed; 160 browser card states, capture/retry/receipt-only and demo-history checks, three running isolated Worker/D1/R2 journeys, 16 foundation states and five receipt scenarios passed. All 36 protected-animation measurement groups matched. See [memory-card.md](memory-card.md) for the contract, commands, evidence and physical-device/Firebase/export limitations.

Preview: http://127.0.0.1:5186/papan?memory-cards · [Evidence gallery](http://127.0.0.1:5185/evidence/step-04/).

The protected animation implementation files and original ZIP remain unchanged. No commit, push, merge, deployment or customer-data mutation.

## Step 05 — complete locally

Replaced split camera layouts with one four-mode workspace and a persistent preview. Page-session event/mode drafts retain raw source-shot IDs, frame choice, captions/subtitles/name, original clips and editor options through ordinary switching, language and back navigation. Camera streams are reused where compatible; Video alone requests a microphone. Countdown/recording/encoding, imports and late permissions have cancellation/generation guards. Continue/keep/discard dialogs, route guards, track cleanup, timers/Group, facing, gallery, filters/name-on-photo and secondary wish/voice actions remain.

Matching receipts retire only their own capture draft, preserving a newer draft after a late response. Existing sending, outbox, privacy, limits, shared frame history and protected animations remain. Silent-video fallback was not added. Drafts are memory-only for this page session, distinct from durable queued submissions. No Step 5 backend/schema changes.

Validation: **223 tests in 14 relevant suites + 4 foundation tests**, API typecheck and both builds passed. **64 browser capture layout states**, capture/draft journeys, six failure/permission/navigation journeys, three feature/gallery/event journeys and the updated submission/outbox regression passed. Foundation's 16 states/five receipt scenarios passed; all 36 protected-animation groups matched. Camera/recording checks use real Chromium media APIs with synthetic test devices and intercepted HTTP, not physical devices or running-backend uploads in this step. See [capture.md](capture.md) for exact scope and limitations.

Preview: http://127.0.0.1:5186/demo/create (choose camera) · [Evidence gallery](http://127.0.0.1:5185/evidence/step-05/).

Original ZIP unchanged. No commit, push, merge, deployment, normal/customer database mutation or live upload.

## Step 06 — complete locally

Implemented the non-destructive strip editor on the capture draft: independent count/layout/paper, all owner-enabled papers, stable source IDs, explicit retained-photo selection, set-aside/put-back, per-cell real-camera/gallery replacement, accessible reorder and 30-change Undo. Filters/name-on-photo retain feature gates. Captions/name and empty strips survive language/back changes. One-cell strips remain strips; camera partial-count changes share the same source model.

A decoded/filter cache and latest-only renderer reuse the original strip geometry for lightweight previews and final JPEGs. Only the latest completed final file enables the unchanged consent/submission/outbox path. Original postcard/developing/envelope implementations remain. No schema, backend rule or customer data changes.

Validation: **237 tests in 16 suites + 4 foundation tests**, both builds and API typecheck passed. Sixteen editor layout states, source-edit/undo/retake/empty-language/final-failure journeys, all 132 real layout/paper combinations (484 representative cell samples), the updated capture regression/64 layouts and the actual demo partial-capture/editor check passed. Foundation's 16 states/five receipt cases and all 36 protected-animation measurement groups passed. Browser receipts are mocked; physical devices, screen readers and running-backend uploads were not verified in this step. See [strip-editor.md](strip-editor.md).

Preview: http://127.0.0.1:5186/demo/create → Photo strip → Edit strip · [Screenshot/results gallery](http://127.0.0.1:5185/evidence/step-06/).

Original ZIP unchanged. No commit, push, merge, deployment or normal/customer database mutation.

## Step 07 — complete locally

Implemented shared six-type review, full captions and separate subtitles/transcript, typed-field preservation, real playable previews, capability-aware private voice/video and accurate receipt/result/recovery layouts. Immutable event-scoped retries retain their original identity even when persistence fails; confirmed-but-undurable receipts avoid duplicate transport during the visit. Intentional edit-as-new copies require a new ID and leave the original queue/receipt intact. Device recovery retains the real 24-hour retry-stop behavior and explicit discard.

The original receipt-only postcard flip, DIHANTAR/Peti kenangan and photo/strip developing remain, with keyboard skip and no repeat on result/language restoration. Setup tests record receipt identity only after acceptance. API/Firebase/demo semantics remain distinct. No new backend schema or rules; Step 4 migration 0014 is still applied only to the isolated test database.

Validation: **254 tests in 18 suites + 4 foundation tests**, both builds and API typecheck passed. **12 ceremony cases, seven recovery/result journeys, 16 review layout states and four extra recording/demo/storage/capability journeys** passed. Three real isolated Worker/D1/R2 journeys verified private lost-response retry, ownership, setup receipt and text-only approval/free capacity. The existing strip editor's 16-layout/integration checks passed. Foundation's 16 states/five receipt scenarios and all 36 protected-animation measurement groups passed. See [submission.md](submission.md) for fixture/backend distinctions, exact commands and device/Firebase limitations.

Preview: http://127.0.0.1:5186/demo/create · [Screenshot/results gallery](http://127.0.0.1:5185/evidence/step-07/).

Original ZIP and protected animation implementations unchanged. No commit, push, merge, deployment or customer-data mutation.

## Step 08 — complete locally

Connected code entry, real event picker/context, arrival/home/create, a quiet gallery, shared manual viewer with comments in context, explicit slideshow, wish/voice entry and quiz. Recent memories open themselves; filters, scroll, opened item, comment drafts and quiz progress survive language/caller navigation without mixing events. Public and own receipt-only data remain distinct. Closed uploads, sealed access, demo isolation and local recovery remain truthful.

Original covered/no-cover envelope timings and geometry survive, with event-scoped visit state and disposal of abandoned timers/listeners. Large-text Skip remains accessible above the credit. Original marketing, postcard/Peti kenangan and developing sequences remain. No backend/schema or package changes.

Validation: **322 tests in 23 suites + four foundation tests**, both builds and API typecheck passed. **96 guest layouts, four grouped journey checks, five extra state/demo checks, four interaction/race checks and three real isolated Worker/D1/R2 journeys** passed. Existing capture configurations, four dashboard checks, twelve submission ceremony cases/seven states/sixteen reviews, foundation's sixteen states/five receipt scenarios and **88 protected-animation selector/case measurements** passed. See [guest-browsing.md](guest-browsing.md) for commands, evidence and physical-device/Firebase limitations.

Preview: http://127.0.0.1:5186/demo · http://127.0.0.1:5186/demo/wall · [Screenshot/results gallery](http://127.0.0.1:5185/evidence/step-08/).

Original ZIP unchanged. No commit, push, merge, deployment or customer-data mutation. The ordinary local API database still needs Step 4 migration 0014 before new API uploads; only the isolated test DB is migrated.

## Step 09 — complete locally

Adapted all three venue layouts to shared cards, muted clips and font-measured full-caption paging. Saved intervals remain unchanged; long captions and measured clip duration extend local dwell. Public-only polling removes moderated cards. Restyled Link & QR, designer, public keepsake/report and Downloads in the owner shell, retaining six real QR templates, A6–A3 printing and QR-only PNG. Added separate full-caption still-card PNG export for supported wishes and stills, preserving originals, ZIP, voice, Story and reel.

Validation: **246 tests in 15 suites + 4 foundation tests**, both builds and API typecheck passed. Twelve venue timing cases, 40 owner layouts and six failure/media/native-script checks passed. Actual QR raster decode, four PDF sizes, QR-only PNG, frame guide and full-caption PNG verified. Foundation's 16 states/five receipt cases, six-type normal/reduced submission ceremony and **88 protected-animation selector/case measurements** passed. Browser checks use isolated fixtures, mocked time and injected clip metadata where stated; no new running-backend integration or physical-device verification this step. See [venue-tools.md](venue-tools.md) for commands and limits.

Preview: http://127.0.0.1:5186/demo/slideshow?preview=1 · http://127.0.0.1:5186/demo/standee · [Screenshots and actual outputs](http://127.0.0.1:5185/evidence/step-09/).

Original ZIP unchanged. No commit, push, merge, deployment or customer-data mutation. Ordinary local API uploads still require Step 4 migration 0014; only the isolated test database has it.

## Step 10 — complete locally

Applied Stage 4 marketing/pricing and buying composition around the original envelope, with manual how-it-works tabs, shared captioned sample/gallery versus explicit venue playback, pause controls, labelled device-only demo links and broader wedding wording. Free/paid facts still come from shared packages; actual upgrade amounts, offers and phone remain API-authoritative. Upgrade/payment now connect to the owner shell, display the exact existing BM WhatsApp message with manual-copy fallback, preserve provider/manual activation and trust real order status. Full legal content and the final real OTP component remain. Stale billing responses cannot replace newer results.

Validation: **158 tests in nine suites + four foundation checks**, both builds and API typecheck passed. **48 marketing layouts**, four interaction groups, five supplemental state journeys and the owner regression's **60 layouts/five interaction groups** passed. The existing submission regression passed **12 ceremony cases, seven recovery journeys and 16 review layouts**. All **88 animation measurements** and state/timing comparisons passed with 22 explicitly recorded marketing positioning/hero-height adaptations. Browser checks use isolated fixtures; physical devices, actual inbox/payment/WhatsApp and live Firebase remain unverified. See [marketing-buying.md](marketing-buying.md) for details and reproduction.

Preview: http://127.0.0.1:5186/ · http://127.0.0.1:5186/harga · http://127.0.0.1:5186/app?intent=signin · [Screenshot/results gallery](http://127.0.0.1:5185/evidence/step-10/).

Original ZIP unchanged. No commit, push, merge, deployment or customer-data mutation. Ordinary local uploads still require Step 4 migration 0014; no migration was applied this step.

## Step 11 — complete locally

Restyled API activation and legacy Firebase Studio in a shared staff presentation with separate auth/data paths. Upgrade availability is derived from offers; payment/wall/cleanup claims remain distinct and absent event state is Unknown. Activation reviews an immutable actual amount/note, prevents overlapping requests, handles retry and accepts only the authoritative grant response. The sole backend addition is authorized, escaped partner-name search; activation/audit/expiry semantics remain unchanged.

Studio retains Open/Dashboard/Edit and all More actions, named safe deletion, custom access days with explicit Use package default, required full names and immutable existing slugs. It preserves frames, switches, metadata and other settings through saves; failed/late approval loads cannot overwrite them. No free Firebase product, collision/alias migration or blanket audit claim was added. Scoped desktop/mobile layouts, BM/EN/A+, menus, section navigation and route cleanup are verified.

Validation: **165 tests across nine suites + four foundation checks**, both builds and API typecheck passed. **32 staff/Studio layout states**, three interaction groups and **four race groups** passed, plus the owner's **60 layouts/five interaction groups** and submission's **12 ceremony cases/seven recovery journeys/16 layouts**. All **88 protected animation measurements**, state sequences and timings match. API tests run actual Worker/D1 logic in an isolated harness; browser checks use API/Firebase stand-ins. Live Firebase, physical devices, real Google handoff and bank actions remain unverified. See [staff-studio.md](staff-studio.md).

Preview: http://127.0.0.1:5186/app/admin (API admin session) · http://127.0.0.1:5186/studio (separate Firebase authorization) · [Screenshots/results](http://127.0.0.1:5185/evidence/step-11/).

Original ZIP unchanged. No commit, push, merge, deployment, customer-data write or production-role change. No new migration. The ordinary local API upload database still needs Step 4 migration 0014; only the isolated test DB has it.

## Step 12 — local automated acceptance complete

Audited the 87-board map and both feature inventories against the implementation. Fixed a shared-viewer crash for sample/legacy memories without IDs, missing pricing/legal router cleanup, misleading clipboard-success messages, and production access to the old review board. Existing controls, data rules and original envelope/postcard geometry/timings remain intact. No new schema or package change.

Validation: **723 API tests in 53 files, four foundation tests, API typecheck and both production builds passed**. All **24 existing fixture scripts** pass after the viewer repair/rerun; **five extra interaction groups, three production browser groups, five existing real isolated-backend scripts and three new staff/receipt groups** pass. **88 protected-animation measurements**, state sequences and timings match. Actual local API OTP/create/edit/uploads/moderation/history/retry/comments/reactions/staff grant/audit/authorization and a receipt-before-ceremony pending wish were verified. A temporary synthetic staff role was restored; no funds/customer data/production roles were changed. Production scan found no review archives/runtime/fixture controls.

See [acceptance.md](acceptance.md) and [evidence](http://127.0.0.1:5185/evidence/step-12/) for the route/control matrix, exact commands, first failure and rerun, distinctions between fixture/backend/hardware checks and deferred product work. Physical iOS/Android capture/audio/export, live Firebase/Google/mail/payment/WhatsApp, screen readers and full browser zoom remain open; local automated completion does not certify them. Vite retains its large-chunk warning.

Preview: http://127.0.0.1:5186/ · http://127.0.0.1:5186/demo/admin?tab=tetapan · http://127.0.0.1:5187/app (isolated migrated API) · http://127.0.0.1:5188/ (built public preview).

The ordinary local database still needs migration 0014 before new API uploads. Only the isolated test DB has it. Original ZIP unchanged. No commit, push, merge, deployment or archive publication. No next implementation step has been started; use the documented acceptance limitations for subsequent device/live-service validation.
