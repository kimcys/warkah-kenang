# Warkah redesign implementation prompts

Use the shared contract first, then one numbered prompt at a time in the coding agent working in this repository. These are future execution prompts; writing them does not authorize implementation during the study-only request.

# Shared contract for every implementation step

Use this contract once at the start of the implementation conversation. Each numbered prompt below also requires it, so the constraints survive a later session.

Implement the supplied Warkah redesign in this existing repository, one requested step at a time. Read `docs/redesign-implementation/study.md`, `animation-contract.md`, `board-map.md` and the relevant ZIP boards before editing. The original input is `/Users/hakimchica/Developments/Warkah/warkah-kenang/warkah-redesign-complete.zip`. Keep that archive unchanged. Reuse an existing extraction or extract to an isolated local reference directory; do not execute its absolute-path generators.

The user has explicitly protected these existing animations, even where the redesign omits them:

1. The envelope openings on the marketing landing page and guest landing page, including the no-cover guest variant. Preserve seal/flap/card/photo movement, current character, skip and reduced-motion handling.
2. Every guest submission's postcard flip, DIHANTAR postmark and drop into **Peti kenangan**, plus the photo/strip developing effect. Reuse `postmark-send.js` and run it only after a confirmed receipt; pending/private does not mean published, demo is device-only, and queued/failed work gets no successful-send ceremony.

These requirements outrank new screenshots. Keep their DOM/CSS hooks functional throughout migration. See the animation contract for implementation files and timings.

Keep Vite/vanilla JavaScript, existing DOM helpers, routing and API/Firebase/demo adapters. Use the handoff's Tailwind 3.4-compatible design foundation with a tested ESM/CJS adaptation and scoped/prefixed styles. Do not import `<x-dc>`, `support.js`, prototype state logic, hard-coded sample data, fake OTPs, fake QR, test controls or new framework/runtime dependencies into production. Use later guest handoff boards over obsolete Stage 1/6 guest exclusions, and Stage 4 sign-in over Stage 2 sign-in.

Preserve real package IDs/prices/offers/limits, moderation, privacy, event ownership, selected-event navigation, media/caption support, QR/exports, billing, WhatsApp and local demo isolation. Current canonical approval values remain `off` review, `text` public written wishes automatic, `all` public submissions automatic; the guest prototype reverses two of them. Keep current backend rules as authority. Native content is not translated when the interface language changes.

Retain cream-white presentation, all actual palette/frame IDs, Royal Gold, custom colours last and dynamic event accents. Keep BM/EN, A+, keyboard focus, phone/desktop layouts, long text and reduced motion. Preserve every existing control unless this step explicitly replaces its interaction with the documented equivalent. Ordinary redesign work must not silently migrate stored user settings or edit/delete memories.

Complete only the step requested in the current prompt. Keep everything local. Do not commit, push, merge, deploy, publish the review archives, or mutate live/customer data. Add a backward-compatible migration only where that step explicitly requires a data-contract change. Proposed general-event schemas, programme moments, durable cross-device drafts, legacy privacy extensions and framed-clip exporting are separate scope unless explicitly requested.

Use existing services for real actions. Add meaningful regression tests for changed logic and run relevant existing tests plus the appropriate build/typecheck. Browser checks should compare the designated boards and retained animations, using isolated fixtures where needed. Distinguish fixture checks, local-backend integration and physical-device testing. Report unsupported or unverified behaviour honestly.

Finish with what changed, why, exact validation results, remaining limitations and working local preview links. Update a small implementation progress log with completed scope and dependencies for the next step. Do not mark incomplete scope complete or automatically start the next step.


# Step 01 — Foundation, shared components and animation baselines

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S1 foundations, components and navigation; S11 handoff tokens.

Add the scoped Tailwind foundation without replacing all screens. Adapt the supplied preset for this ESM repository and compile the guest component layer. Start with its explicit Tailwind 3.4 target; keep dependencies minimal. Limit content scanning to production source. Prevent Preflight/global rules and unprefixed utility collisions from changing existing envelope/postmark geometry. Preserve Jost while existing canvas/export consumers still require it; introduce Plus Jakarta/Cormorant and reviewed native-script fallbacks through shared tokens.

