# v2 build plan (from "Warkah Kenang final.zip")

Source: `docs/Warkah Kenang final.zip` (Claude Design export, 700 files). The v2 files are 14 prototypes plus `warkah-ui.js` (icons, toast), `warkah-legal-bm.js` (legal text) and 10 photos. Everything older (`Step 1–12`, `Guest*`, `Warkah ... Prototype` without "v2") is superseded and is not built from. The prototypes are HTML templates for a design tool (`x-dc`, `{{ }}`), so they are rebuilt in the app's own vanilla JS, not copied.

## What is in the final design

| Area | v2 file | What it specifies |
|---|---|---|
| Shared | Icons and Motion, `warkah-ui.js` | 41 icons on a 24 px grid, 1.75 px rounded stroke, lightly irregular; sizes 16/20/24/32; no circles or tiles behind icons. 10 motion rules: press (scale .97, 90 ms), hover (lift 1 px, 160 ms), focus (2 px maroon ring, 3 px offset), success tick (draws 360 ms), toast (rise 18 px, 380 ms spring, holds 2.4 s, one at a time), ink line (draws 900 ms), floating paper (6 s loop, ±8 px, ±2°), parallax (back 4 px, front 12 px, 500 ms), section entry (rise 24 px, 700 ms, 60 ms stagger), ceremonies (up to 3.6 s, always skippable). Reduced-motion fallback written for each. |
| Guest | Guest Heroes | Open A (seal breaks in two, flap opens, card rises, cover photo fills the screen, 2.4 s). Camera full screen (swipe or arrows for frames, frame and names inside the shot, mode tabs with Boomerang and Video locked, shots left, flash and timer). Send B (print flips to a postcard back, postmark "Cop pos", drops into "Peti kenangan", 1.95 s). Thank-you "develops" from sepia. One sound and haptics switch. |
| Guest | Wall Table | B "Tali jemuran": prints pegged on a line, three per row, gentle sway; tap lowers a print to view it, then step through; "Letak semula". |
| Hall | TV Arrival | A: envelope from the guest rises, seal breaks, flap opens, item comes **out of** the envelope (photo, wish, voice, video), wall dims and blurs, 7 s hold, then shrinks onto the table and the count goes up. New print takes a free spot; others stay put. Sound switch (chime, seal thump). |
| Guest | Guest Laptop | Guest page designed for a laptop: drag a photo in, mic permission for voice, name field, count of memories. |
| Couple | Create Wedding | One question at a time with a live preview card; skip and fill later; goes on to "Majlis sudah sedia". |
| Couple | QR Ready | "Kad QR keluar dari sampul" (3.2 s): QR drawn left to right then sealed; buttons appear after: Kongsi WhatsApp, Lihat halaman tetamu, Buka paparan TV. |
| Couple | Ubah Butiran | Live preview of the guest page, TV and cover; "Warna majlis"; Simpan and "Buang perubahan"; saved toast. |
| Couple | Dashboard | Leads with "Menunggu anda" (approve or hide inline), "Di TV sekarang", then tools. |
| Couple | Majlis Saya | A shelf of invitations, one per wedding, "Cipta majlis baharu". |
| Couple | Review Stack | One memory at a time, oldest first; swipe right = approve (flies to the TV within 5 s), left = hide; undo; "Semua sudah disemak". |
| Staff | Staff Activation | Counter search (name, phone, e-mel, booking code), package, payment, phone; "Hantar pautan semula"; success and no-match states. |
| Public | Public Site v2 | Home in 5 scroll sections (letter hero, table card and standee, phone with the wall, TV loop, four steps and closing). Sticky "how it works" phone, QR flip, draggable prints, "Hantar kenangan baharu" demo, "Cuba sendiri", pricing with "Berapa majlis?" switch and feature tooltips, "Cara membayar", privacy and terms with section list. |

## Decisions (confirmed by the user)

1. **Demo couple date: 20.06.2026**, hashtag #AimanAlyana2026, real domain `kenang.aimanhakimcy.com` everywhere (the design's `warkah.web.app` is not used).
2. **Create wedding follows the design's one-question-at-a-time flow with today's fields**: both names (panggilan), event date (a native date input), venue (optional), event name, custom link (optional). No backend change.
3. **Staff page keeps today's behaviour** this round: search by e-mel, link or id; e-mel only. No SMS, no phone or booking-code search.
4. **Voice recording on laptops and phones.** Laptop uses the browser microphone with a permission prompt and a clear denied state, and the same 60 s limit. Needs a recording format that works in Safari (audio/mp4) and Chrome (audio/webm); server accepts both if it does not already (to check in Phase 7).
5. **Sound is generated in code** (Web Audio API), license-free and tiny, one switch, off by default, stored on the device. Planned sounds, all synthesised: seal thump, paper rustle (letter opening), shutter click, postmark stamp thud, "plop" into the slot, soft chime (TV arrival), gold ting (approve and toast success), countdown ticks for the camera timer, start and stop blips for voice recording. No background music.
6. **Still open and owed by the user:** privacy and terms stay in the app's own wording (restyle only); English legal text not provided; English copy written by Claude Design needs the user's review; counters and the live strip use clearly marked sample figures labelled "Contoh".
7. **Known unfinished items reported by Claude Design:** TV arrival item rises about half a second late; not tested at 390 and 1440 px, in English, wall drag and flick, wall close-up, QR flip and scan, pricing, legal pages; the other eight pages only got targeted edits. Prototypes are direction; each is verified in a browser as it is built.

## Rules for the build (same as before)

