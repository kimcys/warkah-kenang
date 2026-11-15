# Step 4 — complete integration and acceptance

Read and follow `docs/guest-capture-refresh/00-contract.md`, full `plan.md` and all completed progress entries. Audit the resulting app against the actual eight strip specimens, four phone boards and A/B/B motion contract. Fix integration defects within this scope; do not begin another redesign.

Verify all eight designs through capture/gallery input → editor → review → actual composed submission → gallery/viewer → supported still download. Match preview/export photo crops, decorations, Polaroid transforms, typography and dynamic event details. Retain full captions/sender, native-script names, filters/name opt-in and no double frame. Inspect96template/layout combinations and real output encoding/decoding/file sizes, including partial capture and one-photo strips.

Audit new-event defaults versus old fallback, explicit owner adoption/cancel/failure, enabled/order restrictions, mixed old/new lists, custom overlays, immutable legacy stills/queued blobs, stable submission IDs and retries. Verify API/Firebase/demo supported paths without live/customer writes. No silent adoption on unrelated saves or page mount. Old event settings retain their choices until deliberate replacement; new catalogue has the eight designed choices.

Exercise page-session per-event/mode drafts, camera/microphone denial/absence/unsupported formats, timer/Group, retake/replace/reorder/set-aside/undo, language/A+/back changes, active-recording decisions, late callbacks and route cleanup. Distinguish lost unsubmitted drafts after reload from persisted outbox reload recovery. Use actual local backend where available and isolated browser storage/records. Retain precise pending/private/published/local-demo results, outbox storage failures/expiry/permanent failures/manual-auto overlap/lost response and setup-test confirmed-receipt semantics.

Demonstrate A Halus, B line, B pre-send seal and sound preference. Verify no replay from caption/style/layout redraws or readiness regeneration, no audio overlap/recording playback, reduced-motion final states and teardown. Separately demonstrate unchanged normal/reduced marketing envelope, covered/no-cover guest envelopes and photo/strip/wish/voice/video/boomerang receipt-driven postcard → DIHANTAR → Peti kenangan. Include skip, developing and no repeated receipt completion; queued/failed work without a confirmed receipt gets no success ceremony. Confirmed backend receipt plus failed device receipt-record storage retains the received outcome/ceremony with a storage warning; demo needs successful local persistence.

Browser-check320/390/1440px,BM/EN,A+/200%, safe-area/virtual-keyboard layouts where available, long fields, native-script names, modal/sheet keyboard/Escape/focus return, real asset responses and playback controls. Compare actual screenshots/filmstrips with references; absence of console errors alone is not visual acceptance. Update existing scripts for new controls without weakening behavioural guarantees.

Run:
- `npm --prefix api test`
- `npm --prefix api run typecheck`
- `npm run test:foundation`
- `npm run build`
- `npm run build:edge`

Also run relevant existing/new browser regressions, including capture/errors/gallery, strip-editor/rendering and protected animations using current local proxy/configuration rather than stale hard-coded ports. Add meaningful missing coverage only. Record exact passed/failed/skipped counts and failures; do not hide unsupported backend or hardware checks.

Inspect both actual build outputs: required art/licensed fonts/one MP3 set only. Exclude attached HTML, ZIPs, prototype runtime, review screenshots, fixtures, generators, WAV masters and placeholder photos. Validate SVG/font/audio/image MIME/signatures and decoding; status200SPA HTML is failure. Do not claim exported video has a baked matching frame merely because the web viewer has CSS framing; framed-clip export remains separate scope.

Write `docs/guest-capture-refresh/acceptance.md` and update `progress.md` with before/after evidence, exact tests/builds/browser results and limitations. Distinguish static reference review, synthetic camera/mocked transport, isolated local backend, Firebase rule/emulator checks and physical phones. Do not label phone emulation as real iOS/Android camera/audio validation. Note remaining listening, Safari, microphone/speaker and hardware/performance checks honestly. Finish with concise scope/results and working local links for demo capture/editor/owner settings. Keep local; no commit/push/merge/deploy or automatic next stage.