Build reusable vanilla-JS buttons, fields, status messages, dialogs/menus and save indicators with meaningful focus, labels and disabled/busy semantics. Reuse the current language/A+/motion preferences rather than creating competing storage keys or a second `.rm` state. Preserve event palette variables and all current theme IDs.

Before broad styling changes, capture normal/reduced-motion references for current marketing, covered/uncovered guest landing and receipt-driven postcard submission. Keep the existing animation implementations active. Validate component CSS and representative current pages, especially those animations, after the build pipeline changes.

Primary code to inspect: src/main.js; src/style.css; index.html; vite.config.js; src/lib/dom.js; i18n.js; motion.js; sound.js; home-v2.js; hero-open.js; envelope.js; postmark-send.js.

Validation: Production build; meaningful component focus/interaction checks; browser comparison of both protected animation families and reduced motion.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 02 — Owner shell, sign-in, creation and event editing

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S1 owner shells; S2 account/editor boards; S4-D4/P4 final sign-in.

Introduce the persistent owner event shell using the existing selected-event and navigation helpers. Keep My events, editor, dashboard and tools connected; Edit details stays prominent and guest/live previews open a new tab. Retain the six canonical dashboard paths rather than adopting the prototype `/app?event={id}` route table.

Apply the final Stage 4 sign-in design to real OTP send/verify/resend/error flows, including safe return to the requested authorized screen. Use real sessions; no prototype six-digit bypass. Present creation as four concise steps while retaining validators, optional fields, capacity, custom stable slug and recovery when the wedding saves but its first event fails. After a successful event creation, route to its dashboard with useful setup guidance.

Redesign Details/Appearance/Events using existing APIs, cover crop/remove, all palettes/Royal Gold/custom-last ordering and the same upload switch. Keep guest previews functional with the original envelope opening. Optional ceremony suggestions may fill an editable event name only; do not add programme moments or a generic host schema. Keep current event links/codes immutable and preserve persisted settings and validation.

Primary code to inspect: src/screens/account.js; edit.js; cover-crop.js; src/lib/create-wizard.js; account-form.js; edit-form.js; dashboard-navigation.js; management-trail.js; themes.js; api-store.js.

Validation: Relevant auth, account-form, edit, dashboard-navigation, couple-i18n tests; actual create/edit and partial-failure navigation; phone/desktop, large text and preserved guest-preview animation.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 03 — Dashboard settings, review and readiness

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S3 complete dashboard, S3 settings/state boards.

Implement the six dashboard sections with Settings first. Preserve all approval, uploads, frames/order, 11 strip papers, PNG upload/replace/remove/guide, thank-you, all venue controls/music, couple-photo, review, quiz and download actions. The demo must show the complete frame and venue settings while remaining device-local.

Restore the design's intended autosave for frame/screen/thank-you controls using an event-scoped serialized controller. Keep saved versus attempted values explicit, prevent stale acknowledgements/overlapping patches, avoid writes on mount and offer retry without losing another successful field. Keep Quiz's existing explicit Save and editor workflows unless intentionally changed. Canonical approval values are off/text/all; new settings never approve an existing queue or make private media public.

Wire real counts, individual/bulk approval/rejection/hiding, private states, detail comments/reactions, shortcuts/stack mode and permanent memory deletion confirmation. Preserve supported undo semantics without claiming delete undo.

Readiness must continue using real fingerprints, confirmed test receipt/caption, explicit QR saved/scanned acknowledgements and optional TV started/reviewed checks. Never let prototype ticks or seeded demo content complete the checklist. Retain every setting and explain its audience and save behaviour.

Primary code to inspect: src/screens/admin.js; src/lib/approval-setting.js; settings-editor.js; setup-checklist.js; setup-progress.js; review.js; events.js; events/demo.json; API settings/moderation adapters.

