# Warkah guest experience: audit and redesign plan

Status: research and design requirements, 9 November 2026. No application features, backend rules or deployment are changed. This expands the latest redesign scope to include guest views and supersedes earlier instructions excluding them.

## 1. Recommendation and product direction

Design one continuous guest capture workspace for **Photo / Photo strip / Boomerang / Video**. Keep the same camera position, mode navigation, back destination and draft context. Changing a mode, strip layout or frame should not feel like starting another application.

Use a shared **Memory card** presentation across editing, confirmation, gallery, manual viewer, moderation, venue playback and downloadable outputs. When the event uses Polaroid, every supported visual memory should receive the matching Polaroid treatment, including playable clips. Preserve allowed custom frames, strip papers and an explicitly permitted no-frame choice. A strip is one finished memory with multiple cells, not several individually double-framed photos.

This extends the proposed Tailwind + reusable Warkah components approach. Keep Vite/vanilla JavaScript and existing upload/moderation behaviour. Share tokens and basic controls with owner pages, but give guests a purpose-built capture layout rather than the dashboard sidebar.

## 2. What was examined

Source review covered landing, laptop composer, join-by-code, shared celebration hub, photo/strip capture and upload, video/boomerang recording, wish/voice submission, consent, confirmations, recovery, gallery, shared manual viewer, comments/reactions, guest slideshow, venue screen, frames, story exports and supporting media utilities.

Browser review produced **44 screenshots across 22 states on phone (390 px) and desktop (1360 px)**. Cameras and microphone used Chrome-generated test streams; API responses were intercepted fixtures. Boomerang and video generated actual playable MP4 blobs in this browser. This establishes local UI behaviour, not physical-device recording quality or backend upload acceptance. No real submission or API mutation was made.

The screenshots are BM baseline references. A separate 24-case phone layout check covered BM/EN at 16px and 32px root text size. It found horizontal overflow in the photo/strip camera at double text size: 68px in BM and 61px in English. The other sampled layouts did not have page overflow in this check. This is root text scaling, not verification of every browser zoom/accessibility-text implementation, and is not translated screenshot coverage.

## 3. Findings and priority

| Priority | Current finding | Evidence | Redesign requirement |
| --- | --- | --- | --- |
| P0 | Photo/strip have four mode buttons; boomerang/video cameras have none | Source and browser: `.modetabs` count becomes zero for each clip mode | Keep the four-mode control in every capture mode, with a clear selected state |
| P0 | Selecting another frame clears captured photos, even when only changing strip paper | Source `selectFrame`; browser: one captured strip cell becomes zero after changing paper | Frame, paper and layout edits preserve source shots; explicit replace/remove controls own destructive changes |
| P0 | Changing strip count clears all shots and resets the layout | Source `drawStripCounts` | Preserve usable cells when increasing count; when reducing count, make overflow/removal explicit and reversible |
| P0 | Clips bypass the selected photo-frame pipeline and submit an empty frame value | Source `clipCamera`, `clipPreview`, `begin` | Persist a compatible chosen/default frame for clips; use it in preview, gallery, playback and framed exports |
| P0 | Photos/strips have live message previews; clips use a separate compose screen without one | Source and browser | Show the same captioned memory card before sending every visual type |
| P0 | General captions can disappear in some outputs | Source: photo send does not pass the message to `renderFrame`; strip renderer has no caption argument; clip confirmation renders messages only for photos; Story calls omit `message`; guest autoplay omits media messages | Define one caption contract and verify each surface, including downloads |
| P1 | Video subtitle text exists but is not rendered by the manual viewer | Browser: subtitle overlay count zero; wall imports `captionOverlay` without using it | Keep caption and subtitle fields separate; show available subtitles/transcript in clip playback |
| P1 | Rapid edits queue complete photo decoration/frame renders | Source: serial `drawing.then` and send disabled while pending draws remain | Cache decoded sources, render a lightweight current preview, coalesce intermediate changes and only commit the latest render |
| P1 | Frame navigation mixes one-photo frames with strip templates | Source: camera cycles the full enabled frame array and changes memory type | A mode selects media type; a frame picker selects compatible presentation without silently changing the type |
| P1 | Strip-board redraw replaces the live video cell | Source `drawBoard` replaces nodes and assigns the stream again | Keep the underlying live media stable and update layout without avoidable media reattachment; measure results on real phones |
| P1 | Live preview and exported photo use different geometry paths | Source: flexible `object-fit: cover` camera versus fixed canvas crop | Define the same crop/safe-area geometry for preview and export; preserve faces and native orientation |
| P1 | Clip fields are read at Send; ordinary input does not persist the clip message/subtitle state | Source `compose` | Update draft fields as guests type; back/preview/retake choices must preserve text unless explicitly cleared |
| P1 | Clip tiles show a generic icon, even when playable media exists | Source and browser | Generate/use a real poster with type and play indicators; keep genuine loading/error states |
| P2 | Wall browsing depends on horizontal rope rows and decorative movement | Source and browser | Make a quiet responsive gallery the primary reading surface; keep optional signature decoration subtle |
| P2 | The desktop creator remains a narrow phone-width column; video compose can extend beyond the phone width | Browser screenshots; further measurements belong in the layout report | Use a responsive preview + tools layout on desktop, constrained media and a comfortable one-column phone flow |

