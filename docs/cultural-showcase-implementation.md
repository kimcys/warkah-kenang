# Cultural showcase integration

14 November 2026. Completed locally for homepage `#weddings` only. No commit, push, merge, deployment, backend/schema change or customer-data write.

## Integrated result

The supplied final handoff now replaces the provisional `weddingPhotography()` section. Its actual 108 layered SVGs, eight-state composition data, arches, photo slots, borders, culture tabs, event chips and motion sequences are integrated. The delivered cream/gold Malay design supersedes the earlier brick-red experiment. Chinese red/gold and Indian ivory/gold states retain their supplied artwork and honest photography-pending messages.

The primary files are:

- `src/lib/cultural-showcase.js`: Warkah adapter, real photos and shared viewer.
- `src/lib/cultural-showcase/`: adapted component, canonical state data, asset map and original supplied SVG layers.
- `src/styles/cultural-showcase.css`: dedicated scoped styles/motion.
- `src/lib/marketing-sections.js`: existing section export retained.
- `src/screens/home-v2.js`: existing position and navigation retained; generic section reveal excludes this component to avoid competing motion.

The original photo order is unchanged: `hands-stage`, `park-sitting`, `bw-steps`, `sofa-kiss`, `cake`, `standing`. All six are available through the photo dots and viewer; each supplied composition shows three at a time. Responsive high-resolution derivatives replace the handoff's screenshot crops. No outfit labels, editorial photo captions or substitute Malay photos appear in Chinese/Indian states. No reference portraits or collage cutouts were imported.

Demo links remain `/demo?event=suit-dress&welcome`, `/demo?event=chinese&welcome` and `/demo?event=indian&welcome`, with new-tab behaviour. These choices affect illustration only. Both real packs, real settings, billing, account, guest/media and customer flows remain outside this change.

## Adaptations from the standalone handoff

| Handoff issue | Integrated behaviour |
| --- | --- |
| Default state on every mount | Existing session state bridges culture, independent per-culture event choices, selected photo and entry completion across real BM/EN remounts and A+ changes. No new storage key. |
| Separate viewer without swipe | Existing `openMemoryViewer`/shared card supplies exact selected photo, manual arrows/count, swipe, keyboard, Escape, focus containment/return and genuine captions/identity. The prototype viewer was removed. |
| Prototype motion preference | Existing OS/stored motion helper and `data-reduce-motion` are observed; preview switches and alternate preferences are omitted. |
| Generic CSS/tokens | Selectors, keyframes, container name and registered fan property have a dedicated `wcs` namespace. Styles are also scoped under the marketing surface. Existing font tokens are reused; no `:root` token import or global reset. |
| Both responsive image trees mounted | Only the current composition contains artwork/images. Width/text changes select the correct layout without fetching its hidden counterpart. SVGs use Vite's supported `?no-inline` asset option, keeping inactive states out of the initial JavaScript payload. |
| Twenty-percent observation of a tall section | A bounded one-pixel entry sentinel starts the sequence. Missing observation falls back to visible content. Tall/large-text sections cannot be stranded behind the threshold. |
| Untracked replay/teardown work | Initial frame, observers, listeners and old CSS motion are cancelled/guarded. Removed stage trees suppress animation/transition restart. No prototype replay API is shipped. |
| Pointer focus lost when chips are replaced | Focus is restored to the selected replacement; keyboard movement follows the actually focused tab/chip. |
| Phantom photo slots on missing input | Empty photo collections show a truthful message and zero photo controls. Failed real SVG/photo requests show status and retain selectors/demo navigation; stale detached image errors are ignored. |

Mask/property support fallbacks retain final artwork. No movement loops or automatic audio were added. Entry, culture-switch, event-switch and quick-switch behaviours follow the handoff, including static culture-level layers during event-only transitions.

## Exact validation

