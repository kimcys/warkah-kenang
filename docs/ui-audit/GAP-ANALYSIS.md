# Why the build still feels flat, and what a full revamp needs

Written after phases 0 to 7 and the photo work were on staging. Screenshots are in `gap/`. "Design" means the handoff boards in `handoff/`; "built" means the app on staging.

## The short version

1. **The build is a faithful copy of a quiet design.** Layout, colour, type and copy match the boards. So the gap you feel is mostly *not* build mistakes.
2. **The design itself is conservative.** Its own motion spec (Step 11) says: transform and opacity only, 120 to 520 ms, "motion never blocks", ceremonies only four times, no heavy libraries. That is a safe, polished system. It was never going to feel "impressive". The boards are also mostly static screens with grey placeholder boxes where photos go.
3. **Where the build falls short of even that design**: the camera, the frame choice, the TV start, the wall's physical feel, the couple's laptop screens, and every place that shows placeholder art instead of real photos.
4. **The test photos are hurting every screenshot.** The green wedge "photo" and the cartoon silhouettes make real screens look cheap. With real wedding photos the same layouts look far better (the home hero and the TV start screen now prove it).

So a full revamp needs a **new, bolder brief** (section 5), not only a rebuild of the old one.

## 1. Side by side: design vs built

| Screen | Image |
|---|---|
| Guest landing | `gap/compare-landing.jpg` |
| Camera | `gap/compare-camera.jpg` |
| Wall | `gap/compare-wall.jpg` |
| Thank-you | `gap/compare-thanks.jpg` |

Design is on the left, built on the right in each image.

### Guest landing
- Design and build match in structure. The build adds the envelope art (good), but the **recent prints are placeholder squares**, so the page has no emotion until real photos arrive.
- The page is a stack of boxes (envelope, button, strip, chip, row). Nothing leads the eye or builds a moment. It reads as a form, not a letter.

### Camera (`gap/compare-camera.jpg`)
- Design: mode tabs (Gambar, Jalur, Boomerang, Video), a **swipeable frame carousel with dots and the frame caption inside the viewfinder**, flash, timer, group, a gold border, shots-left pill.
- Built: a **row of small frame thumbnails** under the viewfinder, no swipe, no tabs, modes hidden on another page ("Cara lain"). The frame is not felt as part of the camera.
- The camera is the product. It is the screen that most needs a real redesign and real hardware testing.

### Wall (`gap/compare-wall.jpg`)
- Design: prints tilted like a table of photos, a "new" ring on your own post, reactions on the print.
- Built: close, but the prints look like cards with a frame pattern. No depth, no paper shadow variation, no change of scale, so it still feels like a feed.

### Thank-you (`gap/compare-thanks.jpg`)
- Close to the design. The ceremony (photo developing) exists but is small and quick; it is a short fade, not a moment people will want to show friends.

### Couple screens (laptop)
- `gap/built-editor-laptop.jpg`, `gap/built-queue-laptop.jpg`: clean forms and lists, correct, but **plain**. The editor is a long form; the preview is below the fold. The review queue is two columns of identical rows; the keyboard hints are small.
- The design boards for Step 6 and 7 are also mostly forms and lists. Nothing there promises delight.

## 2. What is implemented in motion today

- **12 CSS keyframes** in `src/style.css`: `breathe`, `fill`, `gin`, `sampulBreathe`, `develop`, `develop-warm`, `print-land`, `fade-in`, `fan-open`, `chip-in`, `seal-press`.
- Envelope open/close/send/fail sequences, the photo developing, a print landing on the wall, the reaction fan, a language fade, scroll reveals on the home page, and the seal press on one button.
- **Not present anywhere**: shared-element or page transitions (no View Transitions), spring or physics-based gesture feel, swipe between frames in the camera, haptics, scroll-linked motion, parallax or depth, sound, celebratory moments (confetti, wax-drip, ink), any animated illustration, a real "arrival" show on the Live Wall.
- Gestures exist only in the wall (long-press) and the review queue (swipe). Most screens are tap-only.
- Reduced-motion is handled (5 media queries) which is correct, and should stay.

## 3. Gap list, by impact

Priority A = most of what you feel, B = clear improvement, C = polish.