Do not describe every issue as an animation problem. Draft loss, missing mode controls, inconsistent rendering and queued processing are the main causes. Browser/device performance has not been benchmarked by this audit.

## 4. Guest journey and navigation

1. **Join:** QR/event link or code → optional celebration event picker. Show the correct event title, date and location.
2. **Welcome:** preserve Warkah's envelope opening, with skip/reduced-motion handling. Offer two obvious destinations: create a memory and browse memories.
3. **Capture/select:** choose Photo, Strip, Boomerang or Video in the same workspace. Keep gallery selection available for supported still media. Written wishes and voice notes remain easy secondary choices.
4. **Edit and review:** preview → compatible frame/layout tools → name and caption → publication/consent information → Send. For clips, keep meaningful replay/retake and audio controls.
5. **Result:** explain the actual received, pending, published, private, queued or failed state; offer View memories, Save and Create another as appropriate.
6. **Browse:** manual viewer by default, with visible previous/next, count, name, full caption, reactions/comments, swipe, keyboard and Escape. Autoplay remains a separate explicit action.

Keep guest navigation within the selected event. Preserve the caller when returning from comments, quiz or preview. The owner preview still opens in another tab, leaving the management screen in place.

The current recent-memory buttons lead to the wall rather than opening the selected memory directly. In the redesign, open the tapped memory in the shared viewer and preserve the gallery's position on return. The wall currently groups strips under Photos and boomerangs under Video; use clear group labels or discoverable subtype filters so these memories are easy to find without adding another dense navigation bar. Comments should preserve the active memory and viewer context rather than forcing guests to find the item again.

## 5. Capture workspace and safe switching

The phone layout should contain a compact event/back header, stable preview, contextual tool panel, persistent four-mode control and shutter/gallery/flip controls. Use proper safe-area spacing. At large text sizes, allow labels to wrap or switch to a deliberate two-row control instead of compressing or clipping them.

On desktop, use the available width: preview on one side, mode/options/caption on the other. Do not stretch the camera image unnaturally or force all editing into a narrow column.

Separate state into active mode, source assets, frame/paper choice, strip count/layout, text, recording state and submission identity. Keep a session draft for each mode where practical; switching modes should not silently erase an unfinished strip or caption. Durable pre-submission draft persistence is a proposed enhancement, not an existing guarantee.

