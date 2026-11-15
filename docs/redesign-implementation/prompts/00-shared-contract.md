# Shared contract for every implementation step

Use this contract once at the start of the implementation conversation. Each numbered prompt below also requires it, so the constraints survive a later session.

Implement the supplied Warkah redesign in this existing repository, one requested step at a time. Read `docs/redesign-implementation/study.md`, `animation-contract.md`, `board-map.md` and the relevant ZIP boards before editing. The original input is `/Users/hakimchica/Developments/Warkah/warkah-kenang/warkah-redesign-complete.zip`. Keep that archive unchanged. Reuse an existing extraction or extract to an isolated local reference directory; do not execute its absolute-path generators.

The user has explicitly protected these existing animations, even where the redesign omits them:

1. The envelope openings on the marketing landing page and guest landing page, including the no-cover guest variant. Preserve seal/flap/card/photo movement, current character, skip and reduced-motion handling.
2. Every guest submission's postcard flip, DIHANTAR postmark and drop into **Peti kenangan**, plus the photo/strip developing effect. Reuse `postmark-send.js` and run it only after a confirmed receipt; pending/private does not mean published, demo is device-only, and queued/failed work gets no successful-send ceremony.

These requirements outrank new screenshots. Keep their DOM/CSS hooks functional throughout migration. See the animation contract for implementation files and timings.

Keep Vite/vanilla JavaScript, existing DOM helpers, routing and API/Firebase/demo adapters. Use the handoff's Tailwind 3.4-compatible design foundation with a tested ESM/CJS adaptation and scoped/prefixed styles. Do not import `<x-dc>`, `support.js`, prototype state logic, hard-coded sample data, fake OTPs, fake QR, test controls or new framework/runtime dependencies into production. Use later guest handoff boards over obsolete Stage 1/6 guest exclusions, and Stage 4 sign-in over Stage 2 sign-in.

Preserve real package IDs/prices/offers/limits, moderation, privacy, event ownership, selected-event navigation, media/caption support, QR/exports, billing, WhatsApp and local demo isolation. Current canonical approval values remain `off` review, `text` public written wishes automatic, `all` public submissions automatic; the guest prototype reverses two of them. Keep current backend rules as authority. Native content is not translated when the interface language changes.

Retain cream-white presentation, all actual palette/frame IDs, Royal Gold, custom colours last and dynamic event accents. Keep BM/EN, A+, keyboard focus, phone/desktop layouts, long text and reduced motion. Preserve every existing control unless this step explicitly replaces its interaction with the documented equivalent. Ordinary redesign work must not silently migrate stored user settings or edit/delete memories.

Complete only the step requested in the current prompt. Keep everything local. Do not commit, push, merge, deploy, publish the review archives, or mutate live/customer data. Add a backward-compatible migration only where that step explicitly requires a data-contract change. Proposed general-event schemas, programme moments, durable cross-device drafts, legacy privacy extensions and framed-clip exporting are separate scope unless explicitly requested.

Use existing services for real actions. Add meaningful regression tests for changed logic and run relevant existing tests plus the appropriate build/typecheck. Browser checks should compare the designated boards and retained animations, using isolated fixtures where needed. Distinguish fixture checks, local-backend integration and physical-device testing. Report unsupported or unverified behaviour honestly.

Finish with what changed, why, exact validation results, remaining limitations and working local preview links. Update a small implementation progress log with completed scope and dependencies for the next step. Do not mark incomplete scope complete or automatically start the next step.
