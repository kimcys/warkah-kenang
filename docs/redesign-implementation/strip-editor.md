# Step 6 — Non-destructive strip editing

Implemented locally on 10 November 2026 from the S8 editor boards and S11 refinements. Only this implementation step is complete; Step 7 has not started. No commit, push, merge, deployment or customer-data mutation.

## Editing contract

`strip-draft.js` extends the existing page-session capture draft with `stripEdit`: ordered `slots` containing immutable source shots or empty cells, an `aside` list and a bounded 30-change undo history. Source objects keep their IDs and URLs; layout/paper changes never recreate them. This is in-memory draft state, not a new backend schema or durable draft service. Reload/closing the page clears it; already queued submissions retain their separate existing outbox snapshot.

`strip-editor.js` exposes independent Number of photos, Layout and Paper controls. Native selectors keep the chosen value visible and keyboard accessible, and include all owner-enabled papers in their actual order. Filters and name-on-photo retain the existing feature gates. Selecting a thumbnail exposes actions for that cell, keeping the phone UI from repeating five action buttons for every photo.

- Increasing the count adds empty cells. Decreasing past filled photos opens an explicit retained-photo selection; the unselected photos are set aside, not deleted. Removing only empty cells needs no photo selection.
- Layout and paper preserve sources, order, caption and sender. All current layouts are used directly, including **5a and 5b**; no five-photo vertical fixture layout was added.
- Retake uses the existing real camera/countdown/mirroring helpers and replaces exactly the selected cell. Gallery replacement reads a real file and guards late results. Unaffected shot IDs remain stable.
- Earlier/Later reorders cells, including empty positions. Set aside removes a photo from the output without deleting its source. Put back fills an empty cell or adds a cell up to the current package limit. Explicit removal from the set-aside tray is reversible through Undo.
- Undo restores count, layout, paper/look/name-on-photo choices and exact source objects/order. It does not undo a published memory or backend deletion.
- A one-photo strip remains `type: strip`, with its selected strip paper. One complete strip is one submitted memory.

The camera's “Edit strip” action permits editing partial captures. Reducing a partial capture can open the same retained-photo dialog. Empty-cell count changes use the same draft model and do not resurrect extra empty cells on editor entry. The camera is released when leaving capture; retake reacquires it through the existing ownership helper. Streams are reused within the mounted capture workspace rather than kept running invisibly behind the editor.

The preview has a fixed phone/desktop viewport and scales the complete strip to fit. Desktop places tools beside it; phone controls use one column and wrap at large text sizes. Count-dialog cancellation restores the actual value and keyboard focus. Native captions/names remain unchanged through interface-language rerenders, including an empty active strip whose photos are all set aside.

## Rendering and submission

`frames.js` now exports `drawStrip()`, the shared paint path for both existing strip exports and the editor. It uses the unmodified `STRIP_LAYOUTS`, `stripGeometry`, paper values, centre-cover crop and original export typography/footer. The existing `strip()` helper still loads sources and returns a JPEG through that path. Other frame implementations remain intact.

`strip-renderer.js` caches decoded sources by immutable ID/URL and caches looked canvases per source/look. Film noise is reused between preview and final output rather than regenerated on each paper change. Editing draws a 460-pixel canvas using the same 1000-unit geometry; it does not JPEG-encode on each tap. Review requests a full-size final canvas/JPEG. New requests supersede pending work, and a completed old encode cannot become the current ready result. Only a matching latest, nonempty final Blob enables Send. File reading, decode/encode failure and retry have truthful states; source drafts remain available after failure. Disposal invalidates pending results and releases cached resources.

The editor passes its latest final Blob into the existing `begin()`/outbox/receipt path with the same stable client ID, consent, caption and canonical frame. No package limit, API validation, moderation, privacy, readiness, retry identity, Story/reel or billing rule was changed. The final still remains marked composited under Step 4's presentation contract, so viewers do not add a second frame.

