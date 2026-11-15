# Warkah redesign archive: implementation study

This is the original preimplementation study. The study itself made no application, dependency, backend or deployment changes. Subsequent implementation status is recorded in [progress.md](progress.md); Steps 01–12 are now complete for local automated acceptance; physical-device/live-service checks remain open. See [acceptance.md](acceptance.md). Staff and Studio changes are documented in [staff-studio.md](staff-studio.md). Marketing and buying changes are documented in [marketing-buying.md](marketing-buying.md). Venue and export changes are documented in [venue-tools.md](venue-tools.md). The connected guest implementation is documented in [guest-browsing.md](guest-browsing.md). Review, receipts and recovery are documented in [submission.md](submission.md). The strip editor is documented in [strip-editor.md](strip-editor.md). The capture implementation is documented in [capture.md](capture.md). Step 4 adds the optional presentation contract and migration 0014; see [memory-card.md](memory-card.md).

Input: `warkah-redesign-complete.zip`, SHA-256 `d0a928b8fe06fa0c67b3dd7021956f32fbf47b117be1689c022cb37c32700e16`.

## What the archive contains

The archive has 1,021 files, approximately 84 MB uncompressed. Much of it is the two original review packs. The new design contains **87 canvas boards across 11 stages**, matching screenshots, a 188 KB canvas runtime, three handoff files, generators, prototype test scripts and small sample clips/posters. These are design prototypes, not a deployable replacement application.

All 87 boards were inventoried, their static content and scripts classified, and their default states rendered locally. A focused review inspected 23 Stage 10 guest states at phone/desktop widths in both BM/English: **92 state checks**, plus four-mode capture navigation and the result animation. All links to named `.dc.html` boards resolve within the archive. Placeholder production routes remain and must be mapped to real app helpers.

Those checks found no script errors, board-size overflow or guest-state page overflow in the tested conditions. Fonts were deliberately blocked from external loading, so these observations use fallbacks. Nineteen boards make transient requests for literal `{{template}}` image URLs before the canvas runtime hydrates; visible guest images loaded successfully after rendering. These findings concern the prototype runtime, not production build or media reliability. Physical cameras, microphones, backend writes, actual devices, screen readers and generated exports were not validated by this study.

## Source-of-truth order

1. The user's explicit requirements, including preservation of both animation families in `animation-contract.md`.
2. Current backend permissions, receipts, package definitions, persisted IDs, source helpers and existing tests.
3. Latest relevant design boards: Stage 11 supplements Stage 10 for guest behaviour; Stage 5 repository-confirmed rules supplement earlier staff sketches; Stage 4 sign-in supersedes Stage 2 sign-in.
4. Earlier overview boards and prototype fixture behaviour are references, not production rules.

Stage 1/6 still says guest pages are unchanged. That is superseded by the user's later request and Stages 7–11. Several “Existing” and “Verified” labels mean verified in the prototype, not implemented/verified in the app.

## Recommended implementation strategy

Keep Vite and vanilla JavaScript, the `h()` DOM pattern, the router/store adapters and existing API/Firebase/demo split. Adopt the design's layout and components incrementally. Do not import `support.js`, `<x-dc>`, canvas props, prototype bars, simulated code acceptance, timers, test controls or generators into production. The canvas runtime bundles React internally; that does not make a React migration necessary.

Use Tailwind with the existing application; Ionic is not included in this migration plan. The redesign can use the current navigation and media helpers without introducing another UI framework.

Use **Tailwind 3.4 as the initial compatibility target** because the handoff explicitly targets it. Adapt the CommonJS preset to ESM or `.cjs` in this `type: module` repository. Add the appropriate PostCSS pipeline during implementation, not during this study. Compile the handoff component layer before trusting it. A Tailwind 4 conversion is a separate decision, not an incidental dependency update.

Use prefixed utilities or an equivalently demonstrated isolation strategy, plus `.wk-*` components and explicit layout roots. Disable or carefully scope Preflight during the transition. Scan production `src/` and `index.html`, not the hundreds of archive/reference HTML files. Keep dynamic class choices in explicit maps; event palette values use existing CSS variables. Preserve all existing animation selectors and theme-variable aliases until their consumers have been migrated and checked.

