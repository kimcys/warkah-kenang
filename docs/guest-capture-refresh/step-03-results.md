# Step 3 — selected A / B / B, sounds and paper artwork

Implemented locally on 15 November 2026. **Step 4 is not started.**

The local boards are static and the external motion reference remained unavailable. These are documented local timings, not a claim of matching unseen source motion. The original HTML, ZIP and screenshots were not modified.

## What changed

- **A Halus:** new successful camera shots receive a 150 ms soft exposure and a 360 ms brightness/2 px settle. Removed the strong camera develop/flip/flying-thumbnail treatments. Permissions, cancellation, failed capture and remounts do not trigger captured-photo feedback. Navigation/shutter stay responsive. The protected post-receipt developing effect is separate and unchanged.
- **B line:** the actual composed strip lowers 56 px, settles from −1.4° through +0.45° over 760 ms, using the supplied `tali.svg` and `penyepit.svg`. Peg settling starts at 460 ms and lasts 180 ms. A completed source-set fingerprint, built from stable shot IDs, is retained in its page-session draft. Paper/layout/caption/order redraws and language remounts cannot reprint/replay it. A genuinely replaced/completed source set can receive its own milestone. Latest-only render/disposal guards remain authoritative.
- **B readiness seal:** existing wax seal presses over 480 ms, with a 520 ms restrained ring delayed 180 ms and a 480 ms card straighten. The existing stable client submission ID guards the first user-caused readiness transition across remounts, regeneration and retry. Actual name/message/media/privacy/consent/render validation still controls Send. The card remembers its finished orientation independently of temporary busy/invalid state. The label is **Sedia untuk dihantar / Ready to send**. This never creates a receipt or enters Peti kenangan.
- `flow-feedback.js` owns finite WAAPI animations, RAF, delayed cues, observers and gesture listeners. Unsupported animation and reduced-motion cases use readable base states. Hidden/disposed surfaces cancel pending work; a consumed phase does not replay on return. Camera mode/permission changes and review regeneration explicitly settle obsolete feedback. A source-change render cancels obsolete hanging/peg work.
- `sound.js` integrates exactly four unique supplied MP3s, lazily fetched/decoded and reused after gesture unlock. Existing `kenang-sound`, its on-by-default behavior and synthesized protected ceremony sounds remain. Optional scopes cancel superseded/late cues; blocked audio contexts and load failures become silence. Mute, hidden-page state, exit and recording suppression stop owned sources/speech. Actual MediaRecorder and voice recording hold suppression until stop/error/abort; voice playback is paused before recording.
- Group countdown no longer owns a separate AudioContext or bypasses mute. Its tones/speech use the shared permission/suppression path, and aborted/completed countdowns stop outstanding owned audio.
- Removed the flow's perpetual CTA shine and canvas-replacement sway/pop animations. Recording status remains visible, with a subdued indicator and its reduced-motion static state. OS preference changes and the existing stored/data-attribute preference cancel new motion; audio still has its own switch.
- Supplied florals, divider and texture decorate the surrounding paper stage without covering print content/actions. Songket/pucuk artwork is conditional on the event's existing songket decoration. SVG internal IDs are namespaced and assets are imported through Vite. Export artwork still comes from Step 1's shared renderer; these surrounding editor decorations are not falsely presented as exported photo content.
- Fixed one existing protected-ceremony cleanup gap: the nested drop-sound timeout now belongs to its timer list and checks completion. **Normal stamp 700 ms, drop sound 1830 ms and finish 1900 ms are unchanged**; Skip/abandonment cancels a late drop sound. No envelope, receipt authority, publication rule or retry identity was replaced.

## Audio tuning and limits

Original mono 44.1 kHz MP3s are retained; no WAV masters or duplicate nested copies ship. Playback gain below is before the existing shared master/compressor, with a 12 ms attack and 60 ms release.

| Cue | Source offset | Played duration | Gain | Milestone |
| --- | ---: | ---: | ---: | --- |
| develop | 300 ms | 480 ms | .25 | Actual new shot |
| print | 0 ms | 420 ms | .22 | Newly completed strip preview |
| peg | 180 ms | 260 ms | .28 | 460 ms line-settle milestone |
| seal | 300 ms | 380 ms | .30 | First valid user-caused readiness |