During an active recording/countdown/encoding operation, prevent incompatible actions. Offer an explicit stop/keep/discard choice when necessary. Await cancellation and invalidate old callbacks before changing screens so a late recording or camera-permission result cannot replace the new screen. Reuse a ready camera stream when constraints permit; request microphone access only when a feature needs it, and release tracks when genuinely leaving capture. Do not promise that every device can switch lenses without restarting the camera.

Changing a frame never discards a shot. Changing a strip layout preserves shot IDs, order and caption. Increasing count adds empty cells. Decreasing count must retain overflow in a small tray or ask which photos to keep, with undo; do not silently truncate. Add replace/retake per cell and accessible reorder buttons; dragging can be an enhancement rather than the only method.

The current picker silently takes only the supported first files and converts multiple files to a strip. The redesign should explain selection limits before confirmation, identify accepted files and offer an explicit single-photo/strip choice when relevant. Video import from the device gallery is not implemented here and must not be advertised as current functionality.

## 6. Strip controls

Present a deliberate sequence:

**Photo count → Layout → Frame/paper → Review**

These are independent controls, not three different creation flows. Use understandable labels such as “Bilangan gambar”, “Susun atur” and “Bingkai & kertas”. Layout thumbnails should use the current photos, preserve their order and show names such as Vertical / Side by side / Grid. Use the actual layouts supported for each count; current support is 1–6 cells with a variable set of layouts, not every imaginable grid.

Keep the preview region stable while paper/layout changes. Fit a long vertical strip without stretching the page or hiding the shutter, and provide a larger review when desired. Keep all owner-enabled strip papers available, with a compact “More frames” panel when the list is long. Avoid adding more bouncing, sliding or recentering to disguise processing delays.

## 7. One memory-card and framing contract

| Surface | Required visual behaviour |
| --- | --- |
| Live camera | Show the intended frame and crop safe area, with a truthful active-mode label |
| Edit/review | Show the selected frame, playable media, caption, sender and event identity together |
| Confirmation | Reuse the reviewed card for photo, strip, video and boomerang; retain caption while state changes |
| Gallery | Real poster/thumbnail, matching frame treatment, type indicator and a readable caption preview |
| Manual viewer | Full media, full wrapping/scrolling caption and sender; clips remain playable and controls remain reachable |
| Comments/moderation | Reuse presentation and subtitle availability; retain existing approval/privacy actions |
| Venue screen | Preserve all three layouts/timing controls; use consistent framing and captions adapted for distance |
| Download/Story/reel | Clearly distinguish original file from a generated framed export; implement compatible export rendering before promising parity |

For a Polaroid event, use one warm-white/cream border, a consistent footer, event title/date where configured, sender and optional caption. A multi-photo strip gets one coherent outer card and its selected cell layout. Clips use the same frame around a player rather than being converted to a still picture. Preserve video sound and intentional silent boomerang looping; provide pause/stop controls and respect motion preferences.

Existing uploaded photo/strip files already contain baked-in frames and some metadata. Avoid adding a second frame or repeating baked-in names/captions. New presentation metadata needs backward-compatible semantics: persist selected frame/style and render/export version, and distinguish already-composited stills from raw clips. An event-theme change must not unexpectedly restyle all historical memories. Exact schema choices need a small implementation design after prototype approval; this audit does not claim they already exist.

A CSS border around a player is enough for the web presentation, but does not put the border into a downloaded MP4/WebM. Framed clip export requires real composition/re-encoding with audio, duration, orientation, codec and size checks. Reuse suitable existing Story/reel utilities; do not relabel their current wedding-specific Story output as a matching Polaroid export. Show honest preparation/failure states and keep the original file available.

## 8. Captions and subtitles

Use the existing `message` field as the general memory caption (400-character limit). Use the existing `captions` field for optional video subtitle/transcript text (600-character limit). Do not merge, rename internally or silently overwrite either field during a visual redesign.

