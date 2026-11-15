# Step 3 — Dashboard, settings, moderation and readiness

Implemented locally on 10 November 2026, using the S3 boards and the existing services. No commit, push, merge or deployment. The original design ZIP and protected animation implementations are unchanged.

## Implemented scope

All six canonical dashboard sections now use the shared owner design. API-owned events retain the selected-event shell; the demo has the same navigation with explicit demo identity and real local tools, without inventing an owner account or an editor route. The rail receives actual pending counts and device-specific readiness progress. Language changes retain settings and Quiz drafts. Guest and venue previews open new tabs.

Settings leads with an index and six sections: submissions/approval, privacy, frames, thank-you, venue screen and couple photos. Each explains its effect, audience and saving behaviour. Desktop sections start open; phones use accordions. The frame library exposes the in-use order, single-photo choices, all 11 strip papers, and the custom PNG controls. Polaroid and the PNG controls are not hidden behind an add-more panel. All actual IDs, the single-photo minimum, package limits, order arrows, PNG guide/upload/replace/remove, three venue layouts, four timings, wishes/QR/ticker/music, preview and copy-link actions remain.

The demo config now declares full frame capabilities. Frame order and venue settings reload from its existing browser settings. Its custom PNG uses a separate browser IndexedDB asset store; it is not a memory and consumes no memory capacity. No demo setting or PNG goes to the API. Removing the last single-photo custom frame restores the same safe default list used by the API. Existing demo submissions/settings are preserved.

### Trustworthy saving

`createSettingsAutosave` in `settings-editor.js` owns a queue per mounted event. Frames, venue settings and thank-you autosave; text/music use a short debounce. Approval, upload access, PNG operations and explicit Quiz saves share that queue. Opening or expanding a section writes nothing.

Each autosaved field retains its saved value, attempted value, latest draft, revision and status. Controls remain editable during a save. An old receipt can advance the confirmed value but cannot replace newer input. Failed fields remain visible with Retry and the last value still in use; a different successful field cannot erase that failure. Returning to an earlier choice during an in-flight save schedules the necessary compensating write. Invalid music blocks all venue patches until corrected. Thank-you supports the API's existing 400-character limit and confirms its existing whitespace normalization after saving.

Quiz keeps its explicit Save action and native content, with busy protection and retained failure drafts. The editor remains a separate workflow. Dashboard navigation waits for scheduled settings saves and warns if an attempt remains unconfirmed; cancelling keeps the draft. Browser unload also warns. Drafts are mounted-page state, not durable cross-device storage. The existing explicit settings-editor helper remains available for other consumers.

The approval controller and backend values remain `off` / `text` / `all`. A new rule never approves the old queue, and private media stays private. Upload closing still confirms first; expiry cannot be extended by reopening uploads. Legacy Firebase has no upload-switch method, so that control is disabled with guidance rather than claiming a no-op succeeded. No backend schema or entitlement rule was changed.

### Review, overview, setup and downloads

Review has distinct pending, approved-public, hidden and private views. Counts exclude private memories from public/pending totals. Visible checkboxes connect to bulk approval/rejection/hiding and restoration, with individual actions, keyboard shortcuts and stack mode retained. Stack mode retains full available captions and respects reduced motion. Failed moderation cannot roll back a newer optimistic decision; refreshes still reconcile authoritative results. Supported status undo remains, and permanent deletion has a named confirmation and no deletion undo.

The existing detail sheet retains media, captions, reactions, comments, comment deletion and downloads. Moderation adds a Close button, focus trapping and safe nested confirmation handling. Private details do not request public reactions/comments. Voice captions are shown when supplied. Guest sheet behaviour otherwise remains intact.

Overview responds to ended access, a full free event, closed uploads and the real pending queue. It describes venue content without claiming a TV is currently connected. Couple-photo uploads are disabled at the confirmed total free cap or expiry; captions survive an upload failure. Pending, hidden, private and test submissions all count towards capacity.

Setup retains the existing fingerprint and receipt rules, QR saved/scanned acknowledgements and optional TV checks. It gains the shared layout and a clear page heading. No completion rule was replaced with prototype ticks; seeded demo content cannot count as a test photo. Progress remains event-specific and device-only.

