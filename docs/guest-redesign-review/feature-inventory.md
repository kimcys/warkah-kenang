# Preserve these features during the redesign

This is the current feature inventory, not a request to remove features. A missing or collapsed control must not become a missing requirement.

| Area | Existing functions to preserve |
| --- | --- |
| Account | Email-code sign-in, resend/error states, my events, selected event, logout, ownership checks |
| First-event setup | Names, date, event type, optional venue, stable guest link, review/create, retry and incomplete event recovery |
| Event editor | Couple/full names, dates, venue/address, all theme presets, Royal Gold, custom colours last, cream paper, cover upload/crop/remove, greeting, hashtag, upload switch, confirmed event deletion, preview, undo |
| Readiness | Details/approval review, actual test receipt and caption check, QR download/scan acknowledgements, optional TV setup, event-specific progress |
| Moderation | Pending, approved, hidden/rejected, private memories, captions, reactions/comments, individual/bulk decisions, delete confirmation, undo and accurate counts |
| Camera frames | **Polaroid**, themed, songket, botanical, paper, maroon, minimal, custom transparent PNG, every strip colour, no frame, enable/disable, default ordering, single-photo minimum and package compatibility |
| Custom PNG | Upload/replace/remove, 4:5 dimensions, transparency/size validation, guide download, previews |
| Venue screen | All three layouts, 5/7/10/15 seconds, written wishes, QR, contributor ticker, YouTube music/playlist, preview and copy link |
| Other settings | Approval modes off/text/all, visibility/private explanations, pending queue, upload close/reopen, thank-you message, couple photo/caption upload |
| Tools | Event QR/link/code, QR design/wording/paper/print/download, album, report, ZIP, voice-note downloads/merge, highlight reel |
| Packages | Current IDs/prices/limits, one/two event distinction, manual activation/WhatsApp, upgrade differences, payment outcomes |
| Staff | Search, package offers, amount/note, activation confirmation, error/empty/already-active states, role restrictions |
| Legacy Studio | Event list/state filter, edit/create, names/date/code/hashtag, package/access period, colours, approval/prompts, owners, more actions |

## Current implementation issues visible in this pack

- `/demo/admin?tab=tetapan` lacks `framesCap` in its bundled event configuration. It currently hides the entire camera-frame and venue-screen sections. The fixture-backed owner captures show the full sections. **These are retained requirements, not optional removals.**
- Unselected frames are behind a second disclosure, “Tambah bingkai lain”. The expanded frame-library capture includes Polaroid and custom PNG controls.
- The latest settings redesign changed frames/screen/thank-you saving to explicit Save. This is a workflow change to reconsider; the earlier behaviour autosaved. It is documented so a visual redesign does not silently change functionality again.
- Current legacy Studio mixes some configuration concerns with the API-backed couple editor; decide its future explicitly rather than deleting its fields during a style pass.
- Some internal/legacy copy remains BM when English is selected. Captures preserve the current behaviour.

## Expanded guest scope

Guest views now belong to the redesign. The original owner/public/staff captures are retained; the companion guest review documents 22 guest states on phone and desktop. Read `guest-experience-plan.html` for findings, interaction requirements and verification limits.

Preserve Photo, Photo strip (supported 1–6-cell layouts), Boomerang, Video, wish and voice modes; owner-enabled frames/papers/custom PNG/no-frame; countdown/group/front/rear controls; photo selection; filters; name/caption/consent; clip audio/subtitles; prompts/quiz; reactions/comments; manual viewer and separate autoplay; original/generated downloads; actual submission receipts and offline recovery; shared event selection, code entry and all venue layouts. Guest draft/strip safety and consistent Polaroid/clip presentation are enhancement requirements, not claims of current parity.