Show a live caption below each visual preview. Empty captions leave no empty quotation block. Long captions wrap, preserve line breaks and remain fully readable in the viewer without covering playback controls. Gallery snippets can be shortened if opening the memory exposes the full text. Retain the draft while changing frames, layout, preview, capture mode and retry state.

For still-card exports, use measured wrapping and sufficient caption space rather than the current optional Polaroid function's two-line slice. For fixed-size clip/Story exports, define an explicit readable full-caption presentation and verify duration/size limits before shipping; adding an end card, shrinking text or clipping text is not an implicit solution. Keep original downloads explicitly labelled when they do not include the frame/caption.

Existing subtitle playback divides plain text into approximate chunks across duration; it is not timestamp-aligned transcription. Improve discoverability, playback and transcript access, but do not promise precisely synced automatic subtitles without implementing them. Speech recognition is best effort; manual input remains available.

## 9. Preserve the wider guest experience

Keep wishes, voice recording/playback, reactions, comments, quiz, prompts/challenges, couple memories, event-code entry, event selection, consent and privacy information. Surface them without crowding the four primary capture modes.

Keep true submission states: preparing, uploading, queued on this device, failed, awaiting approval, published and private received. Demo results remain device-only. A queued memory must not complete the owner's setup-test checklist. Retain current client IDs across unchanged retries and the immutable queued snapshot; editing a queued/received item into an intentional new memory needs an explicit new-draft identity.

The current outbox stops automatic attempts after 24 hours, but recoverable files remain until discarded or browser storage is cleared. It is not a guaranteed 24-hour auto-delete of local files. Preserve manual recovery, cancellation/discard, storage-failure explanations and event isolation. Do not add an upload percentage unless accurately measurable.

The free event retains all supported features with a shared cap of three total retained memories, not three per guest or media type. Paid one/two-event products, access windows, moderation and private-memory rules stay unchanged. One completed strip is one submitted strip memory; its cells are not extra event slots. Respect backend limits as the authority.

The shipped demo currently seeds captioned photos and a wish, without sample voice/video files. Keep this limitation visible until genuine playable assets are provided; no static picture should appear to be a playable example clip.

## 10. Copy and multicultural alignment

| Purpose | Bahasa Malaysia | English |
| --- | --- | --- |
| Modes | Gambar · Jalur gambar · Boomerang · Video | Photo · Photo strip · Boomerang · Video |
| Count | Bilangan gambar | Number of photos |
| Layout | Susun atur | Layout |
| Frame/paper | Bingkai & kertas | Frame & paper |
| General caption | Kapsyen kenangan (pilihan) | Memory caption (optional) |
| Photo-specific caption | Kapsyen gambar (pilihan) | Photo caption (optional) |
| Caption help | Kapsyen ini dipaparkan bersama kenangan anda. | This caption appears with your memory. |
| Subtitle | Sari kata video (pilihan) | Video subtitles (optional) |
| Keep work | Gambar anda dikekalkan apabila bingkai ditukar. | Your photos stay when you change frames. |
| Retake one | Ambil semula gambar ini | Retake this photo |
| Review | Semak kenangan | Review memory |
| Browse | Lihat kenangan tetamu | View guest memories |
| Original download | Simpan fail asal | Save original file |
| Generated download | Simpan dengan bingkai | Save framed version |

Use the same optional ceremony starters and celebration/event/moment distinction as the owner plan. A programme moment must not create another wall, charge or upload automatically. Avoid imposing religious phrases or symbols based on a name or tradition. Native-script names need font and canvas/export checks; BM/EN interface choice remains independent.

Use Plus Jakarta Sans for guest instructions/controls and Cormorant Garamond for selected display/event headings, with tested script fallbacks. Preserve the real logo/seal, cream-white page foundation, event-selected accents, Royal Gold and custom colour ordering. Camera chrome may remain dark for contrast around live media; this does not change the shared cream theme paper. A quiet gallery can retain the envelope and print identity without perpetual swaying or decorative motion competing with reading.

