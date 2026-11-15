# Suggested implementation brief

Use this pack as a baseline, not as instructions to remove settings.

1. Review `multicultural-event-plan.html` and `guest-experience-plan.html` before fixing the information architecture. The latest scope includes guest views as well as marketing, owner and staff pages. Distinguish broader wedding traditions from later general-event support, keep ceremony starters optional, and distinguish billable event walls from programme moments. The 332 captures in this directory remain the owner/public/staff baseline; the companion guest review supplies guest screenshots. Record keep/change notes and export them.
2. Resolve information architecture first: marketing, couple account, selected-event management, staff activation and legacy Studio have different jobs. Keep those roles understandable and retain the selected event/back destination.
3. Prototype one complete owner flow: My events → Dashboard → Review → Settings → QR → My events. Check it on phone and desktop before styling every screen.
4. Use Tailwind + a shared Warkah component layer for the existing Vite/vanilla-JS app. Share tokens and basic controls across management and guest screens, with separate layout roots to control migration and prevent accidental reset regressions. Ionic/React migration is outside this redesign.
5. Keep cream, maroon, restrained gold, original logo/seal artwork. Test Plus Jakarta Sans for management UI and Cormorant Garamond for brand display use. Avoid decorative serif text for dense controls.
6. Preserve every setting, package rule, backend ownership check, state, caption and navigation action. Explicitly resolve demo frame/screen parity and the unrequested save-workflow change before completing the visual redesign.
7. Recheck expanded states, failed saves, empty states, pending/private visibility, phone layout, large text, keyboard focus and reduced motion. Verify features against this inventory, not only against screenshots of collapsed sections.
8. Prioritise a guest capture stage after the design foundation: persistent Photo/Strip/Boomerang/Video modes, non-destructive strip edits, consistent selected Polaroid/frame treatment for playable clips, full captions and separate subtitles. Reuse one memory-card contract in previews, results, gallery, moderation, venue screens and framed exports. Preserve guest routes, event isolation, consent, backend receipts and existing rules. Build and test locally before any future deployment.

This pass delivers references and a proposed direction. It does not change application functionality, remove authentication or deploy a new design.
