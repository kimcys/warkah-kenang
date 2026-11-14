# Warkah marketing refresh progress

## Scope and boundaries

Follow [the refresh plan](marketing-refresh-plan.md). Execute one explicitly requested step at a time. Preserve the protected original animations, current functionality and photo swap. Keep work local: no commit, push, merge, deployment, customer writes or production-role changes.

The four execution steps are:

1. Baseline and demo readiness (plan phases A/B).
2. Marketing composition and interactive showcase (phase C).
3. Two-plan sales model and connected buying surfaces (phases D/E).
4. Motion polish, integration and acceptance (phase F).

## Step 1 — completed locally, 14 November 2026

### Baseline retained

Before application edits, captured phone (390 px) and desktop (1440 px) marketing, pricing and protected normal/reduced-motion references. The marketing layout still contains the existing hero, how-to, experience comparison, QR, hanging gallery, venue illustration, setup, cultural wording, pricing, FAQ and final demo action. Step 1 does not redesign or remove them.

Source hashes for twelve stable marketing/pricing/animation files match before/after. Current live definitions remain:

| Internal package | Current display | Current amount | Events | Memories | Days after event |
| --- | --- | --- | --- | --- | --- |
| `preview` | Kenang Percuma | RM0 | 1 | 3 total | 3 |
| `foto` | Warkah Satu Majlis | RM79 | 1 | No package memory cap | 14 |
| `penuh` | Warkah Dua Majlis | RM149 | 2 | No package memory cap | 14 per event |

Current API offers still derive from eligible package upgrades; the Satu → Dua example remains RM70. RM99 reference pricing, the Premium label and retirement of new Dua Majlis sales are **not implemented in Step 1**. They remain Step 3 work.

The exact marketing photo swap is retained:

- **Suit + Dress:** `letter`, `print`, `strip1`, `strip3`, `bw-steps`, `cake`, `hands-stage`, `pelamin-wide`.
- **Baju Melayu + Dress:** `tv`, `strip2`, `strip4`, `hands-close`, `park-sitting`, `park-standing`, `sofa-kiss`, `sofa-wide`, `standing`.

The marketing hero still uses Suit + Dress. The manifest, crop generator and marketing photo assets were not changed by this step.

### Implemented repairs

- Added explicit per-pack lists for the 24 actual WebPs. Suit uses its own extra portraits, details and outdoor photographs rather than nonexistent venue/reception filenames.
- Standardized on `demoVariant`. Legacy `variant`, known sample IDs and old media paths remain readable. Unassigned legacy submissions belong only to the original Baju Melayu collection.
- Added an atomic v3 demo catalog update. It repairs known broken Suit seed paths in place, retains original IDs and preserves native captions, timestamps, moderation, comments and reactions. Personal and non-demo records are not rewritten.
- A completed v2 marker preserves earlier sample removals during the upgrade. The v3 marker makes revisits/concurrent initialization idempotent; later sample removals are not reseeded.
- Added URL-backed context on demo links, QR destinations and navigation, preserving existing flags/fragments and explicit pack changes. Real event/external links remain untouched. The selected collection survives refresh/new-tab links even if its preference storage key cannot be written.
- Separated per-pack capture/auxiliary drafts, reading state and caller navigation. A late cleanup saves to its original context.
- New submission snapshots carry their originating context. Demo storage honors that immutable value before asynchronous work. Recovery lists, personal receipts and manual/automatic retries select the original pack; late selector changes cannot move content.
- Preserved stable client IDs, consent, captions, frame metadata and setup-test identity. Existing overlap/idempotency handling remains active. Received receipts are available through recovery after reload; refresh does not promise restoration of an in-memory result screen or replay its ceremony.
- Chinese/Indian contexts show no Malay cover or venue-photo fallback. They explain that sample photos are pending and retain the actual supported capture/wish/voice/video experience. No fake playable samples were added.
- Added BM/EN selection, shared-preference and legacy-grouping explanations, plus a full-width labelled selector. Approval/frame/screen settings still belong to the shared `/demo` settings namespace; these collections are not independent server events.

### Validation

