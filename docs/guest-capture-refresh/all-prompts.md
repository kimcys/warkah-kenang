# Guest capture refresh — copyable execution prompts

Study/planning only has been completed. Paste the shared contract once, then execute one numbered step per turn. Each numbered step requires the contract again by reference. Do not paste all four numbered steps as one execution request. See [plan.md](plan.md) for findings, rationale and acceptance criteria.

---

# Shared contract: guest capture refresh

Implement only the numbered step requested in the current message. Read `docs/guest-capture-refresh/plan.md`, this contract, `docs/redesign-implementation/prompts/00-shared-contract.md` and `docs/redesign-implementation/animation-contract.md` before editing. Inspect current implementation and applicable AGENTS.md first. This task's explicit eight-design direction supersedes keeping the eleven flat papers as the new catalogue; their stored IDs/history remain backward-compatible.

Inputs, kept unchanged:
- `/Users/hakimchica/Downloads/Warkah Kenang Photo Strips.html`.
- `/Users/hakimchica/Downloads/files (2).zip`, including its nested sound/illustration archives.
- `/Users/hakimchica/Downloads/IMG_2983.PNG` through `IMG_2987.PNG`.

Extract/reference outside public/build output, reusing `/private/tmp/warkah-guest-reference-study` if present. Inspect bundled content safely; never execute generators or import `<x-dc>`, DCLogic, React/prototype runtimes, sample defaults, placeholder photos or review controls into production.

The eight approved designs are Pos Udara, Warta Pengantin, Pas Pelepasan, Tiket Wayang, Filem Negatif, Tayangan Perdana, Lagu Kita and Polaroid. Use actual artwork/composition, real event/couple details and shared preview/export drawing. The static 400×1200 boards do not remove current counts 1–6 or twelve real layouts. Lagu Kita's transport symbols and the pass barcode are decoration, not working media/access.

The user already selected **A Halus capture; B hanging strip; B pre-send seal**. Do not ask for another motion-taste test. Exact unseen A/B source timing is not supplied; tune and document local targets honestly.

Preserve Vite/vanilla JS, current DOM helpers, scoped Tailwind/CSS, routes/adapters, session-per-event/mode drafts, stable source/retry IDs, cancellation, privacy, approval, consent, captions400 versus subtitle/transcript600, package/file limits, owner-enabled frame order, filters/name opt-in, source images, exports and local demo isolation. Use the existing `frame`/presentation snapshot when sufficient; any necessary schema extension must be explicit and tested across API/Firebase/demo/outbox. No silent migrations, settings writes on mount, memory deletion or recapture.

Preserve cream-white/maroon/gold, current typography and dynamic themes. Follow the supplied dark camera and paper editor composition locally. Keep BM/EN, A+, keyboard focus, phone/desktop, native-script names, long text, sound and reduced-motion preferences. No second preference keys/framework/animation runtime. No copied OS chrome, AR filters, fake flash or unsupported capability promises.

Protected unchanged: marketing envelope; covered/no-cover guest envelopes; skip/sound/reduced motion; actual receipt-only postcard flip → DIHANTAR → Peti kenangan and subsequent photo/strip developing. Reuse existing helpers and once-only receipt guard. Pre-send seal means ready; work without a confirmed receipt receives no successful-send ceremony. A confirmed backend receipt remains received if device receipt-record storage then fails; retain its ceremony and honest storage warning. Demo requires successful local persistence and remains device-only. New artwork never generates a receipt. Unsubmitted drafts remain page-session state; persisted outbox recovery is separate. Do not promise reload-safe unsubmitted drafts.

Keep everything local. Do not commit, push, merge, deploy, change roles or touch live/customer data. Use isolated test records/storage. Complete the requested step with meaningful tests, appropriate builds and browser visual checks where available; distinguish fixtures, actual isolated backend and physical devices. Do not mark unverified work complete or start the next step.

Update `docs/guest-capture-refresh/progress.md`. Finish with what changed/why, exact validation, limitations, screenshot locations, working local preview links and next-step dependencies.

---

# Step 1 — eight real strip designs and backward-compatible catalogue

Read and follow `docs/guest-capture-refresh/00-contract.md` and the full `plan.md` first. Inspect actual attachments/current code before editing. Implement this step fully; do not proceed to Step 2.

Implement all eight supplied designs as shared drawing definitions with versioned IDs from the plan. Faithfully reproduce their airmail/newspaper/pass/ticket/film/premiere/music-card/Polaroid artwork. Extract only reviewed assets/fonts/licenses. UnifrakturCook is referenced remotely but absent from the bundle: obtain a verified licensed local face or report the fallback explicitly. Do not screenshot placeholder HTML or ship prototype runtimes. Keep interface typography unchanged; await strip fonts, correct mislabeled WOFF2 resources and provide native-script fallbacks.

