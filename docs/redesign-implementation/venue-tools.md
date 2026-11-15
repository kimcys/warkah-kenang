# Step 09 — Venue, QR/print and exports

Implemented locally on 10 November 2026 against S6 tools/handoff, S10-V1/V2 and S11 caption rules. Original ZIP unchanged. Step 10 has not started.

## Venue presentation

All three existing layouts remain: `meja`, `satu`, `galeri`. The shared MemoryCard supplies still/strip framing, historical presentation, real clip posters/playback, sender and approximate subtitles. The table keeps its existing print positions and arrival helper, with a readable current-card panel; gallery tiles have readable paged text, and single mode has a larger shared card. Gallery visibility also works under reduced motion. Clips stay muted; the existing UI-sound preference, arrival behavior and optional YouTube music remain separate.

Long captions are never shortened in the stored memory. Initial grapheme pages are refined after insertion using the actual font and available width, grouping measured lines into pages of at most three lines. Explicit native-script content, paragraph wrapping and emoji graphemes are preserved. Resize/font changes repaginate, restart the reading cycle and extend the local display deadline. Page counters remain visible. No caption translation, backend setting, memory or package migration occurs.

Actual dwell is at least the saved 5/7/10/15-second interval and five seconds per caption page. Measured clip duration is considered separately; unknown video duration falls back to the event's supported video maximum (15 seconds by default), and boomerang fallback retains nine seconds. Highlights retain an eleven-second minimum. The table retains its existing six-second floor. Gallery swaps now wait at least the saved interval rather than subtracting two seconds. Long text can therefore take longer than the base interval; the start screen explains this. **The saved interval is never rewritten.**

Approved-public filtering applies before rendering, queueing, ticker and highlights. Pending, hidden/rejected, private and receipt-only items are excluded. Polling removes newly moderated cards, including table slots; abandoned requests cannot replace a newer feed or a departed screen. New arrivals retain their existing ceremony, then get a full reading cycle. QR, arrivals, ticker, hourly highlight, wishes toggle, start/auto-start, fullscreen, wake lock and music controls remain. New card timers, players and observers are disposed on replacement/departure. Late wake-lock acquisition is released after departure.

## Owner tools and print

- Link & QR retains the persistent owner shell and existing readiness card. Read-only guest link/code, copy actions, actual wedding-hub link, existing WhatsApp share, guest/TV previews in new tabs and management/setup routes use existing helpers. Width and button contrast have been corrected for the new layout. The inline readiness checklist is a disclosure so all real acknowledgements remain available without filling the page initially. Demo continues using its existing direct QR-designer path; no account/auth bypass was added.
- QR designer keeps all six IDs/artwork (`klasik`, `marun`, `minimal`, `botani`, `songket`, `kertas`), wording/toggles, exact A6–A3 sizes and existing print enquiry. Printed artwork retains its original typography and container sizing. Native draft text and selected step survive interface-language changes. Storage failure is explicit and retains an in-memory draft for the page session; reload durability is claimed only when local persistence succeeds.
- The actual QR comes from the existing encoder and event URL. Generation failure offers retry; printing/downloading stays disabled until a real code exists. **PNG is the QR alone**, 2000 × 2000 in the download path. **Print / Save as PDF is the designed sheet.** Print requests and PNG downloads record an attempt, not a successful save or physical scan; setup still requires explicit acknowledgements. Owner shell/navigation are hidden in print output.
- Keepsake album and report retain their existing **public approved** contents and share/print behavior, with more space, large-text reflow, wrapping and useful loading/empty/error states. They do not silently gain access to private owner media. Album print waits for its actual images and reports image failure instead of printing a knowingly incomplete album. Report copying has a selectable-link fallback rather than claiming clipboard success.
- Downloads keeps owner-approved **private and public** exports, existing ZIP, original media, voice download/MP3 merge, Story and highlight reel controls/limits. It explains that ZIP contains originals and caption text, while generated caption cards are a separate output. Fetch failures reject an archive instead of packaging an HTTP error as media; PNG/WebP originals retain their correct extensions.

## Full-caption still cards

`still-card-export.js` adds a separate, explicitly labelled PNG action in supported public/owner detail panels. It supports composited photo/strip files, unframed stills and written wishes. Existing composited media is drawn once; no second photo frame is added. Sender, stored presentation identity where available, and the entire caption wrap into a dynamically sized 1080-pixel-wide card. Wish paper colours are retained. Word-aware wrapping falls back to graphemes for long unspaced native text. PNG encode/media errors are reported; outputs exceeding the 16,000-pixel canvas-height bound are refused rather than cropped.

Raw historical framed stills without a supported composited source are not offered a misleading matching export. Legacy identity falls back to current event context where immutable metadata does not exist; original image bytes remain available. Existing ZIP/wish cards and Story formats are unchanged alternatives. **No framed MP4/WebM export is added or implied by CSS framing.** Video/boomerang originals and existing Story/reel functionality remain.

## Validation