Validation: Approval and save race/failure tests, pending counts, existing settings, free cap and demo isolation; setup-progress/review tests; browser all expanded settings, phone/desktop and protected guest/submission previews.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 04 — Media presentation contract and shared memory card

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S9 card specimens/flows; S11 components and history rules.

Define and implement one shared MemoryCard for photo, strip, boomerang, video, wishes and voice, reused by later stages. Map prototype labels/mode names to canonical IDs: boom→boomerang, botanical→botani, maroon→marun and actual frame/strip IDs. Honor the event's enabled list/order and preserve guest choices; do not turn a sample event-default selector into a one-frame-only product rule.

Support selected Polaroid/other framing around playable clips, captions with full wrapping, sender/event details, real posters, playback/audio/pause controls, separate approximate subtitles/transcript and reduced-motion behaviour. Existing composited stills must not receive a second frame. New clips must retain their chosen frame through save/read/retry.

Use the existing frame field where sufficient. For immutable style/render-version/composited metadata, design the smallest backward-compatible schema/serialization extension actually needed. Update API validation/views/store/outbox and applicable demo paths, with explicit legacy defaults. Historical custom PNG requires retained immutable asset/version handling: the current replacement flow deletes the old overlay, so a stored URL alone is insufficient. Do not mass-rewrite existing memories or weaken access rules.

Keep original files and Story/reel behaviour. Framed clip export is not implemented merely by displaying a CSS frame. Retain both protected animation helpers; make the card consumable by their existing integrations rather than replacing them.

Primary code to inspect: src/lib/frames.js; frame-list.js; captions.js; memory-viewer.js; api-store.js; store.js; router-store.js; API memory schemas/views/media/overlay routes; shared/frames.ts; shared/limits.ts.

Validation: New/legacy frame history and custom-overlay replacement, round-trip metadata, privacy, event ownership, unchanged duplicate identity, caption/subtitle rendering, real clip playback and no double frames; build/typecheck plus affected API/store tests.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 05 — Persistent four-mode guest capture workspace

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S7 capture desktop/phone/large text; S11 cancellation rules.

Replace the split photo/strip and clip camera layouts with a single persistent four-mode workspace using real getUserMedia/MediaRecorder and the existing media helpers. Keep Photo, Strip, Boomerang and Video controls visible with predictable preview/shutter/flip/gallery placement. Use the shared card/frame contract from Step 4.

Introduce session-scoped per-event/per-mode drafts with stable source-shot IDs, caption/subtitle/name state, independent frame choices and one cancellable operation. Reuse streams where constraints allow, request microphone only when needed, and release tracks/listeners when leaving. Guard countdown/record/encode/permission callbacks with cancellation/generation tokens so late work cannot replace a later screen. Preserve drafts through ordinary mode/language/back changes; explicitly handle stopping, keeping, discarding or continuing active recording.

Keep real timer options (photo Off/3/5/10, clips Off/3/5), Group, facing/mirroring, recording duration limits, filters/name-on-photo, supported gallery entry and secondary wish/voice actions. Provide useful denied/absent/unsupported/preparing/error states. A video-without-audio fallback is proposed; implement only with explicit real capability/validation coverage, never a simulated success.

Keep prototype images/test tone out of the real camera. Do not change sending, package rules, envelope or postcard animations during this step. Compose cleanup callbacks rather than overwriting the screen's existing disposer.

Primary code to inspect: src/screens/create.js; src/lib/media.js; countdown.js; handoff.js; frame-list.js; frames.js; i18n.js; current route cleanup.

Validation: Stable per-mode/event draft tests, cancellation/late callbacks, recording/permission failures and real media helper tests; fixture browser switching plus explicitly reported real-device limitations; normal/reduced-motion animation regression.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 06 — Non-destructive strip editor and rendering

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S8 strip editor and S11 refinements.

Implement independent Number of photos, Layout and Frame/paper controls on the Step 5 draft model. Keep all source shots, order, caption and frame choice when changing paper or layout. Increase adds empty cells; decrease explicitly selects retained photos and sets others aside with reversible removal/put-back. Add per-cell retake/replace and accessible earlier/later reorder; support undo without recreating unaffected shots.

