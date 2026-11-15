# Step 01 — Foundation, shared components and animation baselines

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S1 foundations, components and navigation; S11 handoff tokens.

Add the scoped Tailwind foundation without replacing all screens. Adapt the supplied preset for this ESM repository and compile the guest component layer. Start with its explicit Tailwind 3.4 target; keep dependencies minimal. Limit content scanning to production source. Prevent Preflight/global rules and unprefixed utility collisions from changing existing envelope/postmark geometry. Preserve Jost while existing canvas/export consumers still require it; introduce Plus Jakarta/Cormorant and reviewed native-script fallbacks through shared tokens.

Build reusable vanilla-JS buttons, fields, status messages, dialogs/menus and save indicators with meaningful focus, labels and disabled/busy semantics. Reuse the current language/A+/motion preferences rather than creating competing storage keys or a second `.rm` state. Preserve event palette variables and all current theme IDs.

Before broad styling changes, capture normal/reduced-motion references for current marketing, covered/uncovered guest landing and receipt-driven postcard submission. Keep the existing animation implementations active. Validate component CSS and representative current pages, especially those animations, after the build pipeline changes.

Primary code to inspect: src/main.js; src/style.css; index.html; vite.config.js; src/lib/dom.js; i18n.js; motion.js; sound.js; home-v2.js; hero-open.js; envelope.js; postmark-send.js.

Validation: Production build; meaningful component focus/interaction checks; browser comparison of both protected animation families and reduced motion.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