## 11. Add this to the latest Claude Design plan

Expand the scope to guest landing, event hub/code entry, creation, wish/voice, gallery, manual viewer, comments/reactions, optional autoplay, confirmations/recovery, quiz and venue presentation. Earlier guest exclusions are superseded. Keep all previously planned owner, marketing and staff work.

Prioritise a new **Guest capture and memory presentation** stage immediately after the shared design foundation and before polishing every dashboard screen. Prototype these connected paths:

1. Landing → Photo → frame → caption → accurate result → manual viewer.
2. Strip → capture three photos → change paper/layout → retake one → caption → review; demonstrate that other shots survive.
3. Photo ↔ Strip ↔ Boomerang ↔ Video in one workspace with retained drafts.
4. Boomerang/video → record → matching Polaroid preview → caption; video also has separate subtitles and audio controls.
5. Failed/offline submission → persisted recovery → unchanged-ID retry → real receipt; use annotated fixture states in design prototypes.
6. Shared card in gallery, moderation, venue playback and export examples, with legacy framed-photo handling.

Deliver both phone and desktop designs, bilingual copy, long-caption and large-text variants, interaction/state specifications and a feature-preservation checklist. Use Tailwind + reusable Warkah components in the existing application stack. Capture work, gallery reading and owner management can share components without sharing the same page layout.

## 12. Implementation order and acceptance

1. Define the four-mode/draft model and the shared memory-card contract; map every existing control before styling.
2. Implement safe mode switching, non-destructive strip editing, cancellation guards and clear camera capability/permission states.
3. Add consistent clip framing metadata and presentation with a legacy fallback; implement caption/subtitle parity across surfaces.
4. Optimise preview rendering with source caches and latest-result commitment; measure interaction timing on representative phones rather than claiming performance from an animated prototype.
5. Complete landing/gallery/wish/voice/quiz/recovery layouts and owner-preview connections.
6. Implement and verify framed exports separately, then test the complete guest/owner journey locally before any authorised release.

Acceptance matrix: all four modes; all allowed frames including custom PNG and no-frame; 1–6-cell supported strip layouts; count/layout/paper changes after partial capture; per-cell replacement/reorder; rapid option changes; retake/back and recording cancellation; captions empty/long/multilingual; sound and silent loops; subtitle/transcript availability; original versus framed download; pending/private/published/queued receipts; storage denial; duplicate retries; free cap; event/demo isolation; owner test receipts; empty/closed/expired states; phone safe areas/keyboard/large text; desktop layout; keyboard focus and reduced motion; real iOS Safari and Android Chrome.

Only source audit and the documented fixture-browser checks are complete in this planning pass. Backend upload/retry tests, physical camera/microphone, iOS/Android compatibility, performance, audio preservation and export parity remain implementation validation work.

## Source map

- `src/screens/create.js`: choose, camera, strip count/layout/frame switching, frame render queue, clip camera/preview/compose, send and confirmation.
- `src/lib/frames.js`, `strip-layouts.js`, `strip-styles.js`, `frame-list.js`: frame geometry, papers, compositing and caption limitations.
- `src/lib/media.js`, `captions.js`, `story-video.js`, `reel.js`: recording, boomerang generation, approximate subtitles and exports.
- `src/screens/landing.js`, `hub.js`, `join.js`, `quiz.js`, `src/lib/laptop-composer.js`: wider guest navigation and secondary modes.
- `src/screens/wall.js`, `src/lib/memory-viewer.js`, `wall-player.js`: gallery, manual interactions and optional autoplay.
- `src/screens/slideshow.js`, `src/lib/tv-table.js`, `tv-arrival.js`: venue presentation.
- `src/lib/outbox.js`, `upload-recovery.js`, `demo-samples.js`, `shared/packages.ts`, `shared/limits.ts`, `api/src/lib/memories.ts`: preserved storage, identity, entitlement and moderation rules.
