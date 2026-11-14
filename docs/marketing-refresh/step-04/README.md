# Step 4 evidence

Local acceptance, 14 November 2026. See [final report](../../marketing-refresh-acceptance.md) and [progress log](../../marketing-refresh-progress.md).

- [Exact validation summary](validation.json), [24 existing fixture-script results](fixture-runs.json), [actual isolated-backend result](isolated-backend.json).
- [Homepage](homepage-browser.json), [demo migration/isolation](demo-browser.json), [two-plan sales](sales-browser.json), [motion](motion-browser.json), [clipboard/sound/viewer](interactions-browser.json), [six-type submission/recovery matrix](submission-browser.json).
- [Built public browser](production-browser.json), [62 real image responses/decodes and raw local profile](built-media.json), [production file list/scan](production-assets.json), [protected animation comparison](animation-comparison.json).
- Reviewed [phone showcase](390-en-showcase.png), [desktop showcase](1440-en-showcase.png), [BM phone pricing](390-bm-pricing.png), [EN desktop pricing](1440-en-pricing.png). These use actual supplied photos; names/captions in the marketing illustration remain labelled samples. Full page/layout and before/after protected-sequence captures remain in the temporary directories below.

Full results: `/private/tmp/warkah-marketing-refresh-04`. Protected normal/reduced before/after captures: `/private/tmp/warkah-foundation/marketing-refresh-04-before` and `marketing-refresh-04-after`. All review artifacts are outside shipped assets; the compact evidence is approximately 0.6 MB. Absolute temporary log paths in JSON are intentional reproduction pointers, not server routes.

## Reproduce

Use the existing local Vite instances: application 5180, final `dist` preview 5188; existing fixture scripts use their configured local 5186 instance. Chromium requires the project's installed Playwright module/executable paths:

```sh
export WARKAH_PLAYWRIGHT_MODULE=/Users/hakimchica/.npm/_npx/705bc6b22212b352/node_modules/playwright-core/index.mjs
export WARKAH_CHROME='/Users/hakimchica/Library/Caches/ms-playwright/chromium-1234/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing'

npm --prefix api test
npm --prefix api run typecheck
npm run test:foundation
node --test test/public-assets.test.mjs test/marketing-photos.test.mjs
npm run build
npm run build:edge

ACCEPTANCE_OUT=/private/tmp/warkah-marketing-refresh-04/regression node scripts/check-redesign-acceptance.mjs fixtures
MARKETING_OUT=/private/tmp/warkah-marketing-refresh-04/home node scripts/check-marketing-refresh-home.mjs
DEMO_OUT=/private/tmp/warkah-marketing-refresh-04/demo node scripts/check-demo-readiness.mjs
SALES_OUT=/private/tmp/warkah-marketing-refresh-04/sales node scripts/check-two-plan-sales.mjs
node scripts/check-marketing-motion.mjs
ACCEPTANCE_BASE=http://127.0.0.1:5180 ACCEPTANCE_OUT=/private/tmp/warkah-marketing-refresh-04/interactions node scripts/check-acceptance-interactions.mjs
node scripts/check-marketing-built-media.mjs
MARKETING_OUT=/private/tmp/warkah-marketing-refresh-04/production node scripts/check-production-browser.mjs
ACCEPTANCE_OUT=/private/tmp/warkah-marketing-refresh-04 node scripts/check-production-assets.mjs

MARKETING_ANIMATION_BEFORE=/private/tmp/warkah-foundation/marketing-refresh-04-before/results.json \
MARKETING_ANIMATION_AFTER=/private/tmp/warkah-foundation/marketing-refresh-04-after/results.json \
MARKETING_ANIMATION_OUT=/private/tmp/warkah-marketing-refresh-04/animation-comparison.json \
node scripts/compare-marketing-refresh-home-animations.mjs
```

The before/after capture helper was run from `/private/tmp/warkah-marketing-refresh-baseline.mjs`; it uses actual protected animation helpers with isolated event/receipt fixtures. The comparator records the 1 px outer marketing-panel translation separately while asserting internal geometry/state/timing. It does not claim identical full-page geometry.

Actual-backend acceptance is deliberately separate:

```sh
ACCEPTANCE_OUT=/private/tmp/warkah-marketing-refresh-04/backend node scripts/check-acceptance-backend.mjs
```

It requires the existing guarded temporary Worker configuration/database `warkah-ui-step02`, API 8791 and frontend 5187. Do not point it at customer state. Its hard guards, unique fake email, TEST ONLY RM0 note and role restoration are part of the test, not production authentication logic. It sends no real email or funds.

Fixture camera/recorder/transport checks are not physical-device or live-service verification. The actual IndexedDB, local files, WAAPI/WebAudio scheduling and separately identified local-backend checks should not be conflated with them. Optional real recordings/cultural photography and hardware/service limits are listed in the final report.
