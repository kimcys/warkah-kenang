# Step 10 — Marketing, pricing and real buying flows

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S4 homepage/pricing/upgrade/sign-in/results/legal; S4-Verify motion spec.

Implement the Stage 4 visual composition around the user's existing marketing envelope animation. Preserve the actual seal split, flap, rising card and expanding photo from home-v2.js, adapting layout geometry rather than replacing it with the prototype's shorter envelope. Keep interactive how-it-works, manual captioned sample, gallery versus venue demonstration, truthful sample labels, FAQ/filtering, pause/reduced-motion and readable CTAs.

Reuse the final real sign-in component from Step 2. Keep current return destinations and manual WhatsApp/bank-transfer activation, exact upgrade-message helper, API offers/amounts and real payment result status/polling. Public prices/features come from shared packages/pricing, including free three total memories/three days and paid one/two events/14 days per event. No fake checkout, hard-coded OTPs, automatic activation or sample customer IDs.

Preserve full legal content, actual support contact and correct reject/hide/delete meaning. Use broader wedding examples as optional cultural wording; do not advertise an unbuilt general-host product. Review any provided synthetic demo clip/test-tone asset before publishing it as clearly labelled sample media; keep unavailable media honest and retain device-only demo messaging.

Keep established Tailwind components, responsive layouts, BM/EN/A+, dynamic event preview behaviour and all protected guest/postcard animations. Do not globally simplify motion merely to match the new boards.

Primary code to inspect: src/screens/home-v2.js; marketing.js; billing.js; legal.js; account.js final sign-in; src/lib/pricing.js; billing-view.js; site.js; legal-content.js; memory-viewer.js; shared/packages.ts.

Validation: Pricing/navigation/upgrade calculations, exact WhatsApp href/message, real OTP/error/return states, payment status authority, legal-copy tests; responsive interaction checks plus normal-motion marketing envelope and guest/postcard regression.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