Use `frames.js:drawStrip()` and the latest-only `strip-renderer.js` path for actual editor preview and final composited output. Preserve source decode caching and all twelve `STRIP_LAYOUTS`/`stripGeometry()` layouts across counts1–6, including5a/5b and one-photo strips. Adapt header/footer/decoration to geometry without stretching photos or losing shots. Define any Polaroid transform/crop once for both preview and output. Keep full-size quality at least at the current1000logical-pixel width, bounded memory and actual encode/decode/file-limit checks. Document unavoidable specimen-aspect adaptations; do not silently change capture crop semantics. Handle font/asset/preparation failures without stale final blobs.

Bind actual couple names, event title/date and optional hashtag. Sender name stays distinct/opt-in on-photo. Remove sample names, dates, venue/ceremony assumptions and fabricated news/travel data. Handle long/missing/native-script details and neutral wording. Keep actual optional caption400/subtitle600 outside decorative template notes. Lagu Kita's symbols and the barcode remain non-interactive decoration; do not add fake audio or QR.

Add IDs to shared/app catalogues and actual adapter/rule validation where needed. Retain eleven old IDs for settings/history/drafts/retries, without reinterpreting their artwork or recompositing queued blobs. Use existing frame/presentation metadata where sufficient; do not introduce unknown strict-schema keys.

Keep legacy `DEFAULT_FRAMES` and merged read defaults unchanged. Add creation-only `NEW_EVENT_FRAMES` at API `createEvent()` and Firebase's confirmed new-event branch. Update new demo defaults while preserving saved device settings. Offer all eight in the new owner catalogue; guests see only enabled IDs in saved order. For existing events, provide explicit event-scoped adoption with a proposed full list/selection/order and Apply through the existing save controller. Preserve non-strip choices/custom overlays/order, at least one single-photo choice, saved/attempted values and failure retry. No adoption on mount/cancel/unrelated save. Legacy enabled choices remain usable until deliberate replacement, visibly identified in management outside the new-design catalogue.

Update real owner thumbnails and current guest/editor pickers only as needed to select the new designs. Preserve shot count/order, retake/replace/reorder/set-aside/put-back/undo, filters and name opt-in. Do not redesign the camera layout or submission flow in this step.

Inspect: `strip-styles.js`, `strip-layouts.js`, `strip-renderer.js`, `strip-editor.js`, `frames.js`, `frame-list.js`, `shared/frames.ts`, `shared/presentation.ts`, owner frame settings, `api/src/lib/events.ts`, settings validation, Firebase rules/store and demo paths.

Validation: render/encode/decode all96design/layout combinations; compare eight specimen views with actual sources; crop/transform preview-output agreement; long/native-script names/missing fields; legacy/new read-write and immutable outbox identity; new defaults versus old missing-setting fallback; explicit adoption no-write/cancel/failure/order; validation/ownership/demo isolation. Extend relevant frame/strip/presentation/settings tests, run API typecheck, foundation tests and both builds. Browser inspect actual generated strips and captions. Report fixture/hardware boundaries and update progress. Keep local; no commit/push/deploy.

---

# Step 2 — Story-inspired camera, strip editor and review

Read and follow `docs/guest-capture-refresh/00-contract.md`, `plan.md` and completed Step1 evidence. Inspect the four phone boards and supplied Instagram screenshots alongside the running app before editing. Complete only this step.

Apply the phone compositions to existing `capture-workspace.js`/session/media controllers. Preserve real getUserMedia/MediaRecorder and cancellation tokens; do not build a second camera. Large portrait stage, top close/event/options, stable central shutter, bottom-left gallery, bottom-right flip and four reachable Photo/Strip/Boomerang/Video modes. Use canonical IDs. Reuse streams where supported, request microphone only when required, retain existing video constraints and silent boomerang. Keep every denial/unsupported/error and recording-interruption choice functional.

Use a compact labelled right rail with accessible sheets/popovers for current timer, layout, filters/frame and More. Keep real photo timerOff/3/5/10, clip timerOff/3/5, Group, mirroring/facing, duration limits, supported gallery entry, wish/voice, sound, language/A+/motion and recovery access. Do not copy OS chrome/Instagram brands/AR effects or a fake flash button. Omit torch unless genuinely detected and tested; do not expand media support through a decorative control.

Strip capture uses the real active cell and completed shots with `stripGeometry()`/Step1 crop transforms. Keep independent count1–6, layout and design; expose all twelve layouts as appropriate. The board's six grid icons/five designs/count1–4 do not reduce product functionality. Preserve each event/mode draft through ordinary mode/language/back changes, including typed captions/name/subtitles and stable shots, targeted retake, set-aside/reorder/undo. Protect active recording from accidental mode/route changes using existing explicit choices.

Restyle strip editing with the cream rope/peg preview and Step1's actual rendered thumbnail catalogue, selected-state/name visibility and stable viewport. Keep per-cell retake/replace/earlier/later/remove/put-back/undo discoverable. Phone panels may scroll/reflow; desktop keeps side-by-side tools. Paper/layout changes never recapture or discard unaffected shots.