Use the exact current STRIP_LAYOUTS and stripGeometry, including 5a/5b; do not implement the prototype's placeholder five-photo vertical layout as existing behaviour. Support one-photo strips without silently converting them to ordinary photo mode. Keep all 11 owner-enabled papers and selected-option discoverability; preserve filters and name-on-photo.

Use decoded source caches and lightweight live composition while editing. Coalesce superseded renders and commit only the latest final result, with truthful preparing/failure states. Preview crop/layout must match the exported strip. Keep a stable viewport on phones and side-by-side tools on desktop, including large text.

Keep the existing postcard/Peti kenangan and developing sequence ready to consume the final strip; do not modify its identity/timing. Preserve one strip = one submitted memory, package capacity, consent and stable submission identity.

Primary code to inspect: src/screens/create.js; src/lib/strip-layouts.js; strip-styles.js; frames.js; capture draft/controller from Step 5.

Validation: Counts 1–6, every real layout/paper, partial-capture changes, per-cell replacement/reorder/undo/set-aside, latest-render correctness and failures, single-cell strip preservation; strip-layouts/frames tests and browser phone/desktop/large text.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 07 — Real submission, recovery and protected postcard ceremony

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S9 review/results; S10 results/device; S11 state handoff.

Apply the new review/result/recovery layouts to real submission and outbox logic. Keep caption message (400) distinct from subtitle text (600), retain all typed fields during preview/back/retake, and show the shared card for every visual type. Wishes/voice retain their own appropriate previews and existing limits.

Preserve the user's original postcard flip → DIHANTAR stamp → Peti kenangan drop from postmark-send.js and the photo/strip developing effect, even though the result boards omit them. Trigger once on a confirmed receipt; keep pending/private/published/rejected/closed/local-demo descriptions exact. Queued, failed or unpersisted content must not show successful-send motion or claim publication.

Drive all states from actual receipts and persisted outcomes, not the handoff's optimistic strings. A lost response can mean accepted already. Keep immutable snapshots, stable retry IDs, overlap protection, permanent-failure handling and 24-hour retry-stop semantics. Claim device saving only after persistence succeeds. Editing queued/received content into an intentional new memory requires a new draft/ID.

Use capability-aware privacy. The API supports private voice/video; Firebase's current adapter/rules do not. Do not expose a private control that silently publishes or drops its flag. Keep demo messaging device-only. Use canonical approval values off/text/all, including public written-wish-only automatic approval.

Keep setup-test identity through recovery and record completion only after confirmed receipt. Do not create/delete test memories automatically.

Primary code to inspect: src/screens/create.js; src/lib/postmark-send.js; outbox.js; upload-recovery.js; guest-errors.js; consent.js; mine.js; setup-progress.js; store adapters; API memory/idempotency routes.

Validation: Outbox storage failures/expiry/permanent errors/manual-auto overlap/lost response, caption/metadata/ID persistence, approval/private/demo isolation, setup tests; all memory types show the protected receipt ceremony correctly, plus skip/reduced-motion/queued failure cases.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 08 — Guest landing, gallery, manual viewer and connected tools

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S10 guest journey; S11 corrections; S9 shared viewer.

Apply the new guest layout to arrival, event-code entry, event selection, home/create entry, gallery/viewer, comments/reactions, wish/voice and quiz. Preserve the original guest envelope opening for both covered and no-cover events, including its photo handoff, skip and visit behaviour. Reuse current go/store/navigation rather than canvas deep links.

Open the exact recent memory tapped on the home page. Retain gallery filter/scroll/opened item through viewer, comments, explicit slideshow and quiz. Keep manual browsing default with visible arrows/count, swipe, keyboard, Escape and focus return. Reuse shared card/subtitles/transcript and keep comments in context. Public lists exclude private/hidden/pending; device-local own receipts have honest status/retention and no unverified full-media fetch.

Keep challenges, couple memories, hashtag copy, sound control, notices, empty/closed/expired states and recovery entry. Respect real code lookup differences: API-generated code is not universal hashtag search. Do not bypass sealed guest access because the prototype shows an ended-access gallery. Retain local recovery without reopening server access.

