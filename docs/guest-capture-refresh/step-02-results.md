# Step 2 — phone capture, strip editor and review

Implemented locally on 15 November 2026. Step 3 is not started.

## Changes

- Applied the four supplied phone boards and Instagram layout references to the existing `captureWorkspace`, camera source, operation controller and page-session drafts. The portrait stage now contains close/event/options, a labelled right rail, gallery/shutter/flip, completed-shot thumbnails and the active strip cell. Four canonical modes stay reachable. No second camera, fake flash/torch, AR control or media-support expansion was added.
- Native modal sheets expose enabled frames, actual count/layout choices, real timers and Group, supported still-photo filters/name opt-in, sound, BM/EN/A+, existing reduced-motion preference, wish/voice, draft management and recovery. Escape closes the sheet and returns focus; it does not exit capture. Filters are not offered as recorded-clip effects because the existing recorder does not bake them into clips.
- `capture-grid.js` derives capture-cell aspect ratios, positions and rotations from the shared strip export geometry. Targeted retake shows its own active cell. Existing shots remain stable through frame/layout/count/mode/language changes. A targeted strip callback cannot accidentally intercept an ordinary photo captured after changing mode.
- The cream rope/peg editor uses Step 1's actual rendered designs. All owner-enabled designs are available in a phone carousel, with labels and a selected design kept visible. Count/layout/design remain independent. Per-cell retake/replace/reorder, set-aside/put-back and Undo remain available. Current editor tab and selected cell survive page-session remounts; no new durable-draft promise or storage key was introduced.
- The review uses the existing MemoryCard and chosen composited design, with paper spacing, readiness seal and the real missing-requirement pill. Name, caption 400, separate subtitle/transcript 600, privacy capabilities, consent and receipt handling are unchanged. A complete strip may continue to review before entering a name; Send still requires the name and consent. Reserved/clipped seal space fixes the previously recorded horizontal overflow without changing its animation timing or receipt logic.
- Layout styles are scoped in `guest-capture-layout.css`, loaded after the compiled foundation. This is necessary because Tailwind 3 flattens component layers after imported CSS. Camera header/tool height accommodates enlarged text without overlapping controls; tools can scroll and the camera page can grow vertically. Countdown/resize observers, fallback resize listeners, dialogs and consent listeners are cleaned up through existing disposers.

No backend schema, customer setting, package, submitted memory, original image, queued identity, receipt trigger or protected animation implementation was changed by Step 2.

## Validation

| Check | Result |
| --- | --- |
| API/Vitest: capture-grid, capture, strip-editor, strip-layouts, outbox, memory-presentation, frames, consent, consent-record, strip-catalog | **191 passed / 10 files** |
| New geometry cases | **96 design/layout cases**, plus active/empty/targeted cell identity tests |
| `npm run test:foundation` | **4 passed** |
| `npm --prefix api run typecheck` | Passed |
| `npm run build` | Passed; existing large-chunk advisory remains |
| `npm run build:edge` | Passed; existing large-chunk advisory remains |
| `git diff --check` | Passed |
| Updated `check-capture.mjs` | **16 states**, BM/EN, phone/desktop, A+/200%, normal/reduced motion; stable resting shutter/mode positions; real Chromium synthetic video and boomerang recording, camera reuse, continue/keep/discard, countdown and late-encoding cancellation |
| `check-capture-errors.mjs` | **6 failure/recovery journeys**: denied microphone, absent camera, unsupported recorder, encoder failure, pending permission departure and auto-stop/interruption race |
| New `check-guest-phone-flow.mjs` | **320/390/1440 × BM/EN**, four modes, exact timers, modal Escape/focus return, partial/targeted strip capture, frame/layout/language source retention, reorder/undo/set-aside/put-back, review/back caption retention; representative 320/A+/200% checks |
| `check-designed-strips.mjs` | **96 real-photo exports**, 352 crop samples, 24 long/native-text cases; owner adoption/error/retry, missing-font recovery, selected design/caption/source retention, demo isolation |
| `check-submission.mjs` | **12 normal/reduced ceremony cases**, **7 recovery/receipt journeys**, 16 responsive states; six types, once-only receipt ceremony, skip, developing, private/pending/queued/failed/lost-response behavior |
| `check-foundation.mjs` | **16 states / 5 receipt scenarios**, zero script errors or page overflow |
| Protected-envelope check | **6 cases**: marketing plus covered/uncovered guest × normal/reduced; complete live UI openings, no script errors |
| Actual local `/demo/create?event=suit-dress` | Fresh browser storage, real local demo adapter and assets, six count options and synthetic camera capture; **zero API/Firebase writes**, zero script errors |

Browser evidence uses the actual local application/assets on port 5190. Owner/event/receipt transport is isolated HTTP fixtures except the explicit real local demo check. Chromium uses synthetic camera/microphone devices, actual getUserMedia/MediaRecorder and canvas encoding. These checks are not physical phone or deployed-backend verification.

The old marketing-refresh Step 1 baseline script reached its four successful envelope/layout captures, then failed its historical whole-file hash comparison against the pre-refresh marketing/pricing snapshot. That snapshot intentionally predates completed marketing stages and is not an applicable Step 2 acceptance baseline. Its assertions were not weakened; the current six-case envelope check and unchanged protected-source diff were used instead.

## Evidence and boundaries

- [Before phone camera](evidence/step-02/before/camera-390.png) and [desktop](evidence/step-02/before/camera-1440.png).
- [After phone](evidence/step-02/phone/camera-strip-390-en.png), [desktop](evidence/step-02/phone/camera-strip-1440-en.png), [layout sheet](evidence/step-02/phone/layout-390-ms.png), [editor](evidence/step-02/phone/strip-editor.png), [review](evidence/step-02/phone/review.png), [320/A+/200% sheet](evidence/step-02/phone/camera-more-320-large-200.png).
- Machine-readable results and exact build/test logs: [evidence/step-02](evidence/step-02/). Full temporary captures: `/private/tmp/warkah-capture-step02/`.
- Physical iPhone/Safari/Android permission behavior, real camera quality, microphone fidelity and hardware performance remain unverified. No Firebase emulator or real customer backend was used. The full API suite was not rerun for this UI step; Step 1's seven baseline-confirmed unrelated failures remain recorded in its report.
- The current no-cover route uses its existing gradient/photo-style opening. The older classic no-cover branch remains unreachable in the current routing, as already documented in Step 1; this task does not rewrite it.
- Exact unseen A/B motion timings, new sound/illustration integration and motion tuning belong to Step 3. Protected envelope/postcard/developing sources and `guest-flow-motion.css` are unchanged.

Local preview: <http://127.0.0.1:5190/demo/create?event=suit-dress>. Homepage: <http://127.0.0.1:5190/>. Existing saved demo frame choices remain preserved; explicit owner adoption is still required to replace legacy settings.

Next dependency: the user's Step 3 request, using the completed eight-design rendering and this capture/review composition. No commit, push, merge or deployment performed.
