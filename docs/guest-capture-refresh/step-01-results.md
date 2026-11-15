# Step 1 — implementation and verification

15 November 2026. Step 1 is implemented. Steps 2–4 have not started. Global acceptance is **not all green**: the unrelated baseline failures and existing review/landing limitations below remain explicit.

## Implemented

- Eight immutable `strip-…-v1` designs: Pos Udara, Warta Pengantin, Pas Pelepasan, Tiket Wayang, Filem Negatif, Tayangan Perdana, Lagu Kita and Polaroid.
- `strip-catalog.js` separates the active catalogue from historical paper IDs. `strip-designs.js` supplies shared drawing/geometry, measured grapheme wrapping, real event/couple/date/hashtag binding, opt-in sender detail and bounded canvas allocation. No placeholder names, fictional ceremony/venue/travel credentials or playable-media claims are baked in.
- Shared `frames.js:drawStrip()` rendering for editor, actual generated thumbnails, review and submitted JPEGs. The cached/latest-only strip renderer waits for required artwork faces, rejects failed/oversized output and retains source-shot identities. Existing baked stills receive no second frame. Existing captions/subtitles, retries and presentation schema are unchanged.
- All twelve original layouts and counts 1–6 remain available. The supplied 400×1200 specimens are adapted to their photo-area geometry; output height therefore varies by layout and real text. A fixed specimen ratio would change the original crop/aspect semantics. The selected artwork, photo transforms and framing are painted identically into editing previews and output, rather than relying on CSS alone.
- Self-hosted artwork fonts use distinct `Warkah Strip …` aliases. The missing UnifrakturCook face was obtained from the reference's official Google Fonts URL; eight WOFF2 binaries and required SIL OFL texts are local. Required faces, including italic styles, are loaded before composition. Native-script names use system native-script fallbacks. No interface font family is replaced.
- Creation-only `NEW_EVENT_FRAMES` in API event creation and Firebase's new-event branch. Legacy `DEFAULT_FRAMES` and merged settings defaults are unchanged. New demo defaults use the new catalogue; saved browser settings override them.
- Owner catalogue shows the eight designs and separately identifies selected legacy papers. An explicit adoption dialog shows the proposed full list, selection and ordering; Apply uses the existing serialized autosave controller. Opening/cancelling/unrelated saves perform no adoption. Failures retain the last saved value and a retry action. Guest choices respect enabled IDs/order.
- Fixed a small existing auth-render race exposed by the owner browser check: a resolved dashboard could be lost when `replaceWith()` ran before its loading node was attached to the asynchronously imported owner shell. A stable host now replaces its children. Auth/ownership checks are unchanged.

Follow-up Step 1 audit fixed additional error/lifecycle gaps: render requests now snapshot nested event details and source URLs, final canvases are cleared even when encoding rejects, and disposed controllers ignore subsequent requests. Empty/fractional/out-of-range designed-strip counts are rejected. Both the editor renderer and direct strip export use the shared backend image-byte limit and reject empty/oversized output. These are rendering/recovery fixes, not Step 2 UI work.

No memory-schema migration, automatic settings adoption, queue recomposition, new framework, new capture UI, motion redesign, sound integration or customer-data write was introduced. The original HTML and ZIP hashes still match the study.

## Validation results

