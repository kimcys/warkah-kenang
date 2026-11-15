# Step 5 — Persistent four-mode capture workspace

Implemented locally on 10 November 2026, using the S7 desktop, phone and large-text capture boards and S11 cancellation rules. This completes capture only. The strip editor, submission/result redesign, guest arrival, venue and marketing steps have not started. No commit, push, merge, deployment or customer-data mutation.

## Workspace and existing features

`src/lib/capture-workspace.js` replaces the split photo/strip camera and clip camera in `create.js`. One preview element stays mounted through Photo, Strip, Boomerang and Video switches. The shutter, gallery, flip and four-mode bar remain available in predictable positions. The stage has a dark surround; the surrounding UI and Polaroid paper keep cream-white presentation and dynamic event accents. Desktop uses a stage and tools panel; phones use one column, a readable header and a two-by-two mode bar. Long guidance follows the mode bar so larger text can expand without moving those controls.

The frame picker uses the event's enabled canonical IDs/order, with separate choices for each mode. Strip frames cannot silently change Photo into Strip. Custom PNG, no frame, theme frames and all 11 strip papers remain. A captured photo stays when the frame changes. Strip count/layout changes keep source shots; lowering the count below the shots already taken is refused with guidance, rather than truncating them. The later strip-editor step will implement its richer reversible editing workflow.

Photo timers retain Off/3/5/10 seconds; clips retain Off/3/5. Group uses the real countdown/beep/spoken count, with 10 seconds for photos and 5 for clips when a longer timer is needed. Front/rear selection and mirrored photo/boomerang capture remain. Video retains its existing mirrored preview/original-stream recording semantics. Filters and name-on-photo stay in the existing photo editor, and their draft values survive camera return.

Supported photo gallery import remains. Replacing a captured draft asks first; cancelling keeps it. Workspace Photo imports one photo; Strip supports its allowed count, including a one-photo strip. The chooser/landing handoff still supports multiple photos becoming a strip. Invalid reads preserve the old draft and offer another file. Gallery import stays disabled, visibly explained, in clip modes; no unimplemented video import is implied. Wish and voice actions remain secondary routes through the existing flows.

Clip previews and review reuse Step 4's MemoryCard, original Blob, chosen frame and immutable presentation contract. Captions, sender names and separate approximate subtitles survive ordinary review/back/language changes. The capture workspace does not add a new encoder for framed exports or change sending, consent, privacy, moderation, billing, package limits or outbox transport.

## Session drafts and identity

`capture-session.js` keeps an in-memory session per immutable event slug. Each of the four modes has its own raw source photos/IDs or clip Blob, frame, name, caption, subtitles and camera/editor options. Identical-looking source photos receive distinct IDs, and those IDs remain stable when revisiting the draft. Mode switching, interface-language rerenders and ordinary in-app back/event navigation retain these drafts without adopting another event's content.

This is **page-session memory**, not IndexedDB drafts or a server schema. Reloading/closing the page clears unsent capture drafts. Browser-tab/process eviction can also lose them. Already queued submissions retain their existing independent durable outbox payload/identity; the capture draft is not that queue and never completes setup readiness.

New captures/imports get a new submission identity when entering review. Retries retain the existing stable ID and snapshot. Only a confirmed matching receipt retires its capture draft. A late receipt for an older send cannot clear a newer draft or change its active view. “Send another” cannot revive the successfully submitted clip. No guest memory is created or deleted merely by opening, switching or discarding a draft.

## Media ownership and cancellation

`camera-source.js` owns camera, optional microphone and unresolved permission requests for one mounted workspace. A ready video stream is reused when facing/constraints allow. Microphone permission is requested only in Video, using a separate audio request; leaving Video stops its microphone tracks. Switching facing replaces and stops the old camera. Leaving capture stops camera/microphone tracks and listeners. Late permission results after disposal are stopped without attaching to the new screen.

`captureOperations()` allows one countdown/recording/encoding operation. Abort signals and generation checks guard timer, recorder, permission, photo import and asynchronous compositor results. Cancelled work cannot overwrite another mode or reopen a departed screen. Route cleanup composes with the existing outbox, online listener, timer and preview disposal; it does not replace the router's disposer.

- Countdown: continue or stop and switch; the shutter can cancel it directly.
- Recording: continue, stop and keep, or discard and switch. Video stops its real MediaRecorder; a shortened boomerang keeps at least two captured frames before forward/back encoding.
- Encoding: wait or discard and switch. The helper releases its owned canvas stream on cancellation/error.
- Completed draft: explicit Discard asks first. Ordinary navigation retains its page-session draft and releases hardware.

Native dialogs keep safe initial focus, cancellation and focus return. Mode tabs support arrows/Home/End. Frame changes restore focus to the replacement selector; controls expose busy/disabled states. Camera/microphone denial, absent hardware, unsupported recording, preparation, disconnected tracks, empty recordings and encoder failures have actual error paths, not simulated media. Interrupted hardware cancels the active operation. No zero-size/error result is presented as a clip.

**Silent-video fallback was not added.** Video still requires a real microphone. If microphone access fails, the guest can allow it or return to Photo. Boomerang is explicitly silent and does not request a microphone. Production capture never imports the handoff's sample image, test tone, fake camera, prototype permission controls or recorder simulation.

