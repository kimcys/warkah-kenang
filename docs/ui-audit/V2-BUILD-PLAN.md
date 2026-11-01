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

## Things to settle before building (I will not guess these)

1. **Demo couple date.** The design uses 26.06.2026 and `warkah.web.app`; the app's demo and the TV start screen use 16.10.2026 and `kenang.aimanhakimcy.com`. Pick one date; I would keep 16.10.2026 or whatever you prefer, and always use the real domain.
2. **Create wedding says "6 questions" in the text but "1 of 8" in the progress.** Which is it? Today's form asks for: names, date, venue, event name, custom link. I will keep the same fields (no backend change) unless you say otherwise.
3. **Staff activation shows search by phone and booking code and "Pasangan menerima SMS dan e-mel".** The API today finds by e-mel, slug or id and sends e-mel only. SMS and phone/booking-code search are **new backend features**. Decide: build them (needs an SMS provider and a new field) or keep search by e-mel, slug and id and e-mel only. I recommend keeping today's behaviour for this round.
4. **Laptop guest page uses the microphone and drag-and-drop.** Voice on a laptop is not in the app today. I will build drag-and-drop (small) and the mic prompt only if you want it; otherwise voice stays "from your phone" with the QR.
5. **Sound.** The design has a chime, a seal thump and a shutter click but no audio files. I need three short audio files you are licensed to use (or I synthesise them with the Web Audio API, which is license-free and tiny). I recommend synthesising. Off by default, one switch.
6. **Privacy and terms.** `warkah-legal-bm.js` was typed by hand from screenshots and Claude Design says to check it. The app's `src/lib/legal-content.js` stays the source of truth; I will only restyle it. English legal text: still not provided.
7. **Counters and "live" strip on the public site** use clearly marked sample figures labelled "Contoh", with a slot for real numbers after launch. No invented totals.
8. **English copy** written by Claude Design needs your review before it ships.
9. **Known unfinished items Claude Design reported:** TV arrival has the item rising about half a second late; not tested at 390 and 1440 px, in English, wall drag and flick, wall close-up, QR flip and scan, pricing, legal pages; the other eight pages only got "targeted edits" with the icons and motion. I will treat the prototypes as direction, verify each in a browser as I build, and report anything that does not work.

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

### Phase 1. Guest hero moments (the core loop)
Opening A (2.4 s, skippable) on the landing, with the cover photo filling the screen and staying as the top image. Camera as a full screen: swipeable frames, arrows, frame and names in the shot, mode tabs, locked modes, shots-left, flash and timer chips. Send B (postmark and "Peti kenangan", 1.95 s) with the request starting at the tap. Thank-you develop. One shot from landing to thank-you: transitions between the screens with the View Transitions API where supported, a plain fade otherwise. Real-phone items from `docs/PHONE-TEST.md` apply here.

### Phase 2. The wall as a washing line
Tali jemuran layout (three per row, sway, pegs), tap to lower a print, step through, "Letak semula". Reaction fan, memory sheet and filters kept. Arrival of a new memory on the line. Performance check with 200 memories.

### Phase 3. TV Live Wall
Start screen with the photo (done for the demo) and the envelope opening on "Mula paparan". Arrival A with the item coming **out** of the envelope for photo, wish, voice and video; dim and blur of the wall, 7 s hold, shrink onto the table, count up; new print takes a free spot. Sound switch. Keep fullscreen, wake lock and the idle behaviour.

### Phase 4. Public site v2
Home (5 sections, sticky "how it works" phone, QR flip, draggable prints, TV loop, "Hantar kenangan baharu" demo with four item types, "Cuba sendiri" opening the demo guest flow), `/harga` (the "Berapa majlis?" switch, tooltips, "Cara membayar"), `/privasi` and `/terma` restyled around the existing text. Sample counters labelled "Contoh". Verify English, 390 and 1440 px.

### Phase 5. Couple setup: Create and QR Ready
Conversational Create Wedding with the live preview card and skip. "Majlis sudah sedia" with the card coming out of the envelope, QR drawn then sealed, and the three actions. Existing API, validation, slug check and limit notice unchanged.

### Phase 6. Couple workspace
Ubah butiran (fewer boxes, live preview, colour sets, cover crop, simple save and undo), Dashboard "Menunggu anda" and "Di TV sekarang", Majlis saya shelf, Review stack mode (swipe, undo, keyboard, approve flies to the TV). The existing queue stays as the list view.

### Phase 7. Staff and guest laptop
Staff activation (search first, one result, one confirm) on today's backend unless you decide otherwise (item 3). Guest page on a laptop with drag-and-drop, mic if you choose it (item 4), and a laptop layout instead of a phone column.

### Phase 8. Quality and release
Full pass: accessibility (focus, contrast, 125 % text, reduced motion), performance on a throttled phone profile, English review list for you, bundle size report, all tests, real-phone checklist (`docs/PHONE-TEST.md` plus the new items), docs updated. Then merge `revamp-v2` to `main` when you approve.

## Order and time

0 → 1 → 2 → 3 are the product's feel; 4 is the shop window; 5 → 6 → 7 are the couple's tools; 8 is release. Each phase is roughly the size of one of the earlier phases (a day or less of work each); 1, 3 and 4 are the heaviest. Phases 2 and 3 can swap with 4 if you want the public site first.
