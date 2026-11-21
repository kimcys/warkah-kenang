# Real marketing samples — 21 November 2026

Added the supplied voice, video and boomerang to the homepage six-format explorer. It reuses the customer MemoryCard: cassette audio, film-decorated playable clips, handmade wish paper and the Warkah wax seal. No transcription, clip frame selector, privacy selector, receipt or publication is introduced. Real recordings are labelled as owner-supplied examples, without inventing speaker identity or customer captions.

## Assets and hosting

Originals remain unchanged at repository root and are not shipped as raw references.

| File | Original | Web copy |
| --- | ---: | ---: |
| Audio | 17,050 bytes Ogg Opus | 60,070 bytes AAC/M4A, plus the original 17,050-byte Opus as codec fallback |
| Video | 13,661,391 bytes HEVC/MOV | 1,857,075 bytes H.264 MP4, 540×960, real AAC audio |
| Boomerang | 2,874,867 bytes HEVC/MOV | 250,698 bytes H.264 MP4, 540×720, silent |

Two real decoded-frame WebP posters total 187,936 bytes. The six approved files total 2,372,829 bytes. Hashes, sizes and MIME types are in `shared/marketing-samples.json`. Native AVFoundation converted the source media locally; no encoder dependency or conversion script enters the application runtime. These are mobile marketing derivatives, not replacements for full-resolution originals.

Public sample assets ship under `/marketing-samples/` in the existing Cloudflare Worker deployment. Separate R2 hosting is unnecessary for this small set. The allowlisted Worker route uses the ASSETS binding and supports GET/HEAD, byte ranges, MIME/signature checks, immutable caching and invalid-range errors; unknown paths and SPA HTML are not accepted as media. Customer R2 media routes and access rules are untouched. Cloudflare reference: https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/ . No deployment occurred.

## Behavior

No sample recording is fetched on initial homepage load or before Play. Selected clip posters load without starting playback. Boomerang loops silently; video and cassette retain genuine customer controls. Tab changes dispose the old player; offscreen exit/hidden document pause preview playback. Opening the shared viewer pauses the preview; Escape returns focus. There are no camera/microphone permission requests on the marketing page. Existing player defaults remain unchanged; marketing explicitly supplies `preload=none`, approved posters, aspect ratios and audio source alternatives.

## Verification

- Full API/presentation suite: 70 files, **1,222 tests passed**, no failures/skips. Includes 13 new streaming tests; initial focused marketing run: 21 passed.
- API typecheck passed.
- Foundation: **4 passed**. All app Node tests: **9 passed**, including content hash/signature/size checks for the six approved assets.
- `npm run build` and `npm run build:edge` passed. Existing >500 KB JavaScript chunk advisory remains. Built sample sizes match the manifest; raw root MOV/Opus references are excluded.
- `scripts/check-marketing-samples.mjs`: **12 passed**, real supplied audio/video decoding and playback, 320/390/1440, BM/EN, representative OS reduced motion, manual play/pause, no media preload, offscreen pause, cassette/film/wish presentation and shared-viewer Escape/focus return. Screenshots were visually inspected.
- Existing `scripts/check-clip-film.mjs`: **14 passed**, synthetic local test clips plus approved actual video for seek/mute/native controls, reduced motion, large text, disposal and explicit slideshow. The old HEVC reference recording timed out in Chromium; replaced that reference URL with the approved H.264 sample while retaining its assertions.
- Existing `scripts/check-cassette-player.mjs`: **6 passed**.
- Actual isolated local Worker at `http://127.0.0.1:8791`: all six built assets returned **206**, correct MIME and real 16-byte partial responses. Uses isolated local storage, no customer records or production writes. API unit tests separately mock the ASSETS transport.

Screenshot evidence: `docs/ui-review/marketing-samples-2026-11-21/`. Conversion metadata and intermediate study outputs remain outside production under `/private/tmp/warkah-marketing-media-study/`.

## Limits and preview

Browser audio was muted; human listening, Safari/iOS/Android hardware, mobile networks and speaker/microphone testing are not verified. Protected envelope and actual receipt helper implementations were not modified; this task did not rerun the full six-type receipt animation matrix. No commit, push or deployment.

Local homepage: http://127.0.0.1:5191/#formats

Local evidence: http://127.0.0.1:5191/docs/ui-review/marketing-samples-2026-11-21/
