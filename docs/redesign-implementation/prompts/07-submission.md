# Step 07 — Real submission, recovery and protected postcard ceremony

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S9 review/results; S10 results/device; S11 state handoff.

Apply the new review/result/recovery layouts to real submission and outbox logic. Keep caption message (400) distinct from subtitle text (600), retain all typed fields during preview/back/retake, and show the shared card for every visual type. Wishes/voice retain their own appropriate previews and existing limits.

Preserve the user's original postcard flip → DIHANTAR stamp → Peti kenangan drop from postmark-send.js and the photo/strip developing effect, even though the result boards omit them. Trigger once on a confirmed receipt; keep pending/private/published/rejected/closed/local-demo descriptions exact. Queued, failed or unpersisted content must not show successful-send motion or claim publication.

Drive all states from actual receipts and persisted outcomes, not the handoff's optimistic strings. A lost response can mean accepted already. Keep immutable snapshots, stable retry IDs, overlap protection, permanent-failure handling and 24-hour retry-stop semantics. Claim device saving only after persistence succeeds. Editing queued/received content into an intentional new memory requires a new draft/ID.

Use capability-aware privacy. The API supports private voice/video; Firebase's current adapter/rules do not. Do not expose a private control that silently publishes or drops its flag. Keep demo messaging device-only. Use canonical approval values off/text/all, including public written-wish-only automatic approval.

Keep setup-test identity through recovery and record completion only after confirmed receipt. Do not create/delete test memories automatically.

Primary code to inspect: src/screens/create.js; src/lib/postmark-send.js; outbox.js; upload-recovery.js; guest-errors.js; consent.js; mine.js; setup-progress.js; store adapters; API memory/idempotency routes.

Validation: Outbox storage failures/expiry/permanent errors/manual-auto overlap/lost response, caption/metadata/ID persistence, approval/private/demo isolation, setup tests; all memory types show the protected receipt ceremony correctly, plus skip/reduced-motion/queued failure cases.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