Language/A+ changes must retain drafts and reading position. Keep all existing reactions/comments/quiz behaviour and separate autoplay. New navigation may not mix events or retries. Leave package/general-host schema unchanged. Check that arrival and successful submission animations from the shared contract remain intact after layout changes.

Primary code to inspect: src/screens/landing.js; hub.js; join.js; wall.js; quiz.js; status.js; src/lib/memory-viewer.js; wall-player.js; mine.js; challenges.js; demo-samples.js; hero-open.js; envelope.js.

Validation: Landing with/without cover, code lookup, event isolation, own pending/private receipts, selected-memory open/return, reactions/comments/keyboard/focus/long captions/subtitles, explicit autoplay, sealed states and local recovery; browser BM/EN phone/desktop/large text/reduced motion.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 09 — Venue presentation, QR, keepsakes and downloads

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S6 tools; S10-V1/V2 venue; S11 caption rules.

Adapt all three venue layouts to the shared card where practical, preserving live approved-public filtering, polling/arrivals, QR, ticker, YouTube, start/fullscreen and current muted clip behaviour. Add readable full-caption paging if needed without silently rewriting the saved 5/7/10/15-second setting. Test long-caption dwell and clip timing separately from the prototype formula.

Restyle Link & QR, QR designer, keepsake/report and Downloads in the persistent owner shell. Use real route helpers, generated QR, six existing templates, A6–A3 dimensions, frameGuide(), print enquiry and setup-progress acknowledgements. Preserve that PNG currently downloads the QR only; full designed PDF uses printing. Do not ship a decorative sample QR or relabel QR-only PNG as a designed-sheet export.

Keep existing ZIP, original media, voice downloads/merge, Story and highlight reel. Add tested full-caption still-card export where supported, distinguishing it from original. A matching framed MP4/WebM export is separate work; do not claim it exists or remove existing clip Story/reel functions. Preserve surface-specific ownership/privacy rules and export limits.

Keep both protected animation families: existing venue arrivals may remain, and guest/marketing envelope and postcard sequences must still work after shared card/print CSS changes.

Primary code to inspect: src/screens/slideshow.js; standee.js; keepsake.js; report.js; admin.js downloads; src/lib/tv-table.js; tv-arrival.js; qr.js; standee.js; export.js; zip.js; voice-merge.js; story-video.js; reel.js.

Validation: QR/scannable URL/print sizing/draft and setup tests; venue layout/timing/private filtering; caption exports, original versus generated labels, download empty/failure cases; appropriate existing standee/site-photos/frames/wall tests and browser preview.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 10 — Marketing, pricing and real buying flows

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S4 homepage/pricing/upgrade/sign-in/results/legal; S4-Verify motion spec.

Implement the Stage 4 visual composition around the user's existing marketing envelope animation. Preserve the actual seal split, flap, rising card and expanding photo from home-v2.js, adapting layout geometry rather than replacing it with the prototype's shorter envelope. Keep interactive how-it-works, manual captioned sample, gallery versus venue demonstration, truthful sample labels, FAQ/filtering, pause/reduced-motion and readable CTAs.

Reuse the final real sign-in component from Step 2. Keep current return destinations and manual WhatsApp/bank-transfer activation, exact upgrade-message helper, API offers/amounts and real payment result status/polling. Public prices/features come from shared packages/pricing, including free three total memories/three days and paid one/two events/14 days per event. No fake checkout, hard-coded OTPs, automatic activation or sample customer IDs.

Preserve full legal content, actual support contact and correct reject/hide/delete meaning. Use broader wedding examples as optional cultural wording; do not advertise an unbuilt general-host product. Review any provided synthetic demo clip/test-tone asset before publishing it as clearly labelled sample media; keep unavailable media honest and retain device-only demo messaging.

Keep established Tailwind components, responsive layouts, BM/EN/A+, dynamic event preview behaviour and all protected guest/postcard animations. Do not globally simplify motion merely to match the new boards.

