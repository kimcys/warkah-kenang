# Step 07 — Review, real receipts and device recovery

Implemented locally on 10 November 2026. S9 review/results, S10 results/device and S11 state handoff are visual references; existing services and receipts remain authoritative. Step 8 has not started.

## Implemented experience

- A shared review for photo, strip, boomerang, video, wishes and voice uses the Step 4 MemoryCard. Photo/strip editors hand their actual final file to review; real audio/video remain playable. Name, optional caption/message (400), separate approximate subtitles/transcript (600), frame, wish paper and supported privacy survive ordinary language, preview, Back and retake navigation. Caption content is never translated. Existing wish/voice limits remain.
- Name-on-photo changes prepare a new composited still with latest-only completion and an explicit failure/retry state. Shared cards do not add a second frame to composited stills. Immutable historical custom PNG metadata never falls back to a different, newer overlay. Original files and Story/reel behavior remain; CSS framing is not a framed-video export.
- Results distinguish real pending, published, hidden/rejected, private, closed and device-only demo receipts from queued, permanent failure, expiry and unpersisted work. A lost response is explicitly uncertain. No percentage or publication is invented. Recovery explains the 24-hour retry stop, storage location, manual retry, actual automatic retry behavior and explicit discard. Retry expiry does not automatically delete the retained file.
- Queue/result actions can **edit as a new memory** after confirmation. A fresh submission ID preserves the original immutable queued/received snapshot and makes the capacity consequence clear. A received or composited copy cannot recreate missing raw camera/strip sources; it offers the available file and fields rather than pretending to restore them.
- Six memory types retain the original receipt-driven postcard flip, DIHANTAR stamp and Peti kenangan drop. Photos/strips retain their developing DOM and sequence. The helper runs only for a valid confirmed receipt, once per submission in the page session; language/result restoration cannot resend or replay it. Skip works by keyboard, route cleanup cancels the overlay, and reduced motion bypasses it. Queued, failed or unpersisted work receives no successful-send ceremony.
- API/demo voice and video have capability-aware private controls. Firebase's existing adapter refuses unsupported private writes instead of dropping the flag; its UI explains public approval and offers no private toggle. Selecting private requires its own matching consent and does not reuse public consent. Existing public `2026-10:tick` remains; private voice/video use the backend-compatible `2026-11:tick` record. No Firebase privacy-rules extension is claimed.

## Reliability and scope

`submission-contract.js` centralizes immutable snapshots, intentional-copy identity, receipt validity/copy, privacy capability and ceremony claiming. Outbox transport/locks are event-scoped and serialize manual/automatic retries. Payloads are captured synchronously before transport and survive failed persistence in memory without accepting edits under the same ID. The backend's existing idempotency/capacity/ownership/moderation rules remain unchanged.

Confirmed receipts are retained in memory if writing the durable receipt fails. Results/recovery then warn that the receipt was not saved and avoid another transport during that visit. This is not cross-reload receipt durability: a persisted queue can retry its original ID after reload, relying on backend duplicate protection. If browser persistence fails entirely, keep the page open or download the available file; no local-save claim is made. Camera/editor drafts remain page-session memory; only successfully persisted outbox/demo data is durable on this browser.

Setup-test identity survives queuing/copies/retries. A confirmed backend receipt records receipt identity; queued work and seeded samples do not complete the setup checklist. Existing caption checks/fingerprints and QR/screen acknowledgements remain.

No Step 7 database migration or backend rule change. Step 4 migration **0014 is still applied only to the isolated temporary DB**, not the ordinary local/customer DB. New API submissions on the ordinary local database require deliberate application of that earlier migration. Demo preview works independently.

Both protected animation implementation families and the original ZIP are unchanged. No commit, push, merge, deployment or customer-data mutation.

## Validation

