# Step 04 — Media presentation contract and shared memory card

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S9 card specimens/flows; S11 components and history rules.

Define and implement one shared MemoryCard for photo, strip, boomerang, video, wishes and voice, reused by later stages. Map prototype labels/mode names to canonical IDs: boom→boomerang, botanical→botani, maroon→marun and actual frame/strip IDs. Honor the event's enabled list/order and preserve guest choices; do not turn a sample event-default selector into a one-frame-only product rule.

Support selected Polaroid/other framing around playable clips, captions with full wrapping, sender/event details, real posters, playback/audio/pause controls, separate approximate subtitles/transcript and reduced-motion behaviour. Existing composited stills must not receive a second frame. New clips must retain their chosen frame through save/read/retry.

Use the existing frame field where sufficient. For immutable style/render-version/composited metadata, design the smallest backward-compatible schema/serialization extension actually needed. Update API validation/views/store/outbox and applicable demo paths, with explicit legacy defaults. Historical custom PNG requires retained immutable asset/version handling: the current replacement flow deletes the old overlay, so a stored URL alone is insufficient. Do not mass-rewrite existing memories or weaken access rules.

Keep original files and Story/reel behaviour. Framed clip export is not implemented merely by displaying a CSS frame. Retain both protected animation helpers; make the card consumable by their existing integrations rather than replacing them.

Primary code to inspect: src/lib/frames.js; frame-list.js; captions.js; memory-viewer.js; api-store.js; store.js; router-store.js; API memory schemas/views/media/overlay routes; shared/frames.ts; shared/limits.ts.

Validation: New/legacy frame history and custom-overlay replacement, round-trip metadata, privacy, event ownership, unchanged duplicate identity, caption/subtitle rendering, real clip playback and no double frames; build/typecheck plus affected API/store tests.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