| Check | Result |
| --- | --- |
| Full API suite, `npm --prefix api test` | **733 passed in 54 files** |
| New demo regression coverage | **10 tests**: actual pack lists, known seed-path repairs, native data preservation, aliases/legacy grouping, deleted samples, context URLs, drafts, receipts, intentional-copy metadata and filtered retries |
| API typecheck | Passed |
| Foundation + marketing asset checks | **5 passed** |
| `npm run build:edge` | Passed; existing Firebase chunk-size warning remains |
| `npm run build` | Passed; legacy/frontend-only compilation checked too |
| Demo browser integration | **7 groups passed**, real isolated IndexedDB/localStorage, 24 actual WebP responses/decodes, zero API calls |
| Layout coverage | **32 cases** across two widths, BM/EN, normal versus A+/200% text and four contexts; plus 320 px smoke check, no horizontal page overflow |
| Existing submission browser regression | **12 ceremony cases**, **7 result/recovery journeys**, **16 review layouts** passed |
| Protected-animation baseline comparison | **88 selector/case measurements**, normal/reduced state sequences and timings match; no differences |
| Marketing/pricing baseline comparison | Four captures per phase; all twelve stable source hashes and heading sequences match |
| Whitespace validation | `git diff --check` passed |

The browser integration verifies actual v1/v2 browser data, idempotent initialization/reload, correct media, native captions, pack changes and links, drafts, shared settings wording, culture states, and selection-storage denial. Its receipt-loss scenario injects a lost response **after actual local IndexedDB acceptance**: no queued stamp, no other-pack automatic retry, the same client ID/caption on manual retry, one saved memory and a retained receipt after reload. This is local-demo verification, not a network-backend upload test.

Large-text layout measurements wait for the original no-cover envelope's timer-driven scroll-roll handoff to settle, in addition to CSS animations. Its brief moving-edge overflow is not treated as the final page layout; the envelope implementation was preserved.

The existing six-type submission regression uses isolated HTTP receipts and actual media files where stated. The animation baseline directly exercises original helpers with fixtures. No new running-backend integration, real Firebase/Google login, mail delivery, payment, WhatsApp sending or physical-device camera/audio/export test was performed. Physical iOS/Android/Safari, audible output, screen readers and full browser zoom remain unverified. A+/200% CSS text checks are not browser-zoom certification.

The ordinary local API database's earlier migration 0014 limitation is unchanged. No database migration was applied in Step 1.

### Evidence and reproduction

Full local outputs:

- `/private/tmp/warkah-marketing-refresh-01/before` and `after`: actual marketing/pricing screenshots, hashes and photo mapping.
- `/private/tmp/warkah-foundation/marketing-refresh-01-before` and `marketing-refresh-01-after`: protected helper screenshots/measurements.
- `/private/tmp/warkah-marketing-refresh-01/demo`: demo browser results and representative captures.
- `/private/tmp/warkah-marketing-refresh-01/submission`: existing six-type submission regression results.
- `/private/tmp/warkah-marketing-refresh-01/animation-comparison.json`: comparison summary.

Compact results are retained in [Step 1 evidence](marketing-refresh/step-01/). They contain synthetic browser records and fixtures where labelled, not customer changes. None of this material is shipped as application public assets.

Browser scripts use the installed Playwright module/Chromium via `WARKAH_PLAYWRIGHT_MODULE` and `WARKAH_CHROME`:

```sh
node scripts/check-marketing-refresh-baseline.mjs before
node scripts/check-demo-readiness.mjs
node scripts/check-marketing-refresh-baseline.mjs after
node scripts/compare-marketing-refresh-animations.mjs
SUBMISSION_BASE=http://127.0.0.1:5180 SUBMISSION_OUT=/private/tmp/warkah-marketing-refresh-01/submission node scripts/check-submission.mjs
```

The animation comparator expects the named before/after capture JSONs above. The baseline was captured with the existing foundation helper adapted to the current loopback server, `/private/tmp/warkah-marketing-refresh-baseline.mjs`. `check-submission.mjs` uses the previously browser-recorded synthetic clip/voice files; it refuses to substitute fake playable assets if those test files are absent. Browser outputs stay separate from shipped media.

### Working local previews