| Check | Result |
|---|---|
| Affected API/capture/strip/settings/outbox/presentation suites | **94 passed**, 8 files; latest log in `evidence/step-01-reaudit/affected-tests.log` |
| Full `npm --prefix api test` | **754 passed, 7 failed**, 761 tests / 58 files; latest log in `evidence/step-01-reaudit/full-api.log` |
| Original HEAD comparison of failing files | The **same 7 failures** reproduce outside the workspace in `/private/tmp/warkah-strip-step1-baseline`; 53 other tests passed in those 4 baseline files |
| `npm --prefix api run typecheck` | Passed |
| `npm run test:foundation` | **4 passed** |
| `npm run build` | Passed; existing large Firebase chunk advisory remains |
| `npm run build:edge` | Passed; same advisory |
| New design/layout browser matrix | **96 combinations**, 352 photo-centre crop/scale/JPEG checks, no failures |
| Real supplied photos in every combination | **96 JPEG exports encoded and decoded**, maximum 405,231 bytes, below existing 3 MiB limit |
| Existing strip-rendering regression | **228 combinations** (19 legacy/new styles × 12 layouts), 836 photo-centre checks, no failures |
| Direct-export negative cases | Empty and oversized encodes rejected; renderer failure/retry, immutable snapshots, canvas cleanup and disposal regression tests passed |
| Missing/long/native-script identity composition | 24 additional cases; grapheme wrapping retains source text |
| Owner browser fixture | No writes on mount/cancel; modal focus returns; failed Apply preserves saved values; retry succeeds; non-strip ordering retained; disabled design remains excluded |
| Guest browser fixture | Local photo selection, changing designed strips, source-ID/caption preservation and actual rendered review passed |
| Failure/accessibility browser checks | Required-font failure blocks false readiness; switching to an available design recovers; language retains caption/source IDs; 390 px A+ and 320 px English/200% text checked, no page overflow in the editor |
| Saved local demo settings | Legacy list retained; zero real API writes |
| Foundation browser regression | **16 states + 5 receipt scenarios**, no script errors/overflow |
| Envelope browser checks | **8 checks passed**: normal/reduced marketing, covered guest, current coverless-gradient guest route, and classic text-envelope helper; the classic route limitation below remains |
| Submission browser regression | **12 normal/reduced ceremony cases + 7 state/recovery journeys pass**; the later layout assertion fails on the existing pre-send-seal overflow described below. The whole script is **not** reported as passed |
| Built assets at `http://127.0.0.1:5192` | All **8 fonts decoded**, actual seal image decoded; output scan found **0 excluded archive/WAV/prototype/test files** among 283 entries |
| Source preservation | Marketing, hero-open, classic envelope, postmark-send, memory-review and guest-flow-motion files match HEAD byte-for-byte |
| `git diff --check` | Passed |

The full-suite failures are pre-existing: three demo-context assertions, two missing report/standee translations, an owner slug-error wording assertion and the old website-photo 150 KiB budget assertion. Their source files/behaviour were not changed to make this step appear green.

## Evidence and verification boundaries

- [Eight designs with real photographs](evidence/step-01/eight-designs.png), compared with the [supplied specimens](reference/strips.png).
- [Owner selection](evidence/step-01/owner-desktop.png).
- [Phone editor with A+](evidence/step-01/editor-phone-large.png) and [320 px / English / 200%](evidence/step-01/editor-320-en-200.png).
- [Actual chosen design in review](evidence/step-01/guest-review-phone.png).
- Latest re-audit screenshots, browser results and test logs are under `evidence/step-01-reaudit/`; the original broader checks remain under `evidence/step-01/`: `results.json`, `legacy-and-designed-rendering.json`, `built-assets.json`, `foundation-browser.json`, `submission-ceremonies.json` and the envelope report when available.

Rendering, image/font responses and encoding checks use the actual local UI/assets. Owner/guest browser actions use isolated HTTP fixtures; receipt responses are mocked and no customer backend is contacted. API tests use isolated local Cloudflare/D1/R2 test workers; they are not browser-to-running-backend end-to-end checks. Firebase's creation branch compiles, but an authenticated Firebase emulator/live integration was not available. No physical iPhone/Android camera, native-font, audio or print-device claims are made. Camera placement and active-cell UI are deliberately left for Step 2; sound and A/B/B polish are left for Step 3.

## Existing issues retained, not hidden

1. **Pre-send seal layout:** `check-submission.mjs` reaches its final layout matrix after completing the ceremony/recovery assertions, then reports 57 px of horizontal overflow at 390 px during the existing seal/ring motion. The responsible `guest-flow-motion.css` and `memory-review.js` are byte-identical to HEAD. Failure screenshot: [existing review overflow](evidence/step-01/existing-review-seal-overflow.png). The assertion was retained. Recheck this during the planned phone/review and motion work.
2. **Classic no-cover landing route:** current HEAD always supplies a real/demo/gradient photo in `landing.js`, so `classic = welcome && !photo` is unreachable. The classic text-envelope helper is preserved; it must not be described as a verified current landing route. Coverless gradient arrival uses the current hero opening. This pre-existing route limitation was not silently redesigned in this strip-only step.
3. The seven baseline API failures above still prevent calling the entire repository test suite green.

## Local preview and next dependency

- [Guest creation](http://127.0.0.1:5190/demo/create?event=suit-dress): select Jalur gambar or upload multiple photos.
- [Owner frame settings](http://127.0.0.1:5190/demo/admin?tab=tetapan#settings-frames): if this browser has old saved demo papers, use **Guna rekaan jalur baharu** to adopt deliberately.

Step 2 can consume the new catalogue/geometry/renderer. It must preserve the page-session draft and receipt contracts, address the recorded review-layout limitation as relevant, and must not silently change the known landing/demo issues. It has not been started.
