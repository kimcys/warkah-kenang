# Step 06 — Non-destructive strip editor and rendering

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S8 strip editor and S11 refinements.

Implement independent Number of photos, Layout and Frame/paper controls on the Step 5 draft model. Keep all source shots, order, caption and frame choice when changing paper or layout. Increase adds empty cells; decrease explicitly selects retained photos and sets others aside with reversible removal/put-back. Add per-cell retake/replace and accessible earlier/later reorder; support undo without recreating unaffected shots.

Use the exact current STRIP_LAYOUTS and stripGeometry, including 5a/5b; do not implement the prototype's placeholder five-photo vertical layout as existing behaviour. Support one-photo strips without silently converting them to ordinary photo mode. Keep all 11 owner-enabled papers and selected-option discoverability; preserve filters and name-on-photo.

Use decoded source caches and lightweight live composition while editing. Coalesce superseded renders and commit only the latest final result, with truthful preparing/failure states. Preview crop/layout must match the exported strip. Keep a stable viewport on phones and side-by-side tools on desktop, including large text.

Keep the existing postcard/Peti kenangan and developing sequence ready to consume the final strip; do not modify its identity/timing. Preserve one strip = one submitted memory, package capacity, consent and stable submission identity.

Primary code to inspect: src/screens/create.js; src/lib/strip-layouts.js; strip-styles.js; frames.js; capture draft/controller from Step 5.

Validation: Counts 1–6, every real layout/paper, partial-capture changes, per-cell replacement/reorder/undo/set-aside, latest-render correctness and failures, single-cell strip preservation; strip-layouts/frames tests and browser phone/desktop/large text.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
