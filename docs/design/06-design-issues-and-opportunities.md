# 6. Design issues seen in the screenshots, and ideas

## Issues (each visible in `screens/`)
1. **Reaction row is cluttered and repeats itself** (12, 13, 15). After reacting, the first button shows your emoji
   and a pill shows the same emoji with a count; with comment, Story and download buttons the row wraps to two lines
   and looks uneven between cards. The picker is clipped at the right edge: the fifth emoji (🔥) is cut off (15).
2. **Wall tabs hide the Cabaran tab** (14): the tab row scrolls horizontally but nothing shows there is more; a guest
   may never find the challenge board. "Imbas kembali" wraps onto two lines.
3. **Photo cards double up the caption** (12): the polaroid image already has the caption and the name, and the same
   caption is printed again below it in tiny italic.
4. **Video card controls collide with captions** (12): the caption overlay sits on top of the native video control bar.
5. **Landing strip shows empty white cards** (01): video and boomerang thumbnails render as a blue box above empty white
   space because the strip card height is set by the tallest neighbour.
6. **Large text breaks small cards** (30): the "Imbas kembali" tag overflows the 112 px strip card.
7. **Camera screen is long** (04, 05): shutter, group toggle, timer, frames, count, looks stack below the view and
   need scrolling on a small phone; the most-used control (shutter) is mid-screen, not pinned.
8. **Group mode and timers are two controls** that interact (turning group on forces 10 s) with no explanation of why.
9. **Compose screen is plain** (07): after the frame step the guest lands on a bare form; the photo is small and the
   caption box is easy to miss. The consent line is long and tiny.
10. **Sent screen lists four equal buttons** (11); the Story share, which is the thing most worth doing, looks the same
    as "Lihat dinding".
11. **Dashboard is one long scroll** (19 to 22): settings, quiz, throwback, ZIP, reel, voice, then moderation. The quiz
    textarea is narrow and tiny (20) because it lacks the field styling. The pipe-separated quiz format is hard for
    non-technical couples.
12. **Package-gated panels read as errors** (21): "tersedia dalam pakej Kenang Penuh" appears in the middle of the
    dashboard as a dead card.
13. **Slideshow ticker and the top-right badge say the same thing** (16) and the badge reads "Alya & Akmal menambah
    gambar" for the couple's own throwback photos.
14. **Report with a single hour shows one huge bar** (25) until there is real spread; the stat grid leaves an empty cell.
15. **Standee preview is a small card in a big empty page** (23); the real value is the print result.
16. **Inconsistent tone of the grey background and the column**: on desktop the phone-column look is accidental; there
    is no deliberate desktop layout for the wall or the dashboard.
17. **Colour details disagree**: the card-tone line colours differ between CSS and the canvas images; the red accent is
    used for both primary actions and "danger-ish" shutter, and the quiz/status greens and reds are outside the theme.
18. **No loading and no skeleton states**: the wall and landing show nothing until data arrives.
19. **Emoji as icons**: 💬 📲 ☺ 🏅 sit next to a custom SVG icon set and differ in weight and colour across platforms.

20. **The hero ignores the theme** (31, 32, 33): the blurred hero background is the same green and pink in royal gold,
    lover and glasshouse, so only the buttons and paper strip change. In the `full` layout (31) the names and eyebrow
    are dark grey on a mid-green blur and are hard to read.
21. **Story card contrast** (72): the date is the accent colour on dark green, small, and sits tight under the script names.
22. **Large text breaks the wall header and cards** (61, 62): the page title wraps to two lines, the tab row cuts off
    "Suara" and beyond, and the challenge tag becomes a big oval that crowds the card.
23. **The album treats a video's text as a wish** (69): a video message caption ("Ucapan video") is printed as a wish card.
24. **Standee sizes look identical on screen** (23): A4, A5 and A6 show the same preview; only the print changes.
25. **Couple-written text is never translated** (64, 65): English guests still see Malay challenge and quiz text with no hint.
26. **Staff and couple sign-in are bare** (35, 36) and the Studio form (38, 39) is one long plain list with colour pickers
    labelled "ink / accent / soft / paper" in English.
27. **Pending cards in the dashboard are noisy** (41): audio players, buttons and tags crowd each card; no bulk
    reject and no preview of what "ink" colours mean.
28. **The reel panel gives no sense of time or size before it starts** (42): it says "2 minit" but not the file size or
    that the clip count may be capped.

## Fixed during this pass
The highlight reel lost its 2.5 s title card in the recording: the browser's recorder held back all video until the
audio track produced its first sound, and the track stayed empty until the first clip. A muted tone now keeps audio
flowing from the first frame (`src/lib/reel.js`); cards and photos also drift with a slow 4 percent zoom so the recorder
never sees a perfectly still picture. Verified: a 10 s reel now starts with the title card.

## Opportunities (ranked by guest value)
- A **bottom-pinned primary action** on the camera, tabs, and wall (Tambah) so one thumb does everything.
- A cleaner **memory card**: media first, one caption line, a single compact reaction control (long-press or tap to
  open the picker, show top two emoji and total), comments behind a count.
- **Make the wall feel like the invitation card**: use the theme's motif (leaf sprigs, gold flourishes, hearts) in
  headers, empty states and dividers, not only on the generated photo frames.
- A **hero moment on the sent screen**: show the finished polaroid large with a confetti or badge animation and make
  "Kongsi ke Story" the main button.
- A **guided camera**: one screen with the view, shutter pinned at the bottom, frame carousel as swipeable thumbnails
  over the view, group mode inside a "more" sheet.
- **Challenge cards** instead of chips: a small stamp-card showing progress (2/3), tap to start that challenge.
- **Dashboard split into tabs** (Ringkasan, Tetapan, Kuiz, Muat turun) with a visual quiz editor (add a question, tap
  the correct answer) instead of the pipe format; a "day-of" mode that shows only live counts and the hide controls.
- **Desktop layouts** for the dashboard and report (they are used on laptops after the wedding).
- **Slideshow** designs for 16:9: a split layout (photo left, name, wish and reactions right), animated reaction burst
  when someone reacts, and a "who is here" counter. Keep text readable from 5 metres.
- **Skeleton loaders** and an offline queue indicator for uploads on weak signal.
- A **print-first redesign of the standee and album** (bleeds, crop marks, more templates per theme).
- **Dark mode** for the guest app (receptions are often dim) while keeping theme colours.
