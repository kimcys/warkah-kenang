# Step 03 — Dashboard settings, review and readiness

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S3 complete dashboard, S3 settings/state boards.

Implement the six dashboard sections with Settings first. Preserve all approval, uploads, frames/order, 11 strip papers, PNG upload/replace/remove/guide, thank-you, all venue controls/music, couple-photo, review, quiz and download actions. The demo must show the complete frame and venue settings while remaining device-local.

Restore the design's intended autosave for frame/screen/thank-you controls using an event-scoped serialized controller. Keep saved versus attempted values explicit, prevent stale acknowledgements/overlapping patches, avoid writes on mount and offer retry without losing another successful field. Keep Quiz's existing explicit Save and editor workflows unless intentionally changed. Canonical approval values are off/text/all; new settings never approve an existing queue or make private media public.

Wire real counts, individual/bulk approval/rejection/hiding, private states, detail comments/reactions, shortcuts/stack mode and permanent memory deletion confirmation. Preserve supported undo semantics without claiming delete undo.

Readiness must continue using real fingerprints, confirmed test receipt/caption, explicit QR saved/scanned acknowledgements and optional TV started/reviewed checks. Never let prototype ticks or seeded demo content complete the checklist. Retain every setting and explain its audience and save behaviour.

Primary code to inspect: src/screens/admin.js; src/lib/approval-setting.js; settings-editor.js; setup-checklist.js; setup-progress.js; review.js; events.js; events/demo.json; API settings/moderation adapters.

Validation: Approval and save race/failure tests, pending counts, existing settings, free cap and demo isolation; setup-progress/review tests; browser all expanded settings, phone/desktop and protected guest/submission previews.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
