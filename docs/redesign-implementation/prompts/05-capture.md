# Step 05 — Persistent four-mode guest capture workspace

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S7 capture desktop/phone/large text; S11 cancellation rules.

Replace the split photo/strip and clip camera layouts with a single persistent four-mode workspace using real getUserMedia/MediaRecorder and the existing media helpers. Keep Photo, Strip, Boomerang and Video controls visible with predictable preview/shutter/flip/gallery placement. Use the shared card/frame contract from Step 4.

Introduce session-scoped per-event/per-mode drafts with stable source-shot IDs, caption/subtitle/name state, independent frame choices and one cancellable operation. Reuse streams where constraints allow, request microphone only when needed, and release tracks/listeners when leaving. Guard countdown/record/encode/permission callbacks with cancellation/generation tokens so late work cannot replace a later screen. Preserve drafts through ordinary mode/language/back changes; explicitly handle stopping, keeping, discarding or continuing active recording.

Keep real timer options (photo Off/3/5/10, clips Off/3/5), Group, facing/mirroring, recording duration limits, filters/name-on-photo, supported gallery entry and secondary wish/voice actions. Provide useful denied/absent/unsupported/preparing/error states. A video-without-audio fallback is proposed; implement only with explicit real capability/validation coverage, never a simulated success.

Keep prototype images/test tone out of the real camera. Do not change sending, package rules, envelope or postcard animations during this step. Compose cleanup callbacks rather than overwriting the screen's existing disposer.

Primary code to inspect: src/screens/create.js; src/lib/media.js; countdown.js; handoff.js; frame-list.js; frames.js; i18n.js; current route cleanup.

Validation: Stable per-mode/event draft tests, cancellation/late callbacks, recording/permission failures and real media helper tests; fixture browser switching plus explicitly reported real-device limitations; normal/reduced-motion animation regression.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