WAV masters were inspected as PCM only for amplitude/attack envelopes (peaks approximately .55/.60/.65/.75); their analysis is retained below. Slow initial attacks were trimmed conservatively so playback does not impose visual or interaction delays. Browser decoding/scheduling and cancellation were verified. **No human listening, phone-speaker balance or acoustic recording-contamination test is claimed.** These remain listening/hardware checks for final acceptance. Reduced motion does not mute audio.

## Exact validation

| Check | Result |
| --- | --- |
| Relevant API/Vitest suites: flow-feedback, postmark-lifecycle, capture-grid, capture, strip-editor, strip-layouts, outbox, memory-presentation, frames, consent, consent-record, strip-catalog | **204 passed / 12 files** |
| `npm run test:foundation` | **4 passed** |
| `npm --prefix api run typecheck` | Passed |
| `npm run build` / `npm run build:edge` | Both passed; existing chunk-size advisory remains |
| `git diff --check` | Passed |
| New `check-guest-feedback.mjs` | Actual A/B/B triggers; once-only design/language/validity/regeneration behavior; all four actual MP3s decode/start; muted/recording Group speech/synth/cues suppressed; OS/app reduced motion and failed audio load cases pass |
| A/B/B visual specimens | **12 frames**, seeking paused real WAAPI effects at documented times; separate from real-time audio scheduling |
| Updated `check-capture.mjs` | **16 BM/EN phone/desktop/A+/200%/motion states**; real Chromium synthetic video and boomerang encoding, draft identity, interruption and cancellation pass |
| `check-capture-errors.mjs` | **6 failure/recovery journeys** pass |
| `check-submission.mjs`, including film mode | **12 ceremony cases / 7 recovery journeys / 16 layouts** pass; **18 live receipt-phase frames** across photo/strip/boomerang/video/wish/voice; Skip, developing, queued/unpersisted/permanent failure/lost response checked |
| Final enlarged-text submission layout run | **16 states** pass after the final readiness-orientation refinement |
| Marketing + covered/uncovered guest envelopes | **6 normal/reduced cases**, with **12 live normal-motion frames**, pass |
| Classic no-cover envelope helper | **2 normal/reduced isolated component cases** pass, including text-letter/flap/out frames; current route limitation is unchanged |
| Actual edge-build asset responses | **4 MP3s + 8 SVGs decoded**; SVGs may be external or Vite-inlined. Proper audio/image responses; no SPA-HTML false positives. No ZIP/WAV/review harness shipped |

Motion/audio tests cover stale loads, rapid replacement, teardown, hidden surfaces, reduced motion, blocked audio contexts and stable milestone identity. The new postmark tests additionally verify unchanged normal timings and cancellation before/after the drop phase. Existing capture/strip/outbox/API tests exercise the unchanged controllers and storage rules.

## Evidence and verification boundaries

- [Filmstrip review](evidence/step-03/index.html): A/B/B, marketing/guest/classic envelopes and all six confirmed-receipt types.
- [Machine-readable results and exact logs](evidence/step-03/): browser scheduling, PCM analysis, test/build/typecheck and production asset checks. Full working captures remain at `/private/tmp/warkah-capture-step03/`.
- Browser transport is fixture-isolated; cameras/microphones are Chromium synthetic devices. Actual local UI, MP3/SVG decoding, WAAPI, MediaRecorder/canvas and generated designs were exercised. This is not a running customer backend, Firebase emulator or physical iPhone/Safari/Android test.
- The current uncovered event route retains its existing gradient/photo-style opening. The original classic text-envelope helper was additionally exercised in isolation; its currently unreachable route was not silently redesigned.
- Full API-suite baseline failures previously documented in Steps 1–2 were not resolved or claimed green by this scoped step. The relevant twelve suites above pass.
- Human audition, phone-speaker loudness, actual microphone leakage and mobile browser performance remain unverified. Unsubmitted draft/milestone state remains page-session only, not reload-safe or cross-device.

Preview: <http://127.0.0.1:5190/demo/create?event=suit-dress>. Homepage: <http://127.0.0.1:5190/>. Enable the existing speaker switch to hear the supplied cues; existing saved demo frame choices remain authoritative.

Progress is ready for the separately requested Step 4 integration/acceptance prompt. Nothing committed, pushed, merged or deployed; no live/customer data was changed.
