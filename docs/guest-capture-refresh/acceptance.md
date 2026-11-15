# Guest capture refresh acceptance — 15 November 2026

Step 4 audit and scoped repairs are complete locally. **Repository acceptance is partial: 869 tests pass, seven previously baseline-confirmed tests still fail, and physical-device/Firebase-emulator checks remain unverified.** No commit, push, merge, deployment, production-role change or customer-data write was performed.

## Result and repairs

The eight versioned designs run through the existing camera/session, editor, shared review, receipt/outbox, gallery and supported still-download paths. Counts 1–6 and all twelve actual layouts remain available. Shared Canvas drawing preserves output crops, Polaroid transforms and baked still identity; captions remain outside decorative template notes. Legacy choices and immutable queued/composited files are retained. No camera, submission engine or framework was replaced.

This audit fixed:

- Published gallery/viewer and comment sheets now render the shared MemoryCard, preserving full captions, sender, chosen framing and clip controls. Own waiting receipts retain their thumbnail/status path without an unverified full-media fetch. Sheets contain keyboard focus, close on Escape, return focus, dispose playback and close during route teardown.
- Explicit historical demo pack IDs remain attached to retries even when absent from the current selector. This does not re-enable retired selector choices or migrate unassigned legacy data.
- A synchronous IndexedDB add failure now aborts/rejects the demo transaction. Failed local persistence cannot return a false successful local receipt or ceremony.
- Returning from review no longer treats a PointerEvent as a requested strip count. The count argument must be an integer in range. Narrow/200% editor headings and retain-photo dialogs wrap without squeezing their close controls into vertical letters.
- Existing browser scripts use the current controls and configurable local URLs, retaining behavioral assertions. Rendering checks resolve the same Vite module instance as the actual renderer, including its prepared seal asset. Added four focused API-runner regression cases and real-demo/gallery/local-backend browser checks.

## Exact validation

No skipped tests were reported by the following completed runs. Browser rows describe scenario counts, not API test counts; overlapping suites are not added into a misleading grand total.

| Check | Result | Evidence |
| --- | --- | --- |
| `npm --prefix api test` | **869 passed, 7 failed, 876 total; 58 files passed, 4 failed, 62 total** | [Full log](evidence/step-04/api-tests-final.log) |
| `npm --prefix api run typecheck` | Passed | [Log](evidence/step-04/typecheck-final.log) |
| `npm run test:foundation` | **4 passed, 0 failed, 0 skipped** | [Log](evidence/step-04/foundation-final.log) |
| `npm run build` | Passed; existing large-chunk advisory | [Log](evidence/step-04/build-final.log) |
| `npm run build:edge` | Passed; same advisory | [Log](evidence/step-04/build-edge-final.log) |
| New acceptance boundary tests | **4 passed**; included in full suite | [Log](evidence/step-04/acceptance-tests.log) |
| Designed-strip matrix | **96/96** design/layout encode/decode; **352** cell samples; **24** long/native text cases; **96** real-photo exports, maximum **405,231 bytes**; empty/oversize failures handled | [Results and contact sheet](evidence/step-04/designed/results.json), [eight designs](evidence/step-04/designed/eight-designs.png) |
| Combined old/new matrix | **228/228**, **836** cell samples, no failures | [Results](evidence/step-04/rendering/results.json) |
| Capture | **16** responsive states plus draft, real synthetic recording/boomerang and cancellation journeys | [Results](evidence/step-04/capture/results.json) |
| Capture errors | **6/6** denial/absence/unsupported/encoding/interruption/late-track cases | [Results](evidence/step-04/errors/results.json) |
| Gallery input | **3** filter/name/timer/Group/gallery/event-isolation journeys | [Results](evidence/step-04/gallery/results.json) |
| Strip editor | **16** states plus **2** compound edit/render-failure journeys, including legacy papers and one-photo strips | [Results](evidence/step-04/editor/results.json) |
| Phone/desktop | **8** grouped checks: 320/390/1440 × BM/EN; all four modes; sheet/Escape/focus; partial strip, retake/undo, review/back; A+/200% | [Results](evidence/step-04/phone/results.json) |
| Shared viewer/comments | Exact card/caption, Tab containment, Escape/focus return and route cleanup passed | [Results](evidence/step-04/gallery-card/results.json) |
| A/B/B | **4** grouped normal/OS-reduced/stored-reduced/audio-failure cases; **12** sought real-WAAPI frames | [Results/film references](evidence/step-04/feedback/results.json) |
| Protected current envelopes | **6/6** marketing, covered and uncovered guest × normal/reduced; **12** live phase screenshots | [Results](evidence/step-04/envelopes/results.json) |
| Protected receipts/results | **12/12** (six types × normal/reduced), **8** recovery/status journeys, **16** review layouts; live receipt phase filmstrips | [Results](evidence/step-04/submission/results.json) |
| Real local demo adapter | **2/2** successful local persistence vs injected add failure; zero server writes; no false success on failure | [Results](evidence/step-04/demo/results.json) |
| Actual isolated local API | **8/8** designed strips: capture/gallery → editor → composed upload → pending receipt → owner approval → shared viewer → exact stored-byte download; real free-cap rejection | [Results and exported JPEGs](evidence/step-04/local-backend/results.json) |
| Both built outputs | Each **277 files**; **4** unique MP3s, **8** artwork SVGs (including Vite-inline assets), **8** strip WOFF2 faces and **94** website/demo images decoded; exclusion scan passed | [Results](evidence/step-04/built-assets-final.json) |
| `git diff --check` | Passed | Local check |

