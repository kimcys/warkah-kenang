# Strip-inspired QR stationery — 15 November 2026

Added eight companion designs to **Reka kod QR**: Pos Udara, Warta Pengantin, Pas Pelepasan, Tiket Wayang, Filem Negatif, Tayangan Perdana, Lagu Kita and Polaroid. The original Klasik, Marun, Minimal, Botani, Songket and Kertas templates remain unchanged and selectable. Existing saved draft IDs/defaults remain valid; the new QR IDs are separate from memory/frame IDs.

The new looks adapt the strip's postal edge/seal, newspaper masthead, perforated pass, ticket edging, film sprockets, maroon clapper, illustrated music sleeve and white Polaroid print to a QR sheet. Reused local licensed strip fonts and the existing seal. Names/date, optional wording/hashtag/code and event URL still use the current event/designer fields. Barcode/music marks are non-interactive decoration hidden from assistive technology. The actual QR stays black on white with clear padding. Preview, template thumbnails and print use the same sheet component.

Fixed an existing demo print specificity problem: its screen-width cap no longer overrides A6/A5/A4/A3 physical widths. Original template artwork was not replaced. PNG still downloads only the QR; the full designed sheet uses printing/PDF.

Validation:

- Standee tests: **16 passed**, no failures/skips, including all eight draft/enquiry round-trips and exact retention of the original six IDs.
- API typecheck passed. Foundation **4 passed**. Standard and edge builds passed with the existing chunk-size advisory. `git diff --check` passed.
- Actual local demo UI at **390/1440**: all **14** choices selectable, no horizontal page overflow; selected new design survives reload.
- **56/56** template/size preview compositions: decoded QR image, contained QR and no inner-content overflow.
- Print-media A6/A5/A4/A3 dimensions match millimetre sizes within one CSS pixel.
- macOS Vision decoded the generated QR crop to `http://127.0.0.1:5190/demo?event=suit-dress`. Physical printed-code scanning and printer colour reproduction were not tested.
- Isolated browser storage; no API/customer writes. No commit/push/deployment.

[All fourteen previews](evidence/qr-companions/fourteen-designs.png) · [Browser results](evidence/qr-companions/results.json) · [Tests](evidence/qr-companions/tests.log).

Local preview: <http://127.0.0.1:5190/demo/standee>. The same new template catalogue is also available to real event designers; no real-event data was changed.
