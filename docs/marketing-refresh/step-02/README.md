# Step 2 evidence

See the [progress log](../../marketing-refresh-progress.md) for scope, fixes, commands and verification boundaries.

- `validation.json`: exact final automated results.
- `homepage-browser.json`: actual local-image interactions and 16 layout configurations, plus narrow smoke coverage; no API calls.
- `baseline-before.json`: pre-edit homepage/price hashes, headings and exact photo mapping.
- `photo-browser.json`: four real-image cases and all 34 responsive file responses.
- `connected-browser.json`, `states-browser.json`, `submission-browser.json`: isolated auth/payment/receipt fixtures, not live service verification.
- `animation-*.json`: original state/timing/geometry comparison. Shorter desktop hero height and centred positions are recorded as expected layout adjustments; no unexpected differences.
- `production-*.json`: built local public pages and shipped-asset scan; no deployment.
- PNGs: current phone/desktop homepage and showcase captures. The fixed header is hidden in section-only captures so it does not cover their headings; full-page captures retain it.

Photos are the owner's supplied derivatives. Sample names/captions are illustrative. No approved playable recording, actual payment, live Firebase or physical-device certification is claimed. These files are review evidence outside shipped assets.