The existing envelope helpers, `postmark-send.js`, legacy animation stylesheet, postcard timings, Peti kenangan drop and developing sequence are unchanged. The strip feeds its final JPEG to those existing integrations. No ceremony runs merely because a preview or encode finished.

## Validation and limits

- **237 tests passed in 16 suites**, including eight strip model/rendering tests, all existing strip-layout/frame tests, capture, translations, frame history, consent, setup, outbox, duplicate/capacity and API adapter suites. Tests cover explicit selection, source identity, undo, partial capture, set-aside/put-back, latest-only rendering, cached decoding, stale encoding and failure/retry.
- **4 foundation CSS/font/isolation tests**, normal and API-enabled production builds, and API typecheck passed. The existing Firebase vendor-chunk size warning remains.
- **16 editor layout states** across 390/1440 px, BM/EN, normal/200% with A+, and normal/reduced motion; counts 1–6 and long multilingual captions are represented. No material horizontal overflow or script errors. Preview height remains stable through paper/layout changes.
- Browser journeys exercised all 11 papers, all three-photo layouts, reorder/undo, count increase, chosen retained sources, put-back, gallery replacement, real camera retake, empty active-strip language recovery, count cancellation/focus return, and final encode failure/retry. One-cell output reached the existing sending flow as one strip with its paper/caption and nonempty JPEG, using an intercepted pending receipt.
- A separate actual Chromium canvas test checked **132 layout/paper combinations** (12 real layouts × 11 papers), including 5a/5b. **484 cell-centre samples** and output aspect ratios agreed between scaled preview, full-size drawing and actual JPEG encode/decode. This checks cell placement and representative pixels, not exhaustive perceptual/image-diff equivalence.
- The updated Step 5 capture browser regression passed its draft/switching/cancellation journeys and 64 mode layouts. Its expected camera lifecycle now includes release/reacquisition when explicitly visiting the editor.
- **16 foundation browser states and five mocked/local receipt scenarios** passed. All **36 protected-animation measurement groups** matched their baseline across four viewport/motion cases. As before, only non-painted zero-width border colour is normalized and external legacy fonts are consistently blocked in isolated comparisons.

Browser event data/receipts are isolated HTTP fixtures. Gallery files are real local image assets; camera recordings use Chromium's explicitly synthetic devices. Geometry tests use generated colour sources only in test scripts. No prototype camera, sample generator or test control entered production. This step did not submit against a running local backend, a live Firebase project or customer data. Physical iOS/Android, real hardware permissions, memory pressure and screen readers remain unverified. No framed-video export was added. Step 4 migration 0014 still needs deliberate application before new submissions against the normal local API database; this step adds no migration and changes no database.

## Review and next step

- Local guest demo: http://127.0.0.1:5186/demo/create — choose Photo strip, then **Edit strip** even before every cell is filled; alternatively upload multiple photos.
- Screenshot/results gallery: http://127.0.0.1:5185/evidence/step-06/
- Planning reader: http://127.0.0.1:5185/#doc-strip

Reproduction uses the Playwright/Chromium variables documented in `foundation.md`:

```sh
node scripts/check-strip-editor.mjs
node scripts/check-strip-rendering.mjs
node scripts/check-capture.mjs
npm run check:foundation
npm --prefix api test -- test/strip-editor.test.ts test/strip-layouts.test.ts test/frames.test.ts test/capture.test.ts test/couple-i18n.test.ts test/memory-presentation.test.ts test/outbox.test.ts test/setup-progress.test.ts test/router-store.test.ts test/memories.test.ts test/duplicates.test.ts test/api-store.test.ts test/free-plan.test.ts test/schema.test.ts test/overlay.test.ts test/consent.test.ts
npm run test:foundation
npm run build
npm run build:edge
npm --prefix api run typecheck
```

Next is **Step 7**, using `prompts/07-submission.md`. Preserve the raw strip draft, immutable queued payload/client ID, latest final Blob and receipt-driven postcard/developing ceremony while redesigning submission/recovery. It has not started.