- [Marketing homepage](http://127.0.0.1:5180/) — current composition and prices preserved.
- [Baju Melayu + Dress](http://127.0.0.1:5180/demo?event=baju-melayu-dress&welcome).
- [Suit + Dress](http://127.0.0.1:5180/demo?event=suit-dress&welcome).
- [Suit gallery](http://127.0.0.1:5180/demo/wall?event=suit-dress).
- [Suit venue preview](http://127.0.0.1:5180/demo/slideshow?event=suit-dress&preview=1).
- [Chinese context](http://127.0.0.1:5180/demo?event=chinese&welcome) · [Indian context](http://127.0.0.1:5180/demo?event=indian&welcome).

## Step 1 handoff

The demo/catalog/navigation prerequisite is complete. Step 2 was subsequently explicitly requested; its results follow. Current prices remain until Step 3 changes public sales, actual offers and historical compatibility together.

## Step 2 — completed locally: homepage composition and product demonstrations

Implemented locally on 14 November 2026. Verification results and evidence are recorded below; Step 3 has not started.

### Implemented scope

- Replaced repeated tutorial/gallery/venue sections and the simulated activity ticker with one sequence: original envelope hero → three guest steps → phone/venue showcase → six formats → couple controls/QR → curated wedding photographs → unchanged pricing → six FAQs/final actions.
- Kept the Suit + Dress hero and original seal/flap/card/photo choreography. Shortened the supporting copy, retained primary creation/secondary demo actions and quiet current pricing. The hero has responsive image dimensions and high fetch priority.
- Added a recognizable phone and wider 16:9 desktop venue illustration. Phone layouts use keyboard-accessible tabs with one active panel. Large text and phone screens grow to fit captions rather than clipping to a fixed ratio.
- Manual gallery arrows/counter, keyboard and swipe open the shared full viewer with Escape/focus return. The first caption is short and complete; long samples are explicitly labelled excerpts with full text available. Concise image descriptions replace caption-as-alt on marketing cards only. Captions and senders appear once per surface.
- Venue playback requires Play, offers Pause, and stops when hidden, offscreen, covered by the viewer or replaced during language navigation. It retains its selected memory, layout, timing and disclosure state without silently resuming. Single photo, tilted photo table and regular gallery grid look different; their 5/7/10/15-second choices affect only this illustration.
- Added six canonical format tabs. Photo retains local Polaroid/theme/maroon frame choices. Strip uses the existing `strip()` compositor and real `3v`/`strip-cream` geometry, cached and guarded against superseded renders; it is marked already composed to avoid a second frame. Wishes use the shared card. Boomerang/video/voice have honest missing-recording guidance and new-tab demo capture links; no media permissions are requested here.
- Added three concise couple benefits and a generated QR for the exact populated Suit demo. The editorial section uses six distinct supplied photographs, inclusive wedding wording and truthful pending Chinese/Indian-photo messaging.
- Updated section tracking and preserved `#wall`/`#tv` as aliases selecting the correct showcase panel, including direct links, same-page navigation and browser Back. Language changes preserve preview selection/settings and reading position; A+ uses the existing preference.
- Kept package definitions, prices, API offers, manual activation, privacy/legal routes and customer entitlements unchanged. No submission or successful-send helper is called by a marketing illustration.

### Replacement photo roles

The original `site-photos.json` manifest and exact swap remain unchanged. Removed duplicate sections do not require every old slot to remain on the homepage; their approved images remain available in the demo.

| New surface | Preserved slot / pack |
| --- | --- |
| Hero | `hands-stage` / Suit + Dress |
| Manual phone and venue | `cake`, `bw-steps` / Suit; `sofa-kiss` / Baju Melayu |
| Format photo | `print` / Suit |
| Real strip composition | `strip1`, `strip3`, `letter` / Suit |
| Editorial lead and details | `hands-stage`, `bw-steps`, `cake` / Suit |
| Opposite editorial positions | `park-sitting`, `sofa-kiss`, `standing` / Baju Melayu |

The old Suit `pelamin-wide` role is represented by Suit `cake` in the curated section; the old Baju `hands-close` role by Baju `standing`, avoiding duplicate underlying photographs. Other retired tutorial/QR/final-photo slots retain their manifest mapping and demo availability. No source photos were removed or replaced with generated people.

### Verification and boundaries

| Check | Result |
| --- | --- |
| `npm --prefix api test` | **737 passed, 55 files**, including four new homepage logic/copy regressions |
| API typecheck | Passed |
| Scoped foundation CSS tests | **4 passed**, including the new stylesheet; no protected animation selectors/reset leakage |
| Exact responsive-photo mapping/hash test | **1 passed** |
| Existing real-image browser check | **4 cases**, all **34 responsive WebP responses** verified |
| `npm run build:edge` and `npm run build` | Passed; existing Firebase chunk-size warning remains |
| New homepage browser integration | **6 groups**, **16 configurations** across 390/1440 px, BM/EN, normal/A+/200% CSS text, normal/reduced motion, plus 320 px smoke |
| Connected existing marketing/buying fixture regression | **4 groups, 48 layout states** |
| Existing skip/sign-in/error-state regression | **5 groups** |
| Existing guest submission fixture regression | **12 ceremony cases, 7 recovery journeys, 16 review layouts** |
| Protected-animation comparison | **88 selector/case measurements**, no unexpected differences; state sequences/helper timings unchanged |
| Built local public browser | **3 groups**: homepage/viewer, pricing/full legal pages, unavailable review routes |
| Production asset scan | **159 files**, no review/fixture/archive violations |
| Stable source comparison | Nine original animation/style/photo/pricing/backend-source hashes unchanged |
| `git diff --check` | Passed |

Screenshots were inspected, not only console output. That review caught a phone caption/photo collision and led to intrinsic phone/large-text screen sizing; the browser check now verifies the actual cards and caption fit inside the stage without overlap. Other initial failures exposed an alias/Back restoration issue and a 200% hero-word overflow; both were repaired and the complete matrix rerun. The existing image script was updated to load lazy images before awaiting their decode.

The shorter desktop hero changes its panel height from about 832 to 730 px in the 844 px-high animation fixture. Ten expected absolute height/centred-position differences are recorded separately. Envelope sizes, transforms, centre-relative positions (0.02 px browser rounding tolerance), state order and helper timings match. Guest and postcard measurements remain unchanged. This is preserved choreography within the new composition, not a claim of identical full-page geometry.

New homepage checks use actual supplied local WebPs and compositor output with isolated browser storage, zero real API calls and zero camera/microphone requests. Connected auth/payment and guest receipt scenarios use explicitly isolated fixtures. API tests use the existing isolated Worker test environment. No new running-backend integration, live Firebase/auth/payment/email/WhatsApp, customer data change, physical camera/audio/venue/printer or screen-reader certification is claimed. A+/200% CSS text is not full browser zoom verification. Approved playable sample recordings remain unavailable; the UI says so. No performance/conversion score is claimed.

Compact evidence is in [Step 2 evidence](marketing-refresh/step-02/); full outputs are under `/private/tmp/warkah-marketing-refresh-02` and `/private/tmp/warkah-foundation/marketing-refresh-02-after`. Reproduction uses the same Playwright/Chromium environment variables as Step 1, with `check-marketing-refresh-home.mjs`, `check-marketing.mjs`, `check-marketing-states.mjs`, `check-marketing-photos.mjs`, `check-submission.mjs`, `check-production-browser.mjs` and `compare-marketing-refresh-home-animations.mjs`. All review artifacts remain outside shipped public assets.

### Preview and next dependency

- [Homepage](http://127.0.0.1:5180/) · [Manual phone showcase](http://127.0.0.1:5180/#wall) · [Venue showcase](http://127.0.0.1:5180/#tv) · [Six formats](http://127.0.0.1:5180/#formats).
- [Suit demo](http://127.0.0.1:5180/demo?event=suit-dress&welcome) · [Baju Melayu demo](http://127.0.0.1:5180/demo?event=baju-melayu-dress&welcome).

Step 2 retained the previous sales model pending an explicit Step 3 request. Step 3 was subsequently requested and is recorded below. No commit, push, merge or deployment was performed.

## Step 3 — completed locally: two-plan sales model

14 November 2026. The new-sales model and its connected screens now agree. No data migration, customer write, production-role change, commit or deployment was performed.

### Central contract and history

| ID | Display | New sales | Payable / reference | Events | Total memories per event | Days after event |
| --- | --- | --- | --- | --- | --- | --- |
| `preview` | Percuma | Free creation | RM0 / none | 1 | 3 | 3 |
| `foto` | Warkah Premium | Available | RM79 / RM99 | 1 | No package cap | 14 |
| `penuh` | Warkah Dua Majlis | Retired | Historical RM149; recorded order amounts retained | 2 | No package cap | 14 per event |

- Added `availableForSale` and separate `compareAtPriceSen` to shared definitions. Premium `priceSen` remains **7900**; reference metadata is **9900**. `listPriceSen` remains the actual package price, **7900**, and is never the reference price.
- Public pricing is filtered from those definitions; a separate complete catalog supplies historical account presentation. Package IDs, rank, SKU decoding, existing entitlement fields and media restrictions remain intact.
- New quote/offer creation, checkout (including the checkout service's own guard) and staff manual grants reject `penuh` with `not_for_sale`. Premium and historical two-event accounts have no further upgrade offers. Ordinary ownership/auth checks and grant amount/note/audit/concurrency handling remain active.
- Trusted fulfillment intentionally does **not** apply the new-sales filter to stored orders. Verified provider amount/currency must match the recorded order. Historical RM149 and RM70-difference pending orders remain processable; new retired requests cannot expire or replace them. Existing pending-checkout validity, duplicate handling, refunds/review and higher-package protection remain unchanged.
- Historical `penuh` entitlements retain two events, per-event access, private/native memories and manually closed uploads. No record rewrite or downgrade occurs. An upgrade does not restore deleted/purged data.

### Connected presentation

- Homepage and `/harga` show Free/Premium cards, RM0 versus RM79 payable and a struck, labelled RM99 reference. Event-count selectors, new-sales RM149 cards, RM70 examples and the two-paid-package claim are removed. Comparison rows and shared features cover the two current plans; the device-local demo is explained separately.
- Upgrade screens preserve actual API amounts, selected-event navigation, manual WhatsApp/bank-transfer steps, copy fallback and authoritative order status. The exact generated message names **Warkah Premium (RM79)**; RM99 never enters its payable message. Existing Premium and legacy accounts show their current status without a lower-plan or repurchase CTA.
- Staff receives the filtered authoritative offers and retains named confirmation, actual received amount, note, retry and audit behavior. Terms/BM/EN copy describe current sales and explicitly protect historical purchases. Full privacy/legal content remains present.
- Studio uses the same availability predicate in its UI, payload validation and Firebase adapter. New Studio events offer only the paid Premium product; no unenforced free product is added. Existing legacy packages remain editable without downgrading `penuh`; custom access days change only through the explicit default control or direct editing. Existing Firebase administrative permissions are unchanged: this is an application/adapter policy, not a new Firestore rule rollout or restriction on trusted out-of-app administrators.
- Browser review exposed large-text overflow in the Studio approval dropdown and public FAQ; their scoped grids/controls now wrap. These fixes do not touch protected animation geometry.

### Exact validation

| Check | Result |
| --- | --- |
| Full API suite, `npm --prefix api test` | **744 passed / 56 files** |
| Focused two-plan cases | **7 tests**, including 2 historical recorded-amount cases, direct retired checkout/staff rejection, audited concurrent activation, exact WhatsApp amount, and existing two-event/private-memory preservation |
| API typecheck | Passed |
| Standard and API-target builds | Both passed; existing Firebase chunk-size warning remains |
| Scoped CSS / exact photo manifest tests | **4 + 1 passed** |
| New sales browser regression | **4 groups / 16 public layouts**, including expanded comparisons and A+/200% CSS text |
| Existing connected marketing/buying browser | **4 groups / 48 layout states** |
| Staff and legacy Studio browser | **3 groups / 32 layout states** |
| Protected animation comparison | **88 measurements**, zero unexpected differences; Step 2's ten expected shorter-hero/centred-position adjustments remain recorded |
| Six-type submission browser | **12 ceremony cases / 7 recovery journeys / 16 review layouts** |
| Built public browser / production scan | **3 groups passed / 159 files**, no forbidden review artifacts |
| `git diff --check` | Passed |

The first new legacy-preservation assertion used a nonexistent stored expiry column; it was corrected to the real event fields (expiry remains derived), then the full suite passed. Browser checks also prompted the wrapping repairs above; final results are reruns on the repaired code. Studio geometry measurements settle finite animations before assessing layout.

API tests exercise actual SQL, sessions, ownership and concurrency in the isolated Cloudflare test environment, with test email/payment providers. Browser auth/payment/staff and Firebase flows use isolated fixtures/adapter stand-ins; mocked OTP requests/errors are not real inbox delivery or an authentication bypass. No standalone running-backend browser integration, live Firebase, real funds/WhatsApp sending or physical-device verification is claimed. CSS 200% text checks are not browser zoom or screen-reader certification. Existing protected real helpers and actual supplied images are used where indicated.

### Evidence, previews and next dependency

- Compact [Step 3 evidence](marketing-refresh/step-03/) records exact results, fixture boundaries and reviewed phone/desktop pricing captures. Full outputs: `/private/tmp/warkah-marketing-refresh-03`; protected helper captures: `/private/tmp/warkah-foundation/marketing-refresh-03-after`.
- Reproduce using the existing Playwright/Chromium environment variables with `check-two-plan-sales.mjs`, `check-marketing.mjs`, `check-staff-studio.mjs`, `check-submission.mjs` and `check-production-browser.mjs`. The animation comparator accepts `MARKETING_ANIMATION_AFTER` and `MARKETING_ANIMATION_OUT` for the Step 3 paths above. Review assets remain outside shipped public assets.
- [Homepage](http://127.0.0.1:5180/) · [Pricing](http://127.0.0.1:5180/harga) · [Sign in](http://127.0.0.1:5180/app?intent=signin) · [Terms](http://127.0.0.1:5180/terma).
- [Account](http://127.0.0.1:5180/app) · [Staff activation](http://127.0.0.1:5180/app/admin) · [Legacy Studio](http://127.0.0.1:5180/studio) retain real authorization requirements; these links do not grant access or inject fixture accounts.

Step 3 handed motion polish and final acceptance to the explicitly requested Step 4 below. Unavailable playable examples and physical/live-service checks remain explicit limitations.

## Step 4 — completed locally: motion, integration and acceptance

14 November 2026. Final report: [marketing refresh acceptance](marketing-refresh-acceptance.md). Compact evidence: [Step 4](marketing-refresh/step-04/README.md). No commit, push, merge, deployment, customer-data change or production-role change.

### Implemented scope

- Added a native, session-only motion controller: 280 ms once-only section reveals and 180 ms user-triggered manual/gallery-to-screen/tab/format transitions. Content remains readable before observation and without animation support. Existing reduced-motion preferences are reused; interrupted/disposed/hidden work is cancelled. Marketing never invokes successful-send helpers or requests media permission.
- Retained useful selection/layout/timing state, reserved mobile preview space without clipping long captions, and reset the reservation for viewport/text changes. Semantic section restoration keeps language changes from losing the reading position. Pricing cards have consistent in-flow badges and aligned actions; the nested FAQ fade no longer competes with its section reveal.
- Preserved the original hero choreography, guest openings, postcard helpers, dynamic themes and exact swapped photo manifest. No new sample recordings were invented; unavailable recordings/cultural photography remain honestly explained.
- Audited current two-plan presentation, backend selling guards, historical fulfillment/two-event compatibility, real activation/WhatsApp/legal amounts, demo pack migration/isolation, media/privacy/recovery and ownership boundaries using the existing regression suites.
- Added an output-only asset policy and tests. Builds omit 34 stale marketing crops and six reference READMEs while keeping their source copies and all declared photos/fonts/licences. Built media checks require MIME, WebP bytes and browser decode; a missing image's SPA fallback cannot pass.
- Updated stale browser fixtures/selectors to the actual new layout and offers. New fixture weddings are correctly free; legacy accounts retain their higher entitlements. Staff race tests retain concurrency assertions with only the actual available offer. No production adapter behaviour was replaced by fixture logic.

### Final validation

| Check | Result |
| --- | --- |
| `npm --prefix api test` | **748 passed / 57 files**, including four new motion lifecycle regressions |
| API typecheck | Passed |
| `npm run test:foundation` | **4 passed** |
| Photo mapping/hash and output-policy Node tests | **2 passed** |
| `npm run build` / `npm run build:edge` | Both passed; existing Firebase chunk advisory remains |
| Complete existing browser fixture regression runner | **24 scripts passed**: owner/dashboard/card/capture/strip/submission/guest/venue/marketing/staff/lifecycle |
| Homepage and demo browser | **6 / 7 groups**; **16 / 32 layouts**, plus narrow 320 px smoke checks |
| Current two-plan browser | **4 groups / 16 public layouts**, with connected buying/staff coverage in the complete runner |
| New motion / existing interaction browser | **4 / 5 groups**; actual WAAPI/WebAudio/IndexedDB where stated |
| Protected before/after references | **88 measurements**; internal geometry, state order and timings match; 20 recorded absolute positions reflect a uniform 1 px marketing-panel translation |
| Submission fixture matrix | **12 ceremony cases / 7 recovery journeys / 16 review layouts** |
| Actual isolated local-backend acceptance | **3 groups**; actual OTP/admin audit/role refusal and HTTP-201-before-pending-wish ceremony |
| Built browser / image responses | **3 groups / 62 actual WebPs**, all decoded; missing SPA asset correctly rejected |
| Production output scan | **119 files**, no forbidden reference/prototype/fixture/source-photo/metadata artifacts |
| `git diff --check` | Passed |

Phone/desktop screenshots were inspected for composition, crop, readable dark captions and pricing alignment. The first transition check caught a real long-caption-to-TV height collapse; the implementation now preserves the occupied stage and the assertion passes without relaxing it. Before/after measurements separately record the outer marketing origin's 1 px movement rather than mislabelling full-page geometry as identical. New API/pricing/receipt assertions remain in place.

One local 390 px reduced-motion built-site profile recorded non-input shift sum **0.0452** and **17–66 ms** selected-format control responses. This is a local, warm-file, headless measurement with external fonts blocked, not a field performance score or strip-encoding benchmark.

### Verification boundaries and handoff

- Layout, real local photos, compositor/WAAPI/WebAudio and demo persistence use Chromium and actual isolated browser storage. Camera/recorder and connected auth/payment/Firebase scenarios in the 24-script runner use explicit fixtures/synthetic devices. No mobile hardware certification is claimed.
- The separate local-backend test uses the guarded temporary Worker/D1/R2 instance on 8791 through Vite 5187, fake email and unique synthetic records. A TEST ONLY RM0 manual grant is audited, its temporary synthetic role is restored, and an anonymous pending wish obtains a real HTTP 201 before one stamp/drop. No normal customer database or real funds are used. No migration was applied to the separate normal 8787 database.
- Physical iOS/Android media/audio/export, venue/projector/printer/QR scans, screen readers, live Firebase/Google/mail/WhatsApp/payment services and production cleanup remain unverified. A+/200% CSS text is not browser zoom certification.
- Optional approved voice/video/boomerang recordings and future Chinese/Indian customer photography remain follow-ups, with truthful UI fallbacks. General-host/programme schemas, durable cross-device drafts and framed clip export remain out of scope.

Reproduce using the existing Playwright/Chromium environment variables and `check-redesign-acceptance.mjs fixtures`, `check-marketing-refresh-home.mjs`, `check-demo-readiness.mjs`, `check-two-plan-sales.mjs`, `check-marketing-motion.mjs`, `check-acceptance-interactions.mjs`, `check-marketing-built-media.mjs`, `check-production-browser.mjs` and `check-production-assets.mjs`. Step 4 output variables and evidence paths are documented in its README. All artifacts stay outside shipped public assets.

Local previews: [Homepage](http://127.0.0.1:5180/) · [Pricing](http://127.0.0.1:5180/harga) · [Phone/venue](http://127.0.0.1:5180/#wall) · [Suit demo](http://127.0.0.1:5180/demo?event=suit-dress&welcome) · [Baju Melayu demo](http://127.0.0.1:5180/demo?event=baju-melayu-dress&welcome) · [Built preview](http://127.0.0.1:5188/).

**All four requested marketing steps are complete locally within the stated verification boundaries.** There is no automatic next implementation step. Future asset additions and physical/live-service acceptance need their own scoped work; nothing was committed or deployed.

### Follow-up — editorial photo labels

At the user's request, removed per-photo outfit captions and the two-celebration comparison from the homepage editorial section. Both photo packs and their order remain intact; BM/EN headings now focus on meaningful celebration memories. Existing accessible image descriptions and full viewer remain. The cultural atmosphere toggle was initially deferred, then implemented on the explicit request below. Validation: API-target production build passed (existing chunk advisory); actual local Chromium checks passed at 390/1440 px in BM/EN, confirming six images, no outfit captions, no horizontal overflow and viewer Escape/focus return. Earlier Step 4 screenshots remain historical evidence of that acceptance point. Local only; no commit or deployment.

### Follow-up — cultural atmosphere and event selector

Implemented Melayu/Cina/India tabs and independent event-type choices in the editorial section. Cream-based sage, red/gold and plum/gold treatments use locally drawn leaf, fan and geometric floral motifs. Event choices adjust soft/festive/engagement treatments; these are explicitly optional atmosphere illustrations, not claims that all families share one tradition. They neither update actual event settings nor add product schemas.

Malay retains the six real supplied images in their original swapped order, with no outfit captions. Chinese/Indian illustrations contain no substitute Malay photos or fake recordings; they show clear pending-photography guidance and new-tab links to the matching supported demo context. Session-only choices survive BM/EN rerenders independently for each culture. Native 180 ms user-triggered motion uses the existing reduced-motion/cancellation helper, with no autoplay, sound, successful-send ceremony or permissions request.

Validation: two presentation-state tests and four existing foundation CSS tests passed; API-target production build passed with the existing chunk advisory. The dedicated actual-browser check passed six width/motion configurations (320/390/1440 px, normal/reduced), all three cultures and their event choices, keyboard navigation, BM/EN state retention, 200% text/label wrapping, exact photo-order restoration and viewer Escape/focus return. Zero API calls, media-permission requests or successful-send overlays. Evidence: `/private/tmp/warkah-marketing-cultures`; script: `scripts/check-marketing-cultures.mjs`. No customer writes, commit or deployment.

### Follow-up — final cultural-showcase handoff integrated

Completed locally on 14 November 2026. Replaced only `#weddings` with the supplied final eight-state design and its actual 108 layered SVGs. The delivered cream/gold Malay composition supersedes the provisional brick-red artwork; Chinese and Indian illustrations retain accurate pending-photography states. Existing approved photo order, shared viewer/swipe/captions, demo targets, session choices, BM/EN/A+ and protected animations remain.

The standalone component was adapted for namespace isolation, the app's fonts/stored motion preference, state retention through real homepage remounts, focus, single active responsive artwork loading, bounded entry observation, teardown and truthful empty/failure states. No framework, backend/schema/customer-setting or sales-model changes. Source ZIPs were read-only; review/prototype files are excluded from the production build.

Validation: **7 Node tests**, **4 foundation tests**, both builds, **48 cultural layout cases**, **8 normal-motion states**, **16 built-state cases** with **114 decoded responses / 108 SVGs**, existing **16 homepage configurations**, **12 submission ceremonies / 7 recovery journeys / 16 review layouts**, and **88 protected measurements with zero differences**. Production scan: **227 files**, no forbidden review/prototype/source-photo artifacts. Existing Vite chunk advisory remains. An independent removal of the guest OS-dark override from `src/style.css` was preserved; all remaining stylesheet rules and protected helpers are checked separately. No new API integration or hardware certification is claimed.

See [implementation report](cultural-showcase-implementation.md) and [reviewed evidence](ui-review/cultural-showcase-integrated-2026-11-14/README.md). [Local preview](http://127.0.0.1:5180/#weddings). No commit, push, merge or deployment; no automatic next redesign.

### Follow-up — wedding photo quality

Corrected the 800 px portrait ceiling, aggressive thumbnail compression and the full viewer's incorrect 320 px responsive size. Three existing approved suit frames now regenerate directly from their matching 6240×4160 / 4160×6240 photographer JPEGs, pinned by member hashes, with variants up to 1920×2880. Baju Melayu retains the highest available supplied source resolution. Crop shapes, actual photographs, pack roles, captions and viewer behaviour remain intact. No AI enhancement or unrelated photograph substitution.

Final validation: **5 photo/state/asset Node tests**, **4 foundation tests**, both builds, **36 compiled density/photo cases**, **94 decoded built WebPs**, existing **16 homepage configurations**, production asset scan and diff checks passed. Prior review captures remain historical; current photos appear in the running app. See [photo quality report](photo-quality-review.md). Local only; no deployment or customer-data write.