Seven full-suite failures were reproduced on original HEAD during Step 1; this audit does not hide them or weaken their assertions:

1. `couple-i18n.test.ts`: report's “Mengikut jenis” lacks EN translation.
2. Same suite: standee's introductory print sentence lacks EN translation.
3. `demo-readiness.test.ts`: old Indian-selector navigation expectation conflicts with the current Suit-only selector.
4. Same suite: legacy receipt separation expects a distinct default pack, while the current default is Suit.
5. Same suite: analogous unassigned outbox/default identity expectation.
6. `owner-flow.test.ts`: address-taken English wording does not contain expected “link”.
7. `site-photos.test.ts`: the 1280 px letter derivative is 196,686 bytes, exceeding the older 153,600-byte budget after the requested quality increase.

See [Step 1 baseline comparison](step-01-results.md). These remain acceptance blockers/maintenance work outside this capture audit, not newly passing functionality.

## Visual acceptance and evidence

Compared the actual eight-design contact sheet with [strip specimens](reference/strips.png), and camera/editor/review with [phone boards](reference/phones.png) and supplied Story-camera screenshots. Actual output retains airmail edge/seal, newspaper masthead, pass barcode, ticket border, film perforations, premiere slate, music-card decoration and Polaroid rotations. The wax seal is present in actual backend JPEG output and the corrected renderer contact sheet. No screenshot crop was substituted for composed output.

The fixed 400×1200 specimens necessarily adapt to the real twelve geometries; some headers/footer spacing and overall aspect differ. This preserves source crop semantics, complete shots and readable dynamic text instead of stretching photographs. Native-script content uses fallback faces rather than imitating the Latin artwork font. Barcode/music symbols are decoration. Surrounding rope/peg/florals are editor scenery, not falsely promised baked export content.

- Before: [audit screenshot exposing accidental count dialog and squeezed heading](evidence/step-04/before/editor-320-200.png).
- After: [320 px/200% editor](evidence/step-04/phone/editor-320-200.png), [390 px camera](evidence/step-04/phone/camera-strip-390-ms.png), [desktop camera](evidence/step-04/phone/camera-strip-1440-en.png), [review](evidence/step-04/phone/review.png).
- Earlier baseline and implementation comparisons: [Step 2](step-02-results.md), [Step 3 motion timings, gains and evidence](step-03-results.md).
- Full task working evidence, isolated backend configuration/state and exact build copies: `/private/tmp/warkah-capture-step04`. Durable selected evidence is retained under `evidence/step-04/`; JSON film paths retain their original temporary capture locations.

## State, safety and verification boundaries

**Actual local backend:** a separate Worker/D1/R2 instance on 8795, reached through a dedicated Vite proxy on 5196. Fake-mail OTPs were read from its local worker log for synthetic accounts. After asserting the real three-memory free cap, a fixture entitlement was assigned only to the newly created synthetic wedding in that isolated D1, allowing remaining designs. No activation/payment/role success was fabricated. Interrupted initial test attempts also left isolated synthetic records; no customer records were accessed or cleaned up. The eight successful final outputs are 1000 px wide, 112,552–422,775 bytes. Native sharing was disabled in that browser context to exercise the supported file-download fallback; every downloaded JPEG matches stored bytes.