Primary code to inspect: src/screens/home-v2.js; marketing.js; billing.js; legal.js; account.js final sign-in; src/lib/pricing.js; billing-view.js; site.js; legal-content.js; memory-viewer.js; shared/packages.ts.

Validation: Pricing/navigation/upgrade calculations, exact WhatsApp href/message, real OTP/error/return states, payment status authority, legal-copy tests; responsive interaction checks plus normal-motion marketing envelope and guest/postcard regression.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 11 — Staff activation and legacy Studio

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S5 repository-confirmed activation/Studio/edit boards.

Restyle staff activation and legacy Firebase Studio with their distinct data/auth paths. Upgrade availability derives from offers; it is not wall-open/payment-confirmed status. Keep actual staff amount/note confirmation, higher-package-only grant, actor/payment audit and authoritative response. Any richer search or per-event status/count fields must come from authorized real data and have focused API tests; use Unknown where cleanup state is not recorded.

Preserve Studio More actions (Standee QR, Copy link, Delete), plus Buka, Dashboard and Edit. Use a named deletion dialog and explicit Use package default without silently resetting custom Hari akses. Keep existing Studio slug non-editability and legacy full-name requirements. Do not add the prototype's free package as a Firebase product unless its capacity rules are actually enforced there.

Retain existing event/code rules and identifiers. If adopting collision checks, alias cleanup or expanded reserved names, treat them as explicit tested backend changes with backward-compatible existing records; no live data migration or role escalation. Do not claim every Studio action is audited with actor email when only activation currently records it.

Keep the API and Firebase auth/permission boundaries, actual offer prices, event-date-based expiry and the rule that upgrading does not restore purged files, deleted events or manually closed uploads. All owner/guest features and protected envelope/postcard animations remain unchanged by this stage.

Primary code to inspect: src/screens/staff.js; studio.js; src/lib/firebase-store.js; router-store.js; api/src/routes/admin.ts; api/src/lib/manual.ts; billing.ts; access.ts; shared/slugs.ts.

Validation: Staff authorization/search/offer/grant/error/concurrency tests; Studio field/menu/default/delete confirmation and unchanged-link behaviour; inspect actual versus fixture data, phone/desktop BM/EN and all animation regression links.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.


# Step 12 — Complete integration, regression and handoff

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S6 and S11 checklists plus all accepted boards.

Audit every redesigned route/control against board-map.md, the existing feature inventory, study.md and the protected animation contract. Resolve missing settings, stale prototype content/links, mixed route/state IDs, unsupported privacy, lost drafts and incomplete result branches before calling the migration complete.

Run the full relevant existing API test suite, typecheck and production build; use current project scripts/configuration instead of deploying. Add only meaningful missing regression coverage. Browser-check complete guest/owner/staff journeys, existing and new events, API/Firebase/demo, BM/EN/A+/200% text, phone/desktop, keyboard and reduced motion. Distinguish fixture tests from real local-backend checks; use isolated test data and the configured local API proxy.

Demonstrate normal-motion marketing envelope, covered/uncovered guest envelope and photo/strip/wish/voice/video/boomerang postcard → DIHANTAR → Peti kenangan. Verify receipt-only triggering, photo developing, skip, sound preference, no repeated completion and no success stamp for queued/failed outcomes.

Verify private/pending/approved/hidden, free cap, expiry/activation, QR/print, originals/exports, same-ID recovery and historical frames. Report real-device camera/audio/export checks that remain unavailable; do not label browser fixtures as mobile hardware verification.

Produce a concise acceptance report and a list of deliberately deferred product features. Keep review ZIPs, canvas runtime, generator sources and test fixtures out of shipped assets. Finish with working local links. Do not commit, push, merge or deploy.

Primary code to inspect: All changed app/API/shared files; api/test; project build/typecheck scripts; browser regression cases; docs/redesign-implementation acceptance contract.

Validation: npm --prefix api test; npm --prefix api run typecheck; npm run build:edge; complete local browser integration and protected-animation matrix, with honest hardware/export limitations.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