Tailwind supports ESM configuration and provides a way to disable Preflight for integration into an existing app. See [configuration](https://v3.tailwindcss.com/docs/configuration), [Preflight](https://v3.tailwindcss.com/docs/preflight), and [Vite integration](https://v3.tailwindcss.com/docs/guides/vite). These explain the build adaptation; they do not require changing the app framework.

The handoff's cream-white page `#FBF7F0`, sheet `#FFFDF9`, cream `#F5EDE0`, maroon and gold can become semantic presentation tokens. Keep existing event palette IDs, Royal Gold and custom-last ordering. Do not rewrite stored theme values merely to restyle management pages. Guest accents must continue following the event's palette; constant brand maroon is not a substitute for dynamic guest theming.

## Application map

| Design | Existing implementation to reuse | Main change |
| --- | --- | --- |
| Stage 1 foundations/navigation | `src/main.js`, `src/style.css`, `src/lib/dom.js`, `i18n.js`, `motion.js`, `dashboard-navigation.js` | Scoped tokens, components and persistent shells; retain routing/lifecycle |
| Stage 2 account/creation/editor | `src/screens/account.js`, `edit.js`, `cover-crop.js`; `create-wizard.js`, `account-form.js`, `edit-form.js`, `themes.js` | Four-step presentation, final sign-in design, selected-event context, appearance and events layout |
| Stage 3 couple dashboard | `src/screens/admin.js`; `approval-setting.js`, `settings-editor.js`, `setup-checklist.js`, `setup-progress.js`, `review.js` | Full setting parity, trustworthy saves, review queue, actual readiness and counts |
| Stage 4 marketing/buying | `src/screens/home-v2.js`, `marketing.js`, `billing.js`, `legal.js`; `pricing.js`, `billing-view.js`, `site.js` | New composition around preserved marketing motion; real offers/auth/results |
| Stage 5 staff/Studio | `src/screens/staff.js`, `studio.js`; `api/src/routes/admin.ts`, `api/src/lib/manual.ts` | Separate modern staff and legacy Studio, accurate offers and backend data gaps |
| Stage 6 tools | `src/screens/standee.js`, `keepsake.js`, `report.js`; `qr.js`, `standee.js`, `export.js`, `zip.js`, `reel.js`, `voice-merge.js` | Responsive tools around real QR/print/download behaviour |
| Stage 7 capture | `src/screens/create.js`, `media.js`, `countdown.js`, `handoff.js` | Per-mode/session drafts, mounted camera, cancellation guards and real recording |
| Stage 8 strips | `create.js`, `strip-layouts.js`, `strip-styles.js`, `frames.js` | Stable cells, non-destructive count/layout/paper editing, per-cell replacement and undo |
| Stage 9 shared cards | `frames.js`, `frame-list.js`, `memory-viewer.js`, `captions.js`; API memory serialization | Shared presentation, captions/subtitles, selected clip frames and legacy handling |
| Stage 10 guest journey | `landing.js`, `hub.js`, `join.js`, `wall.js`, `quiz.js`, `slideshow.js`; `mine.js`, `outbox.js`, `upload-recovery.js` | Connected browsing/results/recovery while keeping real persistence and protected animations |
| Stage 11 audit/handoff | Handoff CSS/preset/state tables and acceptance matrix | Useful requirements; correct fixture assumptions before adoption |

## Critical adaptations

### Animation precedence

The redesign draws envelope openings, but their sequence differs from the existing marketing and guest implementations. Preserve the user's original animation experience. The new guest results omit the postcard/postmark/Peti kenangan ceremony entirely. Reinsert the existing receipt-driven helper and photo-developing effect. See `animation-contract.md` for exact files, timings and acceptance cases.

### Approval values are reversed in the guest fixture

Stage 10 uses `all` for “Review memories first” and `off` for “Show straight away”, and omits `text`. Production is `off` = review first, `text` = public written wishes auto-publish, `all` = public submissions auto-publish. Preserve stored values and existing backend behaviour. Private API voice/video remain private regardless of mode. New selections do not approve existing pending memories. This is a blocker to copying prototype state logic.

### Result/outbox copy needs real-state branching

The handoff's `queued` and `failed` text says “not sent yet”, and often assumes a local copy exists. A lost response may mean the server already accepted the item. Use the app's actual receipt/outbox states and `persisted` result. Only claim local saving after a successful IndexedDB write; show uncertain receipt, permanent failure, rejected/hidden and closed-receipt cases too. Automatic retries occur from the event's create/recovery flow, not every open gallery page. The 24-hour limit stops retry attempts; it is not automatic deletion of recoverable local files. Preserve stable IDs and immutable queued snapshots.

Reuse existing `mine.js` for this device's own receipt strip: it currently retains up to 20 metadata entries for three days. A private/pending receipt is not permission to fetch full media from the public endpoint. Existing confirmed-outbox rows may have discarded their full blob and own receipts may retain only a thumbnail; show that limitation rather than copying the prototype's publicly available sample clip into a supposedly private viewer.

### Media IDs and strip geometry

Prototype mode `boom` maps to persisted `boomerang`. Prototype frames `botanical`, `maroon` and descriptive Paper/Theme labels map to canonical `botani`, `marun`, `kertas`, `themed`. Reuse `FRAME_IDS`, the event's enabled order and all 11 strip papers. The prototype's five-photo vertical layout is not in the current table: use `5a`/`5b` and the real `STRIP_LAYOUTS` geometries. Keep existing timer options (photo: Off/3/5/10; clips: Off/3/5) and Group behaviour rather than copying the smaller sample list.

### Shared card and history need a presentation contract

The current photo/strip upload is already composited. Clips are raw and currently submit an empty frame. A shared card must distinguish those paths and keep historical media from receiving a second frame. Persist the selected frame on new clips through the existing `frame` field where sufficient. Define the smallest optional version/style/composited metadata only when needed, updating serialization, validation and both applicable stores. Do not assume every legacy image is a raw source; known demo samples and owner uploads need explicit handling as well.

Historical custom-PNG styling needs special care: replacing today's overlay deletes its old object, and the public route serves only the current version. Saving an old overlay URL alone will not preserve historical raw clips. Design retained immutable overlay versions or an equivalent durable rendering strategy before claiming historical custom-frame parity. Do not eagerly migrate or re-render old memories.

### Private submissions are backend-dependent

The API already supports private `voice` and `video`, with approved status plus a private flag and restricted access; boomerang/photo/strip cannot be private. Today's guest create form does not expose that checkbox. Firebase's save path does not persist private, and its public read rule is based on approved status. Do not expose the prototype's private checkbox for legacy Firebase events and assume privacy works. Use a capability-aware path; any legacy privacy extension needs explicit backend/rules work and tests. Demo must retain honest device-only semantics.

### Settings and readiness

The design deliberately restores autosave for frames, venue settings and thank-you text. The current app uses explicit setting editors for those sections. Implement a serialized, event-scoped autosave controller with visible saved/attempted values and retry; no writes on mount, stale responses or unrelated-field overwrites. Keep all frame/PNG/screen controls and fix bundled-demo capability parity.

The prototype's setup checks must not replace real `setupStatus` fingerprints and receipt verification. Preserve distinct opened/download-requested/saved/scanned/started/reviewed acknowledgements, optional TV exclusion, event isolation and device-only storage messaging. The archive sometimes says thank-you is 240 characters, while the API accepts 400; do not truncate existing data to the smaller prototype count.

### Actual routes and tools

Use `dashboard-navigation.js` instead of the prototype route table. The real dashboard is `/{slug}/admin?tab=...`, not `/app?event={id}`. Editor is `/app/edit/{weddingId}` with event/return parameters, links `/app/links/{slug}`, upgrade `/app/upgrade/{weddingId}`, results `/app/billing/success` or `/failed` with order query, guest code `/join`, venue `/{slug}/slideshow`, album `/{slug}/keepsake`, report `/{slug}/report`, QR designer `/{slug}/standee`. Do not create aliases merely because a word appears in a design table.

Use the actual six QR templates (`klasik`, `marun`, `minimal`, `botani`, `songket`, `kertas`) and actual generated QR, not decorative square specimens. Existing PNG download is QR-only; full-sheet PDF uses browser printing. A full-designed-sheet PNG is a separate enhancement. The PNG frame guide already comes from `frameGuide()`, not a missing external file. Preserve the existing print enquiry message, setup download acknowledgements and local QR draft.

### Staff, Studio and package semantics

Modern staff upgrade availability comes from offers, not a wall status. Actual staff search currently supports email, wedding ID and slugs, not partner-name search or arbitrary pasted-message parsing. Extra per-event expiry/upload/deletion/count fields are not returned by today's search response. Fetch real authorized data or make a small tested read-only API extension; never show fixture metrics as facts.

Activation uses event-date-based expiry, does not restore deleted media or manually reopen uploads, and grants only higher packages. Keep real offers/amounts and audit records. Existing Studio slugs are disabled on edit; do not implement a rename merely because the board's field is editable. Legacy Studio also requires full names today and offers the two paid package cards. The prototype adds optional full names and a free choice; do not bypass existing validation or promise the API free memory cap in Firebase without corresponding enforcement.

The Studio “Use package default” and real delete confirmation are deliberate UI improvements. Code collision checks, stale alias cleanup, expanded reserved names and richer staff search are separate tested enhancements. Do not conflate them with ordinary page restyling.

The staff prototype's blanket claim that actions are recorded with staff email also exceeds current Studio behaviour: manual activation records the actor/payment note, while Studio save currently stores an update timestamp without equivalent actor history. Label the signed-in staff identity accurately and do not claim an audit trail that is not stored.

### Marketing, payments and sample assets

Use Stage 4 sign-in as the final visual reference; reuse existing OTP handlers and return destinations. Prices, package limits, offers, manual activation, WhatsApp and current payment outcomes remain authoritative. Retain full legal content rather than the excerpted board. Public copy must say no package memory cap rather than promise infinite storage: technical size/type/rate/capacity limits remain.

Marketing says no sample video file, while the archive later includes generated demo clips. Those files may be used only as clearly labelled example media after technical review; their sound is a test tone, not genuine guest speech. Confirm available public demo assets instead of copying either stale claim. Do not copy sample names, dates, IDs, code `123456` login acceptance, fake QR or synthetic bank/payment completion into live flows.

### Venue, exports and later scope

Keep three venue layouts, timing options, QR, ticker, YouTube and muted clip behaviour. Caption paging and extended dwell time are proposed changes that need tests; do not globally change a couple's saved timing. Shared presentation can adapt to venue size without replacing current live polling and approved-public filtering.

Keep original, Story, ZIP, voice/reel and print functionality. Framed stills need full-caption wrapping. Matching framed MP4/WebM exports need actual composition/re-encoding and sound/orientation/duration/size checks; the archive marks them unavailable. Keep that separate from on-page clip framing and do not disable existing Story/reel functions.

Broader wedding suggestions can be simple optional name shortcuts using the current event model. Programme moments, general single-host/organisation schemas, durable draft sync and extra interface languages are later scope, not prerequisites for this visual migration.

## Resolved “Confirm” notes

| Archive question | Current answer |
| --- | --- |
| Text-only approval | Public written wishes auto-publish; other public media wait; private API voice/video stay private |
| Guests after access expires | Guest routes show sealed status; create recovery route can expose local recovery without reopening server access |
| Header sound | Existing preference controls short UI/ceremony sounds; venue YouTube music is a separate setting |
| Venue clip audio | Current venue clips are muted; enabling room clip audio is a behaviour change |
| Wish length | `message` is 400; optional video `captions` is 600 |
| Comments | On approved public memories; existing rate limits and owner deletion; do not invent a pending-comment queue |
| Thank-you placement | Current finish path after received outcome, not queued/unconfirmed outcomes |
| QR designs/output | Six templates; real QR-only PNG; print/save PDF for full sheet |
| Photo challenges | Existing prompts/challenges and progress are implemented |
| Studio link edit | Existing edit field is disabled; keep stable links |
| Missing venue/code/guide routes | Existing helpers/routes/functions listed above |

## Execution and validation

Use the twelve prompts sequentially in the coding agent for this repository. These are future execution instructions; this study does not run them. Start with the common contract and Step 1. Each step must read prior results, implement only its scope and finish relevant checks before the next step. No deployment is included.

Apply meaningful existing tests by area and add regression tests for changed behaviour, particularly reversed approval values, autosave ordering, frame history, stable media drafts, strip preservation, uncertain receipts, storage failure and privacy capability. Browser checks must distinguish fixtures from a real local backend. For changed media behaviour, test physical iOS Safari and Android Chrome before claiming full compatibility.

The final acceptance includes both preserved animation families, all memory types, no missing settings, existing-event compatibility, BM/EN/A+/200% text, keyboard, reduced motion, package/expiry correctness, demo/Firebase/API isolation and actual export behaviour. An application build and backend tests are implementation validation; rendering the 87 design boards is not a substitute.
