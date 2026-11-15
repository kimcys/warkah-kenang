# Guest camera, designed strips, motion and sound: implementation plan

Study date: 15 November 2026. **Planning only. No application changes are part of this study.**

## Intended result

Use the supplied eight strip designs in place of the eleven flat-colour choices for the new catalogue. Give guests an Instagram Story-inspired camera using Warkah's existing capture engine. Carry the actual chosen design into editing, review, the submitted image, gallery and downloads. Use **A Halus for capture, B for the strip hanging on a line, and B for the seal before sending**. These choices are settled; no new motion-selection exercise is needed.

Camera surfaces can be dark warm brown for camera contrast, following the supplied phone boards. Editing/review retain cream-white, maroon and restrained gold. Preserve the established fonts and dynamic event themes outside the supplied strip artwork.

## Inputs and inspection evidence

- `/Users/hakimchica/Downloads/Warkah Kenang Photo Strips.html` — 3,897,807 bytes, SHA-256 `7c0c9da3c88461439a1c8f27c0a2ab5164b4737348c63d735e36d7ce13c776bd`.
- `/Users/hakimchica/Downloads/files (2).zip` — 618,634 bytes, SHA-256 `b34ca96e9581fe56baf3c82f5f23e5c8c77a9b56162e029e09b6162e1fba39d9`.
- `/Users/hakimchica/Downloads/IMG_2983.PNG` through `IMG_2987.PNG` — camera placement, expanded tool rail and layout-popover references.
- [Supplied motion reference](https://claude.ai/artifact/B2rVmWLeUZ6DBGmHvCPyJS) could not be retrieved during this study. No A/B motion source exists in the local attachments. The user's explicit A/B/B selection remains authoritative; exact unseen timing is not claimed.

The HTML contains thirteen boards: eight strips, four phone screens and one illustration board. The nested ZIPs contain four unique sounds and eight standalone SVGs. Read-only extraction is at `/private/tmp/warkah-guest-reference-study`; future sessions must re-extract from the original inputs if that temporary directory is absent.

Script-free local browser renders were visually inspected. Review contact sheets are [eight strips](reference/strips.png) and [four phone boards](reference/phones.png). They are static reference reconstructions with external requests blocked, not evidence of working camera, audio, animation or submission integration. Original references were not changed or executed.

## What the references actually provide

### Eight designed strips

Proposed production IDs are immutable, versioned and below the existing forty-character frame limit. They are distinct from the current single-photo `polaroid` frame and old `strip-film` paper.

| Name | Proposed frame ID | Specimen | Essential artwork |
|---|---|---|---|
| Pos Udara | `strip-pos-udara-v1` | 3 photos | Airmail border, dotted stamp edges, handwritten address area, seal |
| Warta Pengantin | `strip-warta-pengantin-v1` | 3 photos | Newspaper masthead, issue/date band, couple headline, editorial rules/columns |
| Pas Pelepasan | `strip-pas-pelepasan-v1` | 3 photos | Boarding-pass header, DUA → SATU, tear line, travel-label typography, decorative barcode |
| Tiket Wayang | `strip-tiket-wayang-v1` | 4 photos | Perforated ticket edge, admission/date block, maroon lettering |
| Filem Negatif | `strip-filem-negatif-v1` | 3 photos | Dark stock, sprocket holes, per-photo numbering, gold technical accents |
| Tayangan Perdana | `strip-tayangan-perdana-v1` | 3 photos | Premiere header, film edges, clapperboard with real event details |
| Lagu Kita | `strip-lagu-kita-v1` | 3 photos | Cream sheet, maroon player-shaped card and decorative transport symbols |
| Polaroid | `strip-polaroid-v1` | 3 photos | White print borders, gentle rotations/shadows, handwritten details, keepsake ticket |

Each specimen is **400 × 1200**. This is a design proportion, not an export-resolution ceiling. These are static HTML specimens with placeholder photo blocks, not functioning renderers. The phone picker shows only five designs and counts 1–4; those omissions do not remove the other designs or current capabilities.

`Lagu Kita` does not supply a playable song. Its transport symbols are non-interactive artwork, with a short accessible explanation in the picker. The pass barcode is decorative, not an event QR, access code or valid boarding pass. Do not invent songs, reservations, legal marriage status, attendees or real-world ticket data.

### Audio

| File | WAV duration | Intended local cue |
|---|---:|---|
| `kenang-develop.mp3` | 2.4 s | Gentle feedback after an actual photo capture |
| `kenang-print.mp3` | 1.7 s | A deliberately revealed newly completed strip |
| `kenang-peg.mp3` | 1.3 s | Peg/line settling milestone |
| `kenang-seal.mp3` | 1.5 s | Ready-to-send seal, before submission |

All are mono 44.1 kHz. The outer/nested MP3 audio payloads are duplicates; select one copy of each. WAVs are masters, not additional shipped copies. Files were structurally inspected, not auditioned; loudness, perceived timing and phone-speaker quality require later listening. File duration does not force an equally long visual animation or delay the next action.

### Illustrations

`dahan-bunga.svg` (240²), `sudut-bunga.svg` (200²), `pembahagi.svg` (240×40), `songket-border.svg` (480×60), `pucuk-rebung.svg` (480×80), `tali.svg` (480×16), `penyepit.svg` (40×110), `kertas-tekstur.svg` (400²).

Use the supplied rope/peg in the hanging editor; use florals/dividers sparingly around stationary paper surfaces. Keep ornaments away from live faces, captions and controls. Exported paper decoration must also be painted by the renderer. The texture uses `feTurbulence` and filter ID `g`; namespace inline IDs and provide a plain-paper fallback. No scripts or external image dependencies were found in these SVGs.

### Fonts

Keep current interface fonts. Reuse Jost/Cormorant for existing consumers. Strip artwork additionally references Caveat, DM Mono, UnifrakturCook and Libre Barcode 39. Extract only required, licensed faces/subsets, retain licenses and verify actual file signatures. Three Warta font resources are labelled HTML in the bundle despite WOFF2 signatures. Do not ship them with HTML MIME types or rely on remote font requests.

**Missing face:** UnifrakturCook is referenced remotely but is not bundled. Obtain and verify a licensed local face during implementation, or document a fallback explicitly. The script-free Warta contact-sheet masthead uses fallback serif because external requests were blocked; it is not the final intended blackletter typography.

Wait for the required fonts before measuring/rendering a strip. Decorative Latin faces must fall back to the project's native-script fonts for Chinese/Tamil names. A loaded Latin subset is not proof of native-script coverage.

## Production architecture and compatibility

### Reuse the working controllers

Draft persistence has two distinct boundaries: unsubmitted drafts are page-session state and survive ordinary mode/back/language changes, but not a page reload. Already persisted outbox items support reload recovery. Durable unsubmitted drafts are not added by this plan.

| Concern | Current implementation to build on |
|---|---|
| Four-mode camera, permissions, cancellation | `capture-workspace.js`, `camera-source.js`, `capture-session.js`, `media.js` |
| Stable source shots, retakes, reorder, set-aside, undo | `strip-draft.js`, `strip-editor.js` |
| Latest-only decoding/composition | `strip-renderer.js` |
| Preview/export drawing | `frames.js:drawStrip()`, `strip-layouts.js`, `strip-styles.js` |
| Owner-enabled frames/order | `frame-list.js`, `shared/frames.ts`, dashboard frame settings, API settings validation |
| Shared card and historical baked stills | `memory-card.js`, `memory-presentation.js`, `shared/presentation.ts` |
| Sender/caption/consent and readiness | `memory-review.js`, `create.js` |
| Sound and motion preferences | `sound.js`, `motion.js`, `guest-flow-motion.css` |
| Confirmed receipt and recovery | `create.js`, `submission-contract.js`, `postmark-send.js`, outbox/recovery adapters |

### One geometry and rendering contract

Create a shared template catalogue/drawing layer rather than eight unrelated CSS screenshots. It defines the header/footer, decoration, photo-cell transforms and text regions. The same definition drives camera crop guides, editor preview, review and final image.

Preserve all twelve current layouts: `1`, `2v`, `2h`, `3v`, `3l`, `3t`, `4g`, `4v`, `5a`, `5b`, `6g`, `6h`. Keep `stripGeometry()` as the photo-layout authority. Adapt template padding and decorative regions around it. For compact/wide grids, reflow header/footer decorations without stretching artwork, hiding photos or cropping text. Match the supplied vertical specimen closely in the corresponding 3/4-photo vertical layout, while preserving current photo aspect/crop semantics. Record unavoidable aspect-ratio deviations instead of silently changing those semantics.

For Polaroid, transforms/shadows apply to defined cell regions and remain part of preview/export geometry. Do not add a second frame around an already composited strip. One-photo strips remain strips. Increasing count adds empty cells; decreasing count retains explicit set-aside/undo. Paper changes never replace source shots or reset captions/order/filters/name choices.

Use current full-resolution composition quality as a floor (1000 logical pixels wide in the strip renderer); do not enlarge the 400-pixel mockup or screenshot it. Preserve original source handling and existing per-file limits. Bound tall-canvas memory, encode/decode the actual output, and report preparation/encoding failures. Coalesce superseded renders; only the latest complete render may enable Continue/Send.

### New catalogue without rewriting saved choices

Add new IDs to the existing app/shared frame enum and adapter validation. Keep all eleven old IDs valid for historical stills, existing settings, in-progress drafts and immutable queued submissions. Do not reinterpret `strip-cream` as Pos Udara or regenerate an old queued blob on retry.

**Default strategy:** keep `DEFAULT_FRAMES` as the legacy read fallback. Introduce `NEW_EVENT_FRAMES` for creation only. Persist new defaults when API `createEvent()` creates a new event, and in Firebase's confirmed new-event branch. Do not change globally merged `DEFAULT_SETTINGS`, which is also used when reading old events. New demo defaults can use the new catalogue, while saved demo frame lists remain authoritative.

The new catalogue offers all eight designed templates as supported choices. Guest availability/order still follows the owner-enabled list. Existing owners receive an explicit, event-scoped **Use new strip designs** action with a proposed full list and selection/order controls. Apply saves one deliberate patch through the existing controller. Preserve non-strip ordering, custom overlays, required single-photo choices and the last saved value on failure. Opening/cancelling the UI and unrelated saves perform no adoption.

Until an owner adopts the new designs, an existing event's selected legacy strips remain usable. Show carry-over choices as legacy in management, outside the new-design catalogue. This intentional compatibility exception avoids silently removing purchased/saved settings. There is no arbitrary eleven-to-eight mapping or automatic enabling of every template.

Use the existing `frame` and strict v1 presentation snapshot where sufficient: new still artwork is baked into the submitted image. No new memory-schema key is justified solely by this redesign. Any genuinely necessary extension must first cover API, Firebase rules/adapters, demo, serialization and legacy defaults; do not sneak unknown keys into `presentation`.

### Actual event details

Bind `event.couple.first/second`, selected event name/date and optional hashtag. Keep sender name separate; name-on-photo stays opt-in. Derive initials/date ornamentation safely from real data, or omit it. Do not invent a time, venue, ceremony, seat, gate or code when the event does not provide it. Use neutral decorative wording instead of an unverified “Sah sudah/Nikah/Sanding” claim.

Fit long names by measured wrapping and sensible minimum sizes; do not merely squeeze with `fillText(maxWidth)`. Handle missing date/hashtag and native-script initials without mojibake. Names and user-written captions are not translated when BM/EN changes. The actual caption remains optional, max 400, fully preserved/displayed; subtitle/transcript text remains separate, max 600. Do not substitute decorative notes for the guest's caption.

## Phone and desktop interaction plan

1. **Capture:** large portrait live view, top Close/event context and existing sound/options, stable central shutter, gallery bottom-left, camera flip bottom-right, four visible modes. Use the existing camera engine, timers, Group, permissions and cancellation decisions. No OS statusbar/Dynamic Island, copied Instagram branding, AR filters, unsupported gallery formats or decorative flash toggle.
2. **Tools:** compact right rail opens labelled accessible popovers/sheets for layout, timer, current filters, frame and More. Expose only supported features. Flash/torch is omitted unless independently capability-tested; the supplied flash icon is not proof of browser support. Wish/voice, language, A+, motion preference and recovery remain reachable.
3. **Strip capture:** retain Number, Layout and Design as independent choices. Layout thumbnails and the active camera cell use actual `stripGeometry()` and matching cover/mirror crop. Completed cells show their real source shots; target retakes visibly identify the cell. Keep the twelve layouts, not only the reference's six icons.
4. **Edit:** cream paper/rope/peg stage and real composed preview. All enabled designs have actual rendered thumbnails and visible names/selected state. Count 1–6, per-cell retake/replace/reorder, set-aside/put-back and undo remain discoverable. Desktop keeps side-by-side tools; phones use labelled panels/sheets with stable preview height.
5. **Review:** show the actual chosen strip with the shared card, not the board's generic three-photo placeholder. Keep sender, optional full caption, privacy capabilities, real consent and precise missing-requirement pill. Consent is never prechecked from the prototype. Seal means **Sedia untuk dihantar / Ready to send**; the final send invokes the current submission path.

Use `100dvh`/safe-area insets and real browser viewport behaviour. At 320 px and A+/200% text, allow controls to reflow/scroll while keeping shutter and active mode reachable. Avoid the reference's tiny fixed-width mode labels. Sheets need keyboard operation, Escape, focus containment/return and labels for icon buttons. Closing a sheet is distinct from leaving capture; closing capture respects active-recording/draft decisions.

## Selected motion and sound contract

The local attachments are static. Use these implementation targets for tuning, not as claims about unseen A/B source timing:

| Milestone | Selected treatment | Trigger and lifecycle |
|---|---|---|
| Successful photo capture | **A Halus**: brief soft exposure/settle, no strong flip/bounce | Only after an actual new shot exists; never on permission failure or remount. Tune within a short, non-blocking envelope; do not replace protected result developing. |
| New completed strip entering editor | **B line**: strip lowers onto supplied rope/peg and settles once | Deliberate entry/new completed source set; skip travel for caption/style/layout redraws and language remounts. Print cue then peg cue at their respective milestones, bounded to avoid a long overlapping wash. |
| Valid review ready for sending | **B seal**: wax-seal press, restrained gold ring, card straightens | Once per logical draft's first user-caused readiness transition; regeneration, re-render, language changes and retry preparation do not replay it. Labels never say DIHANTAR here. |
| Confirmed submission receipt | Existing protected flip → DIHANTAR → Peti kenangan, then still developing | Existing receipt validation and once-only claim remain the sole authority. No new ceremony controller, fake receipt or early publication claim. |

“Not saved” must be interpreted against the actual receipt: content with no confirmed backend/local-demo receipt gets no sent ceremony. A valid backend receipt followed by failure to save the device's receipt record is still received; keep the existing ceremony and honest device-storage warning. A demo has no backend receipt, so local persistence must succeed first.

Current CSS has a strong 0.45 s flash/1.1 s develop, 1.1 s strip hang plus replaying 0.8 s sway, 0.7 s seal press/ring and looping CTA shine. Refine these selected moments deliberately; remove competing perpetual decorative shine and unnecessary canvas-replacement replays within this flow. Preserve essential recording status and all protected animation families.

Extend `sound.js` with lazy supplied cues through the existing `kenang-sound` preference and user-gesture unlock. Do not add a second key or call its review-only preference-bypassing `preview()`. The actual current default is on unless explicitly off, despite contradictory comments; preserve behaviour. Stop active optional cues on mute, route exit and recording start; file failure becomes silence/existing safe fallback, not a capture failure. Do not layer old shutter/thump and new recordings unintentionally. Keep cues out of voice/video recordings. Audit Group countdown's separate beep/speech path rather than assuming it obeys the shared switch.

Both OS and stored `reducedMotion()` disable new travel/rotation/scale/pulsing, including transitions. Show the finished usable state immediately. Sound remains controlled by the existing sound switch; visual reduction is not a new audio preference. Track/cancel timers, animation frames, audio handles, sheet listeners and observers. Fix the currently untracked countdown `MutationObserver` as part of lifecycle work. Late work cannot update another mode/event/route.

## Execution order

Paste [00-contract.md](00-contract.md) once, then execute **one numbered prompt at a time**. Each prompt rereads it so constraints survive a later session. [all-prompts.md](all-prompts.md) contains the same prompts together for copying.

1. [Strip catalogue, actual renderer and compatibility](01-strips.md). Produces shared render definitions, real thumbnails/assets/fonts, full-resolution output and explicit owner adoption. Phone layout stays as-is.
2. [Phone camera, strip editor and review](02-phone-flow.md). Applies the four phone boards to existing controllers with all capabilities retained. Uses Step 1 output; sending rules remain unchanged.
3. [Chosen A/B/B motion, sounds and illustrations](03-motion-sound.md). Tunes milestone triggers/prefs/cleanup without altering protected receipt choreography.
4. [Integration and acceptance](04-acceptance.md). Fixes integration gaps and verifies the entire journey and legacy compatibility. Does not start another redesign.

## Acceptance and verification boundaries

- All **8 × 12 = 96** template/layout combinations render; specimen views are visually compared, not just counted. Include actual portrait/landscape photos, partial slots, long BM/EN and Chinese/Tamil names, missing optional data, and output encode/decode.
- Preview/export geometry, transforms, crops and baked framing agree. Native text, optional captions, user filter/name choices and source IDs survive editing/mode/back/language within the current page session. Persisted outbox identity/content survive reload; unsubmitted drafts do not currently do so. No claim of durable or cross-device drafts.
- New-event defaults versus legacy fallback; owner order/disabled designs; explicit adoption mount/cancel/failure; unknown/duplicate/strip-only validation; historical IDs, custom overlays and same-ID queued blobs preserved.
- Real receipt states: pending/private/published/demo; offline queue, storage failure, lost response and duplicate callbacks. Pre-send readiness never completes setup or claims successful receipt.
- Phone 320/390 and desktop 1440, BM/EN, A+/200%, keyboard/sheets/Escape/focus, permission denied/absent/unsupported camera, recording interruption, rapid mode/design switches, late callbacks and route teardown.
- Sound on/off, failed loading, rapid triggers, no recording contamination by app-owned playback; OS/app reduced motion and protected marketing/covered/uncovered guest envelopes plus all six submission types.
- Run existing capture/strip/frame/presentation/outbox tests, relevant settings/demo/Firebase coverage, `npm run test:foundation`, `npm --prefix api test`, `npm --prefix api run typecheck`, `npm run build`, `npm run build:edge` at final acceptance. Update old selector-based browser scripts without dropping behavioural assertions.
- Browser fake cameras, mocked responses and isolated local API tests must be reported separately. Safari/Android/iPhone permission, torch, microphone capture, speaker loudness and camera performance need actual hardware checks; desktop emulation does not establish them.
- Inspect built output: required artwork/faces/one MP3 set only; no reference HTML, runtimes, WAV masters, ZIPs, screenshots, generators, placeholders or fixtures. Check real MIME/signature/decode, not SPA HTML with status 200.

No app tests/builds or real camera/audio/backend checks were run for this planning-only study. Use [progress.md](progress.md) to record implementation later.