- **254 tests in 18 relevant suites passed**, including storage failures, immutable captions/metadata/IDs, receipt-write failure, event-scoped transport, manual/auto overlap, lost response and duplicate capacity, permanent errors/expiry, privacy/approval, setup identity, adapters, consent, frame history, strip/capture and translations. A sandboxed test attempt could not bind Cloudflare's loopback worker; the same tests passed with the required local execution permission.
- **Four foundation tests**, both production builds and API typecheck passed. The existing Firebase vendor chunk warning remains.
- **12 receipt/ceremony cases:** six types × normal/reduced motion, actual file payloads, private API forms, keyboard skip, photo/strip developing and language restoration without another send or ceremony.
- **Seven result/recovery journeys:** queue, unavailable storage, permanent closed-event error, lost response with original-ID retry, published, rejected and closed receipts. Intentional new-copy editing preserves the queued original.
- **16 review layout states:** 390/1440 px, BM/EN, normal/200% plus A+, normal/reduced motion, six types and long native-script captions. Phone headings occupy their own row. Fixture checks found no page overflow or script errors.
- **Four additional journeys:** actual isolated demo persistence/new IDs/no API writes; actual Chromium synthetic-microphone recording with Back/private-consent preservation; legacy Firebase capability stand-in; confirmed receipt storage failure and recovery navigation without duplicate transport.
- **Three running isolated Worker/D1/R2 journeys:** actual OTP session and new synthetic event; private video accepted before simulated lost response, original-ID retry using one slot and guest media denied; pending setup photo receipt; public written wish under canonical `text` approval while older pending/private memories stay excluded. The successful run creates three synthetic memories; one earlier exploratory run left one additional synthetic private-memory fixture. No customer records or real inbox delivery.
- The updated existing strip-editor integration passed its **16 layouts**, source editing/failure/retry and one-strip send checks. Foundation's **16 browser states and five receipt scenarios** passed. **All 36 protected-animation measurement groups matched** the four baseline viewport/motion cases, normalizing only non-painted zero-width border color.

Main browser receipts/events are intercepted fixtures with actual JPEG files and test-only recorded media, not running-backend proof. The separate backend script uses real local routes/DB/R2; only its lost response is simulated. Synthetic camera/microphone APIs are real Chromium media APIs, not physical hardware. Physical iOS/Android, screen readers, real hardware permissions and a live/emulated Firebase backend remain unverified. No prototype images, test tone, auth bypass or fake QR entered production.

## Preview and reproduction

- [Guest demo](http://127.0.0.1:5186/demo/create): choose a type, then review before sending. Demo submissions remain on this device.
- [Screenshot/results gallery](http://127.0.0.1:5185/evidence/step-07/).
- [Planning reader](http://127.0.0.1:5185/#doc-submission).

Use the Playwright/Chromium environment variables documented in `foundation.md`. Browser scripts require the existing local Vite preview and isolated reference fixtures; backend checks additionally require the separate migrated temporary Worker/D1/R2 service, never a production endpoint.

```sh
node scripts/check-submission.mjs
node scripts/check-submission-extra.mjs
node scripts/check-submission-backend.mjs
node scripts/check-strip-editor.mjs
npm run check:foundation
npm --prefix api test -- test/submission.test.ts test/outbox.test.ts test/memory-presentation.test.ts test/capture.test.ts test/strip-editor.test.ts test/couple-i18n.test.ts test/router-store.test.ts test/consent.test.ts test/consent-record.test.ts test/setup-progress.test.ts test/memories.test.ts test/duplicates.test.ts test/free-plan.test.ts test/api-store.test.ts test/frames.test.ts test/strip-layouts.test.ts test/schema.test.ts test/overlay.test.ts
npm run test:foundation
npm run build
npm run build:edge
npm --prefix api run typecheck
```

Next: `prompts/08-guest-browsing.md`. Reuse this review/receipt/card/recovery contract; preserve real access rules, own-receipt limitations and both original envelope variants. Do not reopen expired server access or turn local receipt data into a public gallery. Step 8 and later stages have not started.
