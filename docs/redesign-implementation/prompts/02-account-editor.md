# Step 02 — Owner shell, sign-in, creation and event editing

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S1 owner shells; S2 account/editor boards; S4-D4/P4 final sign-in.

Introduce the persistent owner event shell using the existing selected-event and navigation helpers. Keep My events, editor, dashboard and tools connected; Edit details stays prominent and guest/live previews open a new tab. Retain the six canonical dashboard paths rather than adopting the prototype `/app?event={id}` route table.

Apply the final Stage 4 sign-in design to real OTP send/verify/resend/error flows, including safe return to the requested authorized screen. Use real sessions; no prototype six-digit bypass. Present creation as four concise steps while retaining validators, optional fields, capacity, custom stable slug and recovery when the wedding saves but its first event fails. After a successful event creation, route to its dashboard with useful setup guidance.

Redesign Details/Appearance/Events using existing APIs, cover crop/remove, all palettes/Royal Gold/custom-last ordering and the same upload switch. Keep guest previews functional with the original envelope opening. Optional ceremony suggestions may fill an editable event name only; do not add programme moments or a generic host schema. Keep current event links/codes immutable and preserve persisted settings and validation.

Primary code to inspect: src/screens/account.js; edit.js; cover-crop.js; src/lib/create-wizard.js; account-form.js; edit-form.js; dashboard-navigation.js; management-trail.js; themes.js; api-store.js.

Validation: Relevant auth, account-form, edit, dashboard-navigation, couple-i18n tests; actual create/edit and partial-failure navigation; phone/desktop, large text and preserved guest-preview animation.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