Downloads retain ZIP, reel, voice playback/merge/download, photo inclusion and length controls, plus links to album/report. **Existing owner exports include approved private memories.** The copy now says so; pending/hidden items are excluded. This differs from the prototype's proposed ZIP wording, so current implementation semantics take precedence. No export format or guest publication rule changed.

## Validation

- **159 tests passed in 12 relevant suites:** autosave, explicit setting editor, approval, setup progress, review, translations, router store, frames, overlay, free plan, memories and capacity.
- **4 foundation compiler/font/style-isolation tests passed.** API typecheck, normal build and API-enabled build passed. The existing Firebase vendor-chunk size warning remains.
- **144 fixture browser layout states:** 390/1440 px × BM/EN × normal/A+/200% text × six pages and six expanded settings sections. No script errors or material page overflow. Phone review rows also have a readable-width assertion.
- Six fixture interaction journeys: serialized autosave/failure/retry/locale/music validation; private review/counts/undo/delete cancellation; visible bulk rejection; explicit Quiz save failure recovery; free cap; complete browser-local demo frame/PNG persistence and setup-test exclusion.
- Four additional fixture checks: stack keyboard decisions with normal/reduced motion, bulk hiding of approved-public memories, and cancelling navigation after a failed autosave.
- **16 foundation browser states and five mocked/local submission scenarios** passed, including no sent ceremony before receipt or for queued work, and the reduced-motion alternative.
- Protected animation comparison: **four cases, 36 measurement groups matched** for marketing, covered/uncovered guest entry, postcard geometry/state sequences and timing. Only the colour of a non-painted zero-width border is normalized, as in earlier steps.
- Seven journeys against the **running isolated local Worker/D1/R2** passed: text-only approval versus the existing queue; frame/thank-you/venue persistence; transparent PNG upload/removal; reload and free cap; bulk approve/hide/restore with public counts; named permanent deletion and released capacity; explicit Quiz save. This successful run created three new synthetic memories and deleted one of those new records. No customer database or customer memory was touched. Authentication used real server-generated console OTP, not inbox delivery or a frontend bypass.

Evidence and screenshots are under `evidence/step-03/`. Fixture checks intercept HTTP; they are separate from the running-backend integration. Physical iOS/Android, screen readers, live Firebase and actual exported ZIP/reel/MP3 playback were not verified in this step. Export actions and existing implementations remain; layout/build checks do not prove physical-device media compatibility. Legacy external font requests were blocked in isolated animation comparisons and use matching fallbacks.

## Local review and reproduction

- Settings, no registration: http://127.0.0.1:5186/demo/admin?tab=tetapan
- Overview: http://127.0.0.1:5186/demo/admin?tab=ringkasan
- Account: http://127.0.0.1:5186/app
- Screenshot gallery: http://127.0.0.1:5185/evidence/step-03/

The existing preview's proxy pointed at unused port 8788. The preview process was restarted with `VITE_API_PROXY=http://127.0.0.1:8787`; environment files were not edited. The main API now responds normally with 401 when signed out. The separate integration preview remains on port 5187, backed by temporary local storage under `/private/tmp/warkah-step02-backend`.

```sh
VITE_API=1 VITE_API_PROXY=http://127.0.0.1:8787 npm run dev -- --host 127.0.0.1 --port 5186 --strictPort
npm --prefix api test -- test/settings-autosave.test.ts test/settings-editor.test.ts test/approval-setting.test.ts test/setup-progress.test.ts test/review.test.ts test/couple-i18n.test.ts test/router-store.test.ts test/frames.test.ts test/overlay.test.ts test/free-plan.test.ts test/memories.test.ts test/capacity.test.ts
npm --prefix api run typecheck
npm run test:foundation
npm run build
npm run build:edge
```

With the Playwright/Chromium environment variables described in `foundation.md`:

```sh
node scripts/check-dashboard.mjs
node scripts/check-dashboard-extra.mjs
npm run check:foundation
# Requires the separately configured isolated Worker, never a customer backend:
node scripts/check-dashboard-backend.mjs
```

Next is **Step 4: media presentation/metadata and shared MemoryCard**. It has not started. Preserve the existing animation contract, stored frame IDs, historical composed photos, private-media access and backend-specific capabilities when implementing it. Framed-clip exporting remains outside this step.