- Work on a branch `revamp-v2`, merge to `main` only after you have tested on a real phone. Each phase is committed; **deploy to staging only when you say "deploy to staging"**.
- No change to guest data, the API contract or payments unless a phase says so. Guest flows must keep working at every commit (the live camera, offline queue, duplicate-safe retry, the 10 photo limit notice).
- Transform and opacity only for motion, a skip on every ceremony, reduced motion respected, 44 px targets, 4.5:1 contrast, 60 fps target on a 3 GB phone. Bundle budget: no new animation library; the icon set and sound are inline code.
- Real couple photos only through the R2 `site/` pipeline (`scripts/site-photos.py`) with the credit "Aiman & Alyana"; the 10 files in the zip are copies and are not used directly.
- Keys, rotation and legal tasks from the earlier list are unchanged and still owed by you.

## Phases

Each phase ends with: tests and type check green, a browser run-through at 390 and 1440 px in BM and EN, a screenshot set for you, a commit. Same rhythm as before: you say "start phase N", then "deploy to staging".

### Phase 0. Foundations
Port `warkah-ui.js` icons into `src/lib/icons.js` (one `icon(name, size)`), replacing the current icon helper everywhere without changing screens yet. Motion tokens and the 10 rules as CSS variables and small helpers (`press`, `ink line`, `float`, `parallax`, `reveal`) with the reduced-motion fallbacks. Toast component (one at a time, 2.4 s, `role=status`). One sound-and-haptics switch (off by default, stored on the device) with synthesised chime, thump and shutter. Add the extra photo slots to `scripts/site-photos.py` (cake, hands, park, pelamin wide, black-and-white steps) and upload. Commit the v2 design files to `docs/ui-audit/v2/` (without the 2.5 MB screenshots and the 884 KB duplicate photos). Icon review board page for you to sign off (internal route, not linked).

### Phase 1. Guest hero moments (the core loop)  [built on branch revamp-v2; see docs/PHONE-TEST.md for the real-phone checks]
Opening A (2.4 s, skippable) on the landing, with the cover photo filling the screen and staying as the top image. Camera as a full screen: swipeable frames, arrows, frame and names in the shot, mode tabs, locked modes, shots-left, flash and timer chips. Send B (postmark and "Peti kenangan", 1.95 s) with the request starting at the tap. Thank-you develop. One shot from landing to thank-you: transitions between the screens with the View Transitions API where supported, a plain fade otherwise. Real-phone items from `docs/PHONE-TEST.md` apply here.

### Phase 2. The wall as a washing line  [built on branch revamp-v2]
Tali jemuran layout (three per row, sway, pegs), tap to lower a print, step through, "Letak semula". Reaction fan, memory sheet and filters kept. Arrival of a new memory on the line. Performance check with 200 memories.

### Phase 3. TV Live Wall  [built on branch revamp-v2; the envelope on the start screen is simplified to the prints dropping onto the table]
Start screen with the photo (done for the demo) and the envelope opening on "Mula paparan". Arrival A with the item coming **out** of the envelope for photo, wish, voice and video; dim and blur of the wall, 7 s hold, shrink onto the table, count up; new print takes a free spot. Sound switch. Keep fullscreen, wake lock and the idle behaviour.

### Phase 4. Public site v2  [built on branch revamp-v2; counters are labelled samples and the real-figures slot is not built]
Home (5 sections, sticky "how it works" phone, QR flip, draggable prints, TV loop, "Hantar kenangan baharu" demo with four item types, "Cuba sendiri" opening the demo guest flow), `/harga` (the "Berapa majlis?" switch, tooltips, "Cara membayar"), `/privasi` and `/terma` restyled around the existing text. Sample counters labelled "Contoh". Verify English, 390 and 1440 px.

### Phase 5. Couple setup: Create and QR Ready  [built on branch revamp-v2; the cover photo and colour questions of the design are left to "Ubah butiran" because they need the editor's upload, so the conversation has six steps with today's fields]
Conversational Create Wedding with the live preview card and skip. "Majlis sudah sedia" with the card coming out of the envelope, QR drawn then sealed, and the three actions. Existing API, validation, slug check and limit notice unchanged.

### Phase 6. Couple workspace  [built on branch revamp-v2; Ubah butiran keeps its autosave and the real-page preview, restyled without boxes; the preview does not yet show unsaved typing]
Ubah butiran (fewer boxes, live preview, colour sets, cover crop, simple save and undo), Dashboard "Menunggu anda" and "Di TV sekarang", Majlis saya shelf, Review stack mode (swipe, undo, keyboard, approve flies to the TV). The existing queue stays as the list view.

### Phase 7. Staff and guest laptop  [built on branch revamp-v2; the rest of the memory flow (frame, name, send) still uses the narrow column on a laptop]
Staff activation (search first, one result, one confirm) on today's backend unless you decide otherwise (item 3). Guest page on a laptop with drag-and-drop, mic if you choose it (item 4), and a laptop layout instead of a phone column.

### Phase 8. Quality and release  [done: see docs/V2-RELEASE.md]
Full pass: accessibility (focus, contrast, 125 % text, reduced motion), performance on a throttled phone profile, English review list for you, bundle size report, all tests, real-phone checklist (`docs/PHONE-TEST.md` plus the new items), docs updated. Then merge `revamp-v2` to `main` when you approve.

## Order and time

0 → 1 → 2 → 3 are the product's feel; 4 is the shop window; 5 → 6 → 7 are the couple's tools; 8 is release. Each phase is roughly the size of one of the earlier phases (a day or less of work each); 1, 3 and 4 are the heaviest. Phases 2 and 3 can swap with 4 if you want the public site first.