- **246 tests across 15 relevant suites** passed, including venue page/dwell rules, complete native/emoji caption wrapping, supported export boundaries, QR draft/templates/sizes, existing frames/site photos, setup fingerprints, wall/YouTube settings, backend privacy/visibility, adapters, free capacity, duplicate/outbox receipts and BM/EN copy. **Four foundation CSS/font/isolation tests**, normal/API-enabled builds and API typecheck passed. Existing Firebase vendor-chunk warning remains.
- **12 venue timing cases:** three layouts × all four saved intervals, real paged text, defensive public filtering, polling removal and zero settings mutations. Clock advancement is simulated. A separate recorded-clip check verifies muted playback and holds the same card past ten seconds after injecting measured fifteen-second metadata; this is a timing integration check, not a real fifteen-second physical-device recording.
- **40 owner-tool layout cases:** 390/1440 px × BM/EN × normal/200% with A+ across QR designer, album, report, Downloads and Link & QR. No horizontal overflow or script errors in the final matrix. Visual review corrected report overflow, QR/link overlap, dark-button foregrounds and reduced-motion gallery visibility.
- Actual generated **PNG still/wish cards** were decoded; all caption characters and paragraph text survived, and generated dimensions matched the decoded image. Forbidden-media checks fail ZIP and PNG generation honestly. Native CJK/Tamil venue pages fit three measured lines and repaginate when the host width changes, without mutating the original content.
- All six real QR templates and actual **A6–A3 PDFs** were exercised. Print-element dimensions match millimetres within browser rounding; PDF `/MediaBox` values independently match each paper size. The actual QR-only download is 2000 × 2000 PNG. **Chromium BarcodeDetector independently decoded the generated QR raster to the expected event URL.** A mocked print-dialog invocation plus the actual PNG download leave `qrSavedFor`/`qrScannedFor` unconfirmed, as required.
- Six additional failure/state checks cover muted measured-clip dwell and privacy removal, failed-media exports, unavailable QR storage/language recovery, disabled empty exports, QR-generation retry, and native-script measured paging. A real `frameGuide()` PNG is 1000 × 1250 with a transparent centre. A 1080-wide full-caption PNG artifact is included for inspection.
- Existing foundation browser checks passed **16 states and five receipt scenarios**. Submission regression passed **12 six-type normal/reduced ceremony cases, seven failure/recovery journeys and 16 review layouts**. Protected marketing/covered/no-cover/postcard geometry was compared across four viewport/motion cases; all **88 selector/case measurements** match, normalizing only non-painted zero-width border colour. Original protected animation helper/timing changes were not introduced in this step.

## Verification limits and previews

Browser feeds are isolated HTTP fixtures; image, QR, PNG, transparent guide and PDF output use the real local implementation. Clock and one clip-duration event are mocked explicitly. This step did **not** run new end-to-end browser checks against a running local backend; API suites use the local Worker test harness. Physical iOS/Android, real projectors/printers, phone-camera scanning, screen readers, live Firebase, room YouTube audio/fullscreen policy and physical-device export codecs remain unverified. An independent raster decode does not prove a physical print will scan in venue lighting.

No normal/customer data, schema, package or backend-rule changes. Step 4 migration **0014 remains applied only to the isolated temporary test DB**; ordinary local API uploads still need deliberate application of that earlier migration. Demo preview works independently. No commit, push, merge, deployment or review-archive publication.

- [Venue preview](http://127.0.0.1:5186/demo/slideshow?preview=1) — press Start; layout follows the demo's actual saved settings.
- [QR designer](http://127.0.0.1:5186/demo/standee).
- [Album](http://127.0.0.1:5186/demo/keepsake) · [Report](http://127.0.0.1:5186/demo/report) · [Downloads](http://127.0.0.1:5186/demo/admin?tab=muat).
- [Screenshot/output gallery](http://127.0.0.1:5185/evidence/step-09/) · [Planning reader](http://127.0.0.1:5185/#doc-venue).

Reproduction uses the Playwright/Chromium variables in `foundation.md`, the existing local preview and prior isolated fixture media:

```sh
node scripts/check-venue-tools.mjs
node scripts/check-venue-extra.mjs
node scripts/check-venue-artifacts.mjs
node scripts/check-submission.mjs
npm run check:foundation
npm --prefix api test -- test/venue-reading.test.ts test/standee.test.ts test/site-photos.test.ts test/frames.test.ts test/wall.test.ts test/setup-progress.test.ts test/couple-i18n.test.ts test/api-store.test.ts test/free-plan.test.ts test/memories.test.ts test/memory-presentation.test.ts test/submission.test.ts test/outbox.test.ts test/consent.test.ts test/duplicates.test.ts
npm run build
npm run build:edge
npm run test:foundation
npm --prefix api run typecheck
```

Next: **Step 10**, `prompts/10-marketing-buying.md`. Preserve the shared card/export labels, actual package/offer definitions, owner/guest boundaries and original marketing/guest envelope and postcard sequences. Step 10 has not started.
