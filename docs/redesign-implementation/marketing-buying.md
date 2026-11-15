# Step 10 — Marketing and buying

Implemented locally on 10 November 2026 using Stage 4 homepage, pricing, upgrade, final sign-in, payment/legal and motion references. The original ZIP is unchanged. Step 11 has not started.

## Implemented scope

- The homepage uses the established cream-white/maroon composition, shared display typography, clearer free/demo descriptions, wedding-specific cultural examples and FAQ. Existing QR specimens, hanging memories, simulated venue arrivals, setup guidance and demo entry remain.
- The original marketing envelope implementation remains in `home-v2.js`: seal split, flap, rising card, expanding photo, 0/420/950/1500/2300 ms sequence, 2600 ms auto-start, drag/keyboard activation and reduced-motion alternative. Skip now also works during opening; the existing hint remains interactive during that interval. Guest envelope helpers and receipt ceremony helpers were not changed in this step.
- How-it-works reuses the illustrated phone in four manual keyboard tabs. It no longer advances from page scrolling. Previous/Next, explicit frame buttons and an illustration pause control make the interaction discoverable. The activity ticker has a pause control. The existing footer preference is reused; no competing motion/storage state was introduced.
- A marketing-only shared-card example puts manual guest browsing beside a separately started venue demonstration, with three layouts, real 5/7/10/15-second options and pause. It stops scheduling while out of view or the document is hidden. It writes no memories, reactions, receipts or event settings. The shared manual viewer provides full captions and focus return. These demonstration intervals are not a change to Step 9's actual venue caption/clip dwell rules.
- Samples remain labelled. Photos come from the existing approved site-photo resolver. Wishes are authored examples. Existing static audio/video illustrations are explicitly labelled unavailable for playback. No synthetic clip or test-tone assets from the redesign ZIP were added to production. Demo links open another tab and explain browser-only storage.
- Pricing presents the real free package alongside the two paid options. Event count recommends a paid plan without altering price or features. Free remains three total memories and three days; paid remains one/two events and fourteen days per event, with no package memory cap. Shared package definitions still supply these facts. Comparison, FAQ search/filter, payment illustration, WhatsApp contact and creation navigation remain.
- Upgrade and payment screens now use the owner shell. Authorized event context is read through the existing wedding list when available; billing stays usable if that optional list fails. The selected owned event is used for the existing WhatsApp message and return link. Current/lower unavailable plans have reasons, and the comparison shows changed values rather than repeated identical features.
- `billingPlan()` maps actual API entitlement/offer terms into presentation while preserving explicit null caps and overrides, with shared definitions for missing legacy fields. Personalized amounts and available offers still come from the API. `upgradeRequestMessage()` is unchanged: the displayed read-only BM message exactly matches the encoded WhatsApp link. Clipboard failure selects it for manual copy. The phone comes from billing, not a design fixture.
- Manual WhatsApp → bank transfer → staff activation remains the normal flow. The existing provider-enabled checkout branch remains available only when the API says online payment is configured. No new checkout, automatic manual activation or payment write was introduced.
- Payment results still trust the owned order response rather than the redirect name. Pending polling, six outcomes and error/retry routes remain. An invocation token prevents older polling/response callbacks from replacing a newer language/retry result or departed account view.
- Final Step 2 sign-in is reused with real OTP handlers, resend/error/overlap behavior and requested destinations. Header/footer sign-in links use the sign-in intent. No production code bypasses verification.
- Full BM/EN privacy and terms content, dates, contact and moderation wording remain unchanged. Only reading layout, navigation, focus and reduced-motion anchor scrolling changed.

## Validation

Passed on the final source:

- **158 tests in nine suites**: `marketing-redesign`, `pricing`, `billing-view`, `billing`, `legal`, `auth`, `owner-flow`, `account-form`, `couple-i18n`. New tests cover API override/null-cap adaptation, all real offers/amounts and exact upgrade messages, render-time feature translation, and English coverage.
- **Four foundation tests**: compiled scoped CSS, existing animation selector isolation, component compilation and font handling. The stylesheet allowlist explicitly admits the new `.wk-market` scope; protected animation selectors are still forbidden in the compiled redesign layer.
- `npm run build`, `npm run build:edge`, `npm --prefix api run typecheck` passed. The existing approximately 552 KB Firebase chunk warning remains.
- `scripts/check-marketing.mjs`: four interaction groups and **48 layout states** across six routes × phone/desktop × BM/EN × ordinary/large/200% text conditions. No page errors or horizontal overflow. Comparison-label width is checked explicitly. Manual tabs, sample/viewer focus, TV playback/pause/layout, event-count recommendation, FAQ search/filter, exact WhatsApp encoding/API phone, manual-copy fallback, highest plan and order-status outcomes passed.
- `scripts/check-marketing-states.mjs`: **five supplemental journeys** covering mid-opening Skip, real new-tab behavior, pending→paid polling using mocked transport/time, an older payment response after language change, incomplete/unavailable order links, and provider checkout refusal/re-enabled action.
- Existing `scripts/check-owner.mjs`: **60 layout states and five interaction groups**, including OTP overlap/errors/resend, authorized return destination, creation/save protections and legacy Studio sign-in handler.
- Existing submission regression: **12 ceremony cases, seven recovery/result journeys and 16 review layouts** passed. Six types in normal/reduced motion retain receipt-only ceremony, skip, photo/strip developing, no success for queued/failed work and no repeat on language restoration.
- Before/final animation comparison: **88 selector/case measurements** plus normal/reduced state sequences and helper timings. No unexpected differences. Marketing's header changed by one pixel and desktop hero height/vertical centering adapted to the new copy; those 22 positioning/height differences are recorded separately. Envelope part dimensions, transforms, clipping, guest geometry and postcard geometry remain unchanged, ignoring irrelevant color on zero-width borders.

Browser files are isolated fixtures, not customer event screenshots. They exercise production components and HTTP adapters with mocked responses. The API test suites run real local Worker/D1 route logic in the isolated test harness, not a newly exercised running backend browser session. No real email, payment, bank transfer, WhatsApp sending or package activation was performed. No customer/ordinary database was written.

## Preview and evidence

- [Homepage](http://127.0.0.1:5186/)
- [Pricing](http://127.0.0.1:5186/harga)
- [Sign in](http://127.0.0.1:5186/app?intent=signin)
- [Privacy](http://127.0.0.1:5186/privasi) · [Terms](http://127.0.0.1:5186/terma)
- [Compact screenshots and validation](http://127.0.0.1:5185/evidence/step-10/)

Upgrade is `/app/upgrade/{your-wedding-id}?event={your-owned-event-slug}` after signing in. The review IDs shown in browser evidence are fixtures and are not real local customer routes. Full screenshot matrices remain in `/private/tmp/warkah-step10/browser`, owner checks in `/private/tmp/warkah-step10/owner`, supplemental checks in `/private/tmp/warkah-step10/states`, and animation captures in `/private/tmp/warkah-foundation/step10-before` and `step10-final`. The compact planning pack includes selected screenshots to remain below the previous 30 MB upload limit.

Run the browser scripts with `WARKAH_PLAYWRIGHT_MODULE` pointing to the installed Playwright module and `WARKAH_CHROME` to a local Chromium executable. Scripts only target loopback. They block unrelated external requests and install fixtures. For the owner suite set `OWNER_OUT=/private/tmp/warkah-step10/owner` to keep output distinct.

## Limits and next step

Physical iOS/Android, Safari, touch/tilt, screen readers, live Firebase, actual inbox delivery, WhatsApp handoff and provider/bank processing are unverified. Some retained Jost/Cormorant consumers can use fallbacks when external font requests are blocked. Existing media formats and shared cards retain their earlier device/codec limitations. No synthetic marketing playback is advertised as a real clip. No broad general-host/product schema was added.

The ordinary local API database still needs Step 4 migration 0014 before new API uploads; only the isolated test database has that migration. Step 10 added no schema/migration or data rewrite.

Next is **Step 11, not started**, using `prompts/11-staff-studio.md`. Read this handoff and existing owner/dashboard/settings contracts before staff/Studio work. No commit, push, merge, deployment or archive publication occurred.