| # | Gap | Where | Pri |
|---|---|---|---|
| 1 | Real photos instead of placeholder art everywhere (demo event, wall, thank-you, queue). Needs a proper demo set, not green wedges. | All guest screens | A |
| 2 | Camera: swipeable frame carousel in the viewfinder, mode tabs, frame caption inside the shot, live preview of the frame while shooting | Camera | A |
| 3 | Page-to-page transitions: landing to camera to frame to sent to thanks should feel like one continuous letter, not five pages | Guest loop | A |
| 4 | The "send" moment: seal and send is 1.3 s and small. It should be the signature moment (bigger, more physical, a sound or haptic option) | Send, thanks | A |
| 5 | TV start: spec says a 1.8 s ceremony (cover dims, envelope opens, first memory settles). Built: a plain start button and a cut. Live Wall arrivals are also simple. | TV | A |
| 6 | Wall feels like a list of cards. Needs depth: varied print sizes, shadow and tilt rhythm, a "table" surface, new arrivals dropping in with settle | Wall | A |
| 7 | Couple editor: preview beside the form on laptop and sticky; autosave state visible; colour set chooser as real swatches; cover crop as a direct-manipulation tool | Editor | B |
| 8 | Review queue: swipe works, but cards do not show the memory large; the day-of experience (many items fast) needs a "stack" or "tinder" mode on phone | Queue | B |
| 9 | Dashboard summary: numbers only. A live "room" view (arrivals ticking in, who is contributing) would feel alive | Dashboard | B |
| 10 | Home page below the hero is standard marketing blocks. Needs a scrolling story with the phone and TV moving as you scroll | Home | B |
| 11 | Loading skeletons exist but are plain; no paper or ink feel while waiting | All | C |
| 12 | Sounds and haptics (seal press, shutter, arrival) behind one switch | All | C |
| 13 | Dark halls: works but is a palette swap, not designed as an evening version | All | C |

## 4. Why the build did not feel impressive (honest causes)

- **Brief ceiling.** The design said "motion never blocks a tap" and "transform and opacity only", so I built nothing richer. I followed it faithfully.
- **No real content.** Seed data is placeholder art. Motion and layout can't impress on grey boxes.
- **Never tested on a real phone.** Camera feel, swipe and scroll smoothness are unverified (the real-phone checklist in `docs/PHONE-TEST.md` is still owed).
- **Many screens, equal effort.** Twenty-odd screens got the same treatment; none got a hero treatment except the home hero and the envelope.
- **Unit of work was a screen, not a journey.** Each phase finished a set of screens; nobody designed the *transitions* between them.

## 5. Brief for a full revamp (to give the designer)

Keep: brand palette, type, seal, the letter idea, Bahasa first, no app and no account, accessibility and reduced-motion.

Change:

1. **Raise the ceiling on motion.** Allow richer ceremonies (up to 2.5 s, still skippable), View Transitions between pages, spring physics on gestures, parallax depth on the wall and the home page, optional sound and haptics. Allow animated illustration of the envelope, wax, ink and paper (Lottie or SVG with the Web Animations API is fine if the budget holds).
2. **Design journeys, not screens.** Storyboard each of the nine flows as one continuous shot with every transition drawn (what stays on screen, what moves, how long).
3. **Pick three hero moments and over-invest**: opening the letter (guest), sealing and sending (guest), the arrival of a memory on the TV (hall). Everything else stays calm.
4. **Design with real photos**, not grey boxes. Use the real set of the couple (permission given for the demo), in portrait and landscape, so the designer sees how the frames, prints and wall actually look.
5. **Camera redesign** as a first-class screen: full-bleed viewfinder, swipe frames, mode tabs, strip and timer states, permission-denied and offline states.
6. **Couple side on laptop** as a real workspace: persistent live preview, direct manipulation (crop, reorder frames by drag), a live-event "room" view, keyboard-first review.
7. **Prototype on a phone**, not in a design canvas: the designer should ship a clickable prototype that runs in a mobile browser at 60 fps, so feel is judged on hardware.
8. **Performance budget**: first guest paint under 2 s on 4G, motion at 60 fps on a 3 GB phone, total JS under the current size plus one animation library at most.

## 6. What I can do next

- **Quick wins now, no new design** (about 1 to 2 days): a real demo photo set across the demo event, camera frame swipe and mode tabs, View Transitions between guest screens, TV start ceremony per spec, a heavier "send" moment.
- **Full revamp** (needs the new brief in section 5): rebuild the guest loop and the couple workspace as journeys, with a real prototype first.

Recommended order: do the quick wins (they also tell you whether the bolder direction suits real phones), then run the new brief with the designer using real photos.
