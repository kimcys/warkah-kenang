# Step 12 — Complete integration, regression and handoff

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S6 and S11 checklists plus all accepted boards.

Audit every redesigned route/control against board-map.md, the existing feature inventory, study.md and the protected animation contract. Resolve missing settings, stale prototype content/links, mixed route/state IDs, unsupported privacy, lost drafts and incomplete result branches before calling the migration complete.

Run the full relevant existing API test suite, typecheck and production build; use current project scripts/configuration instead of deploying. Add only meaningful missing regression coverage. Browser-check complete guest/owner/staff journeys, existing and new events, API/Firebase/demo, BM/EN/A+/200% text, phone/desktop, keyboard and reduced motion. Distinguish fixture tests from real local-backend checks; use isolated test data and the configured local API proxy.

Demonstrate normal-motion marketing envelope, covered/uncovered guest envelope and photo/strip/wish/voice/video/boomerang postcard → DIHANTAR → Peti kenangan. Verify receipt-only triggering, photo developing, skip, sound preference, no repeated completion and no success stamp for queued/failed outcomes.

Verify private/pending/approved/hidden, free cap, expiry/activation, QR/print, originals/exports, same-ID recovery and historical frames. Report real-device camera/audio/export checks that remain unavailable; do not label browser fixtures as mobile hardware verification.

Produce a concise acceptance report and a list of deliberately deferred product features. Keep review ZIPs, canvas runtime, generator sources and test fixtures out of shipped assets. Finish with working local links. Do not commit, push, merge or deploy.

Primary code to inspect: All changed app/API/shared files; api/test; project build/typecheck scripts; browser regression cases; docs/redesign-implementation acceptance contract.

Validation: npm --prefix api test; npm --prefix api run typecheck; npm run build:edge; complete local browser integration and protected-animation matrix, with honest hardware/export limitations.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
