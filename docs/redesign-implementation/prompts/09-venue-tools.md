# Step 09 — Venue presentation, QR, keepsakes and downloads

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S6 tools; S10-V1/V2 venue; S11 caption rules.

Adapt all three venue layouts to the shared card where practical, preserving live approved-public filtering, polling/arrivals, QR, ticker, YouTube, start/fullscreen and current muted clip behaviour. Add readable full-caption paging if needed without silently rewriting the saved 5/7/10/15-second setting. Test long-caption dwell and clip timing separately from the prototype formula.

Restyle Link & QR, QR designer, keepsake/report and Downloads in the persistent owner shell. Use real route helpers, generated QR, six existing templates, A6–A3 dimensions, frameGuide(), print enquiry and setup-progress acknowledgements. Preserve that PNG currently downloads the QR only; full designed PDF uses printing. Do not ship a decorative sample QR or relabel QR-only PNG as a designed-sheet export.

Keep existing ZIP, original media, voice downloads/merge, Story and highlight reel. Add tested full-caption still-card export where supported, distinguishing it from original. A matching framed MP4/WebM export is separate work; do not claim it exists or remove existing clip Story/reel functions. Preserve surface-specific ownership/privacy rules and export limits.

Keep both protected animation families: existing venue arrivals may remain, and guest/marketing envelope and postcard sequences must still work after shared card/print CSS changes.

Primary code to inspect: src/screens/slideshow.js; standee.js; keepsake.js; report.js; admin.js downloads; src/lib/tv-table.js; tv-arrival.js; qr.js; standee.js; export.js; zip.js; voice-merge.js; story-video.js; reel.js.

Validation: QR/scannable URL/print sizing/draft and setup tests; venue layout/timing/private filtering; caption exports, original versus generated labels, download empty/failure cases; appropriate existing standee/site-photos/frames/wall tests and browser preview.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