## Preservation and validation

The marketing/covered guest/uncovered guest envelope implementations, `postmark-send.js`, its timings, and legacy animation stylesheet remain unchanged. The existing receipt-driven postcard → DIHANTAR → Peti kenangan ceremony and photo/strip developing effect still run through the original integrations. Queued/failed work gets no successful-send ceremony. Pending/private/demo receipts retain their existing truthful messaging.

- **223 tests passed in 14 relevant suites**, including 14 capture draft/cancellation/permission/recorder tests and the translation scan. Coverage includes identical source identities, independent drafts, late receipts, camera reuse, microphone denial, late permission release, maximum duration, empty/error/cancelled recordings and countdown cancellation. Existing metadata, outbox, frame, consent, setup, duplicate/capacity and API suites passed.
- **4 foundation compilation/isolation/font tests**, API typecheck, normal production build and API-enabled build passed. The existing Firebase vendor-chunk warning remains.
- **64 capture layout states**: four modes × 390/1440 px × BM/EN × normal/200% with A+ × normal/reduced motion. No material horizontal overflow or script errors; shutter and mode-bar movement stayed within 1.5 CSS px across modes after fonts loaded. Keyboard focus after a frame change was checked.
- Browser interaction checks used actual Chromium MediaRecorder/getUserMedia with Chromium's explicitly synthetic camera/microphone. They recorded nonempty video and forward/back boomerang files, kept source IDs/frame choices, retained native names/captions/subtitles through review/back/language changes, cancelled countdown/encoding and stopped tracks on departure.
- Six browser error/navigation journeys exercised denied microphone, absent camera, unsupported recorder, late camera grants, a deliberately injected encoder failure, retry, discard and the actual route guard's continue/discard paths, including discard after the recorder reaches its limit while the interruption dialog is open.
- Three additional feature/navigation journeys checked the existing filter/name-on-photo editor, all photo timers, Group, real facing change, gallery replacement/cancellation, real local photo files, a one-photo strip and event isolation.
- The updated Step 4 clip submission regression passed against an **intercepted HTTP receipt**, checking the actual recording UI, nonempty media file, frame, caption, separate subtitles, stable client ID and outbox reload. It also verified matching draft retirement and “Send another”, plus unchanged device-local demo PNG history and receipt-only private media protection.
- **16 foundation browser states and five mocked/local receipt scenarios** passed. All **36 protected-animation measurement groups** matched the recorded baseline across four viewport/motion cases. As before, only non-painted zero-width border colour is normalized; isolated comparisons block external legacy fonts consistently.

The final actual device-local demo check also passed: four modes, arrow-key navigation with retained focus, eight gallery figures and the offline planning reader, without script errors. Screenshots/results are in `evidence/step-05/`. HTTP fixtures intercept event/settings/receipt responses. Permission and recorder failure cases use explicit browser-test overrides. Generated camera patterns/audio stay in those test scripts, not the application.

**Verification limits:** this step did not upload to a running local backend or a live service. The API regression suites use isolated test workers; the previous Step 4 local-backend integration is documented separately. Physical iOS Safari/Android Chrome, real permission dialogs/hardware, device rotation, hardware interruption, speech recognition accuracy and screen readers were not tested. Chromium test devices do not prove physical-device recording/playback or microphone-stream composition compatibility. The app does not claim otherwise. Firebase rules were not deployed or emulator-verified. No backend schema change was added in Step 5; Step 4's migration 0014 remains applied only to its temporary test database.

## Preview and reproduction

- Guest demo chooser → four-mode workspace: http://127.0.0.1:5186/demo/create (choose “Ambil swafoto” / “Take a selfie”).
- Screenshot/results gallery: http://127.0.0.1:5185/evidence/step-05/
- Existing shared cards: http://127.0.0.1:5186/papan?memory-cards

The preview is local, registration-free for `/demo`, and uses the device-local demo adapter. Camera access is requested only when entering capture. Refreshing the demo does not create capture memories. Testing new submissions against the ordinary API database still requires the deliberately selected local application of Step 4 migration 0014; no normal/customer database was changed here.

```sh
npm --prefix api test -- test/capture.test.ts test/couple-i18n.test.ts test/memory-presentation.test.ts test/outbox.test.ts test/frames.test.ts test/consent.test.ts test/setup-progress.test.ts test/router-store.test.ts test/memories.test.ts test/duplicates.test.ts test/api-store.test.ts test/free-plan.test.ts test/schema.test.ts test/overlay.test.ts
npm --prefix api run typecheck
npm run test:foundation
npm run build
npm run build:edge
```

With the Playwright/Chromium environment variables in `foundation.md`:

```sh
node scripts/check-capture.mjs
node scripts/check-capture-errors.mjs
node scripts/check-capture-gallery.mjs
node scripts/check-memory-card-flows.mjs
npm run check:foundation
```

Next: **Step 6 — non-destructive strip editor**, using `prompts/06-strip-editor.md`. It has not started. Reuse the raw `draft.shots` identities and shared card/presentation contract; do not replace them with composited outputs. Preserve the capture cancellation, independent frame choices and original receipt-driven ceremony.
