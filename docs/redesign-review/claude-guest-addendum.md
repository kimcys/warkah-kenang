# Claude Design: expanded guest scope

Paste this into the existing Warkah redesign project, alongside the guest review pack. It supersedes the earlier instruction excluding guest views.

Redesign Warkah's guest experience as part of the same project as marketing, account, couple management and staff tools. Study `guest-experience-plan.md`, the 44 guest reference screenshots and the browser/layout findings before designing. Keep the approved shared design foundation and multicultural event plan.

Use Tailwind CSS and reusable Warkah components within the existing Vite/vanilla-JavaScript stack. Share tokens and base controls across guest and owner pages, while using purpose-built guest layouts. Preserve cream-white theme paper, maroon/event accents, Royal Gold, logo/seal and the envelope opening. Use readable interface typography and tested native-script fallbacks. Keep motion restrained; a dark camera surround is appropriate for live media contrast.

Start with a Guest Capture and Memory Presentation stage before polishing every owner screen:

1. Create one capture workspace with persistent Photo / Photo strip / Boomerang / Video mode navigation. Keep preview and shutter placement predictable. Show the selected mode and capability/permission states. Retain wishes and voice notes as accessible secondary options.
2. Preserve unfinished work across mode changes. Changing a strip's paper, frame or layout keeps the captured photos, order and caption. Increasing the count adds empty cells. Reducing the count explicitly handles surplus photos. Provide retake/replace per cell and accessible reorder. An explicit discard or new memory is different from an ordinary option change.
3. Separate strip controls into photo count, supported layout and frame/paper. Use meaningful thumbnails and selected states. Preserve every owner-enabled option. Keep a stable preview region and avoid reloading the camera or queuing slow decorative redraws for each tap.
4. Establish one memory-card presentation for every visual media type. When Polaroid is configured, photo, strip, playable boomerang and playable video use matching frame/footer treatment. Preserve other permitted frames and no-frame. Avoid a second frame around already-composited photos; do not turn moving clips into still images.
5. Show sender, event identity and an optional live caption on the reviewed card. Keep the general message caption separate from video subtitle/transcript text. Retain text across back/retake/layout/frame changes. Long captions remain fully readable in the manual viewer without covering playback controls.
6. Reuse the presentation in confirmation, gallery, manual viewer, comments/moderation, venue output and export examples. Label original versus generated framed downloads accurately. A CSS frame is not baked into an exported video; annotate implementation work rather than promising unsupported export parity.
7. Keep manual browsing as the default, with visible previous/next controls, count, sender, caption, swipe, keyboard and Escape. Preserve reactions/comments and focus restoration. Autoplay stays an explicit, separate action; available subtitles and captions remain accessible there too.
8. Design accurate preparing/uploading/queued/failed/pending/published/private result states, recovery and real event identity. Preserve consent, duplicate protection, immutable queued submissions, moderation, free-event limits and local-only demo messaging.
9. Include landing, event-code entry, event selection, wishes, voice notes, quiz and optional venue presentation in the wider guest journey. Use optional ceremony wording consistent with Malay, Chinese, Indian, mixed/custom and other weddings. General-event host schemas and programme moments remain proposed features, not newly working backend behaviour.

Prototype phone and desktop, BM and English, large text, long names/captions and reduced motion. Use the confirmed defects as acceptance criteria: no captured-shot loss on paper changes, persistent mode controls in clip cameras, caption/subtitle parity and no text-size overflow.

Deliver connected flows, component/state specifications, a feature-preservation checklist and an implementation sequence. Identify proposals versus existing functionality. The screenshots use isolated fixtures and generated camera streams; they do not prove physical-device camera quality or backend upload acceptance.

Start by proposing the capture workspace, strip editor and shared Polaroid memory card for all four media types. Show those together before redesigning every guest page.