Restyle review to the supplied paper/card/seal composition using the shared MemoryCard with the actual chosen rendered design, not the board's plain placeholder strip. Keep sender, optional400-character caption, separate600-character subtitle/transcript, full wrapping, live counters, capability-aware private controls, consent and real missing-requirement pill. Never inherit sample names/typed content/checked consent. Preserve all type-specific previews and existing submission/outbox/result actions. The pre-send seal remains readiness; do not change receipt/postmark triggers.

Use safe-area insets,100dvh and responsive text; avoid fixed390×844 clipping. At320px/A+/200%, keep shutter/modes/actions reachable without tiny text or accidental horizontal page overflow. Sheets need Escape/focus containment/return; closing a sheet must not exit capture. Retain keyboard labels, state/error announcements and readable contrast. Disconnect the untracked countdown MutationObserver and compose all cleanup with current operation/disposer logic.

Inspect: `capture-workspace.js`, `camera-source.js`, `capture-session.js`, `create.js`, `strip-editor.js`, `strip-draft.js`, `memory-review.js`, shared card, relevant i18n and capture/strip/review CSS. Scope styles so envelope/postmark geometry is untouched.

Validation: meaningful capture/session/cancellation/strip/review tests; update existing browser selectors while retaining behavioural assertions. Browser320/390/1440,BM/EN,A+/200%, all four modes, active/partial strips, frame/layout/count changes, caption retention, permission/recording failures, sheets/keyboard/focus, rapid navigation and cleanup. Check actual preview/export agreement and unchanged receipt/recovery. Run appropriate API tests/typecheck, foundation and both builds. Report synthetic-camera versus real-device limits. Update progress; stop before Step3.

---

# Step 3 — approved A/B/B motion, supplied sound and illustrations

Read and follow `docs/guest-capture-refresh/00-contract.md`, `plan.md` and Steps1–2 evidence. Inspect current `guest-flow-motion.css`, actual capture/editor/review triggers, `sound.js`, countdown and receipt code before editing. Complete only this step.

Implement the user's settled choices: **A Halus for an actual photo capture; B for a completed strip hanging onto the line; B for the wax seal before sending**. Local boards are static and the external motion reference was unavailable in the study. Tune/document timings from current app behaviour without claiming unseen source fidelity or asking for motion-taste reselection.

A Halus: soft brief exposure/develop/settle after a successful new capture, minimal travel/no strong flip or bounce. Keep shutter responsive. Failed/denied/cancelled capture gets no captured-photo feedback. Preserve the separate protected post-receipt developing sequence.

B line: use supplied `tali.svg` and `penyepit.svg` with the actual composed strip lowering/settling once at a deliberate editor entry/new completed source set. Make phase identity stable across language remounts. Paper/layout/caption changes update preview without replaying print/hang. Track animation lifetimes/generation so late render completion cannot animate an obsolete strip.

B seal: press the existing wax seal, use a restrained gold ring and straighten the card once on the logical draft's first user-caused readiness transition. Readiness is based on actual valid fields/consent/render completion, not prototype state. Busy/regeneration cycles, later renders, language changes and retries must not repeatedly thump/seal. Use “Sedia untuk dihantar / Ready to send”; no DIHANTAR or Peti kenangan before a confirmed receipt. Keep existing send validation and once-only actual receipt ceremony intact for all types.

Integrate the four unique supplied MP3s through `sound.js`: develop, print, peg, seal. Preserve `kenang-sound` and actual current default; lazy load/decode with gesture unlock and reusable handles. Choose clear milestones, gain/trim/cancel as necessary after listening; do not force visual delays to match file duration. No duplicated nested/outer files, WAV masters or review-only `preview()` in production. Avoid old/new cue layering, stop optional voices on mute/exit/recording start, bound rapid triggers and handle load failure as silence/safe fallback. Inspect Group countdown's independent beep/speech path so sound controls remain trustworthy. Preserve protected receipt stamp/drop sounds and avoid app playback during real audio/video recording.

Use the supplied florals/divider/songket/pucuk/texture sparingly on relevant paper surfaces; retain Step1's matching export decoration. Never cover photos/text/actions or add an unrelated cultural background system. Scope SVG IDs/filter names; keep plain-paper fallback and no unsupported motion preventing reading.

OS and stored reducedMotion/data-reduce-motion show final states immediately and disable new travel/scale/rotation/pulsing and affected transitions. Reuse existing preference keys. Remove competing perpetual CTA shine and repeated strip-sway effects within this flow while preserving essential recording status and all protected animations. Track/cancel timers/RAF/WAAPI/audio/listeners/observers; hidden/abandoned surfaces settle safely and do not replay on return. Sound remains governed by its own existing preference.

Validation: milestone once-only guards across remount/regenerate/retry/rapid changes, no cue after failure/teardown, audio loading failure/mute/recording suppression, OS/app reduced motion. Browser filmstrips for A/B/B plus protected marketing and both guest envelopes, all six receipt-driven submission types, skip, post-receipt developing and queued/failed/no-persistence negative cases. Clearly distinguish audio scheduling assertions from actual listening/phone recording checks. Run relevant tests/foundation/typecheck if affected and both builds. Update progress with evidence/timings/limitations; stop before Step4.

---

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
