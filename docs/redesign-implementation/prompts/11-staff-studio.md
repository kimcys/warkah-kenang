# Step 11 — Staff activation and legacy Studio

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S5 repository-confirmed activation/Studio/edit boards.

Restyle staff activation and legacy Firebase Studio with their distinct data/auth paths. Upgrade availability derives from offers; it is not wall-open/payment-confirmed status. Keep actual staff amount/note confirmation, higher-package-only grant, actor/payment audit and authoritative response. Any richer search or per-event status/count fields must come from authorized real data and have focused API tests; use Unknown where cleanup state is not recorded.

Preserve Studio More actions (Standee QR, Copy link, Delete), plus Buka, Dashboard and Edit. Use a named deletion dialog and explicit Use package default without silently resetting custom Hari akses. Keep existing Studio slug non-editability and legacy full-name requirements. Do not add the prototype's free package as a Firebase product unless its capacity rules are actually enforced there.

Retain existing event/code rules and identifiers. If adopting collision checks, alias cleanup or expanded reserved names, treat them as explicit tested backend changes with backward-compatible existing records; no live data migration or role escalation. Do not claim every Studio action is audited with actor email when only activation currently records it.

Keep the API and Firebase auth/permission boundaries, actual offer prices, event-date-based expiry and the rule that upgrading does not restore purged files, deleted events or manually closed uploads. All owner/guest features and protected envelope/postcard animations remain unchanged by this stage.

Primary code to inspect: src/screens/staff.js; studio.js; src/lib/firebase-store.js; router-store.js; api/src/routes/admin.ts; api/src/lib/manual.ts; billing.ts; access.ts; shared/slugs.ts.

Validation: Staff authorization/search/offer/grant/error/concurrency tests; Studio field/menu/default/delete confirmation and unchanged-link behaviour; inspect actual versus fixture data, phone/desktop BM/EN and all animation regression links.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