| Check | Result |
| --- | --- |
| `npm run test:foundation` | **4 passed**, compiling the new scoped stylesheet with the existing foundation |
| `node --test test/cultural-showcase.test.mjs test/marketing-cultures.test.mjs test/marketing-photos.test.mjs test/public-assets.test.mjs` | **7 passed**: state/legacy normalization, eight canonical states, SVG safety/completeness, real photo mapping and output policy |
| `npm run build` | Passed |
| `npm run build:edge` | Passed; final `dist` is the API-target build |
| Cultural integration browser | **48 layouts / 6 groups**: eight states × 320/390/1440 px × BM/EN; representative real A+/200% text, keyboard, exact viewer/swipe/Escape/focus, session retention, rapid switching, cleanup, stored/OS reduced motion, failed assets, missing observer and empty photos |
| Dedicated normal-motion browser | **8 states / 4 checks**, finite sequences, offscreen/hidden settling, stored preference and animation-disabled fallback |
| Built component browser | **16 state/layout cases**, **114 decoded local responses**, including all **108 SVG layers**; hidden responsive image tree empty; missing-image SPA response rejected |
| Existing homepage integration | **6 groups / 16 configurations**, plus narrow-phone smoke, manual gallery, explicit venue playback, long caption viewer and navigation/history |
| Existing submission fixture regression | **12 ceremony cases / 7 recovery journeys / 16 review layouts**, all six types, once-only receipts, Skip/reduced motion, developing, queued/failed/storage/lost-response paths |
| Protected animation before/after | **88 measurements / 4 width-motion cases**, **0 geometry/state/timing differences**, **0 outer layout adjustments** |
| Actual production output | **227 files / 13,621,330 bytes**, zero review/archive/prototype/fixture/source-photo/metadata violations |
| `git diff --check` | Passed |

Both builds retain the existing Vite large-chunk advisory. No new framework/runtime dependency was introduced. API contracts were not changed, so the API integration suite and backend migrations were not rerun or invoked for this presentation change.

The dedicated normal-motion browser report additionally checks all eight finite sequences, offscreen/hidden settling without replay, dynamic stored-motion preference and animation-disabled final artwork. Results and exact final status are retained in the evidence folder.

### Independent workspace edit

During integration, an unrelated edit removed the old `prefers-color-scheme: dark` guest override and its comment from `src/style.css`. It was preserved, not reverted or included as showcase work. The older byte-hash assertion therefore no longer applies to the entire stylesheet. The updated regression compares **every other original stylesheet rule** against the existing baseline, and still hashes the protected helper/photo sources. The fresh before/after animation comparison has zero differences. No protected animation rule was edited by this implementation.

## Evidence and reproduction

- Before section: existing review snapshot in `docs/ui-review/celebration-section-2026-11-14/` (historical, intentionally retained).
- Before protected motion: `/private/tmp/warkah-foundation/cultural-showcase-before/`.
- After full browser evidence: `/private/tmp/warkah-cultural-showcase/`.
- After protected motion: `/private/tmp/warkah-foundation/cultural-showcase-after/`.
- Compact reviewed screenshots and reports: [integrated evidence](ui-review/cultural-showcase-integrated-2026-11-14/README.md).

With the existing Playwright/Chromium environment variables configured, reproduce with:

```sh
node scripts/check-cultural-showcase.mjs
node scripts/check-cultural-showcase-motion.mjs
node scripts/check-cultural-showcase-built.mjs
MARKETING_OUT=/private/tmp/warkah-cultural-showcase/home node scripts/check-marketing-refresh-home.mjs
SUBMISSION_OUT=/private/tmp/warkah-cultural-showcase/submission node scripts/check-submission.mjs
ACCEPTANCE_OUT=/private/tmp/warkah-cultural-showcase node scripts/check-production-assets.mjs
```

The existing `check-marketing-cultures.mjs` entry point now invokes the stronger handoff integration check. The capture script supports `CAPTURE_OUT` and the new radio/tab controls. Browser Back assertions wait for the actual restored panel after asynchronous navigation; their expected behaviour is unchanged.

Both input ZIPs were read without modification and extracted under `/private/tmp/warkah-cultural-handoff-integration/`. No generator was executed. Only selected component source/data and layered artwork entered application source. Demo harnesses, preview crops, canvas boards, filmstrips, screenshots, logs and archive documents remain outside shipped assets.

## Limitations

- Visual comparison uses actual local Chromium rendering and supplied screenshots. Typography maps to Warkah's existing loaded faces; the original photos are sharper and their framing differs from the low-resolution handoff preview crops. Faces and arch fit were visually inspected.
- The 48-state, motion and built-media checks use actual UI/assets and isolated browser state, with no API requests/customer writes. Submission/protected guest scenarios use explicit event/receipt/media fixtures. These are not new running-backend integration checks.
- No physical iOS/Android camera/touch/audio/export, Safari/Firefox, projector/printer or screen-reader certification is claimed. Standalone handoff contrast figures are not an independent accessibility certification; text and focus visibility were reviewed in the integrated layouts.
- Chinese/Indian customer photography is still unavailable, with accurate pending copy. General-event product schemas and other redesign work remain outside scope.

## Local preview

[Integrated cultural section](http://127.0.0.1:5180/#weddings) · [Full homepage](http://127.0.0.1:5180/) · [Built preview](http://127.0.0.1:5188/#weddings).