**Synthetic camera/mocked transport:** responsive capture, camera-error, owner adoption, private states, receipt/result and protected-motion matrices use isolated browser contexts and controlled transport/device fixtures. Real Chromium encoders/decoders and actual app components run. They are not physical iPhone/Android validation or actual remote API/Firebase integration. The standalone all-layout matrix and local-backend eight-design journey complement each other; the backend did not receive all 96 combinations.

**Defaults/history/adoption:** unit tests and owner browser fixtures cover creation-only defaults versus old missing-setting fallback, no write on mount/cancel, saved/attempted values after failure, retry, non-strip/custom choices and enabled order. Actual local API new-event creation was exercised. Firebase new-event branch and strict presentation/ownership rules were inspected; no rule relaxation/schema migration was made. No connected Firebase emulator/isolated Firebase project was available, so Firebase transactions/rules are **not runtime-verified here**. Current demo selector remains Suit-only; retired assigned retry identities are preserved, while the three pre-existing demo-readiness mismatches remain explicit above.

**Receipts/recovery:** confirmed pending/private/published/hidden/closed and device-only descriptions remain distinct. Queue/storage/permanent/lost-response overlap and stable retry identity are tested. Confirmed backend receipt followed by failed device receipt-record persistence remains received, retains its one ceremony and shows a storage warning. Failed demo persistence has no successful ceremony. Setup-test completion remains confirmed-receipt driven; this audit does not automatically create/delete setup memories. Unsubmitted drafts survive ordinary navigation/language changes within the page session; reload-safe unsubmitted drafts are not promised. Persisted outbox recovery is separate.

**Motion/audio:** A Halus, B hanging and B readiness retain Step 3 timings and milestones; caption/style/layout/readiness redraws do not replay success. Readiness is not DIHANTAR. Audio decode/scheduling, cancellation, mute, Group and recording suppression are verified; no human listening/phone-speaker balance/acoustic microphone-contamination claim is made. Receipts use actual helper timing, skip and reduced states. The current uncovered landing uses its existing gradient/photo hero; the older classic no-cover route remains unreachable. Its isolated helper checks from Step 3 are retained, not relabeled as a newly reachable route.

**Production contents:** inspected both actual fresh builds via temporary HTTP servers with real MIME, font signature/load, image/SVG decode and AudioContext decode checks. Exactly one four-MP3 set ships; required local font license files remain. No attached HTML, ZIP, WAV, review screenshot, generator, canvas runtime, preview-photo crop or test fixture is shipped. Existing approved site/demo derivatives remain; no new raw source-photo archive was copied into public output. Existing chunk-size warnings remain performance follow-up.

## Deferred/unverified work

- Real iOS/Safari and Android camera/microphone permissions, autofocus/exposure, audio recording/playback, native sharing, speaker tuning, memory/thermal performance and interrupted mobile capture.
- Native virtual keyboard and physical safe-area behavior. CSS/dvh/insets and resized/large-text browser layouts are checked; desktop emulation cannot establish native keyboard behavior.
- Firebase emulator/rule runtime integration, and the existing classic no-cover route limitation.
- Seven baseline test failures above. Full repository green status is not claimed.
- Baked matching framed video/WebM/MP4 export, durable/cross-device unsubmitted drafts, torch/AR and a new general-event schema remain outside scope. Existing supported original/Story/reel actions were retained; CSS clip framing is not encoded video framing.

## Local previews

- [Demo capture/editor](http://127.0.0.1:5190/demo/create?event=suit-dress): choose Strip, capture or use gallery, then edit/review.
- [Device-local owner frame settings](http://127.0.0.1:5190/demo/admin?tab=tetapan#settings-frames).
- [Marketing envelope](http://127.0.0.1:5190/), [guest welcome](http://127.0.0.1:5190/demo?event=suit-dress&welcome).

No next redesign/stage is started. Remaining work is explicitly the baseline fixes and unavailable runtime/hardware acceptance above.
