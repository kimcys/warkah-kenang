# The revamp, step by step

Paste one step at a time, in order, into Claude Design (or any design tool). Wait for the result and check the "Move on when" line before pasting the next. Each step builds on the last, so keep it all in one conversation. The full single-paste version is in [REVAMP-PROMPT.md](REVAMP-PROMPT.md).

**Attach once, at step 0:** `warkah-kenang-ui-audit.zip`, `Company Profile.pdf`, `Logo.zip`.

---

## Step 0. Ground rules and reading
```
You are the lead product designer for Warkah Kenang, a Malaysian wedding memory wall (guests scan a QR, send photos, wishes, voice and video from their phone with no app or account; couples set up, approve and print; a TV shows a Live Wall). We will redesign the whole interface in steps. Do not design anything yet.

Read the attached files: Company Profile.pdf (section 02, Identiti jenama, pages 3-5), Logo.zip, and the audit bundle (README, BRAND-SPEC, 01-system-map, 02-design-system, 03-flows, 04-behaviours, 05-findings, and the catalogues with screenshots).

Ground rules for every step:
- Follow the company brand exactly: wax maroon #6B2119 (main), gold #B98A3E (thin lines only, never areas), cream #F5EDE0 (background), taupe #A88D72, ink #2B1B18. Cormorant Garamond (500/italic) for headings and names, Jost (400/500) for body, buttons, prices. The "warkah" wordmark is hand-lettering: use the logo files only, never retype it. Below 64px use the small mark or the W seal; 3D seal for screens, flat/one-colour seal for print.
- On guest pages only the footer credit carries the Warkah brand; the page follows the couple's own colour set.
- Concept: the moment of opening a letter (wax seal, paper, ink, handwriting).
- Intuitive, with real motion and real interaction. Original: no gradients-and-glass, no icon-in-circle card grids, no emoji decoration, no stock art, no generic fonts, no placeholder marketing copy.
- Bahasa Malaysia first, English second, warm and courteous. Guests: phone-width column only. Couples: phone and a real laptop design.

Reply with a 10-line summary of what you understood and at most five questions that truly block you.
```
**Move on when:** the summary is right and the questions are answered.

## Step 1. Three directions
```
Propose three different visual directions for "the letter", each applied to three hero screens: (1) the guest landing page and how it opens, (2) the camera / frame step, (3) the couple dashboard on a laptop. For each direction describe the key motion (what moves, when, how long) and what makes it unmistakably Warkah. Keep all three on-brand (palette, type, logo rules). Show them side by side with a short pros/cons. Do not build the system yet.
```
**Move on when:** you pick one direction (or a mix) and say what to change.

## Step 2. Design system
```
Build the design system for the chosen direction. Include: brand palette plus derived tints (map to the app's CSS variables --ink, --accent, --soft, --paper), Cormorant Garamond + Jost type scale, spacing, radii, elevation, iconography, texture (paper, wax, ink), logo placement rules per context, and the motion tokens (durations, easings, stagger, reduced-motion equivalents). Then every component in every state (default, hover, focus, pressed, disabled, loading as paper skeletons, error, empty): buttons, fields, chips, tabs, cards, sheets, dialogs, toasts, the wall card, the frame thumbnail, the reaction fan. Include a "slop check" noting patterns you deliberately avoided.
```
**Move on when:** components look like one family and nothing is off-palette.

## Step 3. Guest: opening, landing, choosing
```
Design the guest entry on a phone: optional welcome screen (an invitation that opens), landing page, "choose how to share", and the join-by-code and wedding-hub pages. One obvious primary action per screen. Fix: the hero stacks four messages (make one voice), and the choose screen should lead with the main action. Show the opening animation as a storyboard with timings. Include the states: uploads closed, photo limit reached (told before the guest does any work), empty event, wall closed, not found. Show it in the default brand set and in two other colour sets.
```
**Move on when:** a guest would know what to do in 3 seconds.

## Step 4. Guest: the core loop (camera to wall)
```
Design the core loop: camera (live frame overlay, swipe between frames, timer, group mode, strips of 1 to 6 photos with a choice of layout), upload, frame step (looks, stickers), send screen, and the thank-you. Target: scan to a framed photo posted in 4 taps or fewer and under 30 seconds. Design the "seal and send" moment and the photo developing on the thank-you. Include voice note, video, boomerang, wish card, offline error, duplicate-safe retry. Make it an animated, clickable prototype and tell me where a first-time guest could hesitate.
```
**Move on when:** the prototype feels instant and obvious; fix hesitation points first.

## Step 5. Guest: the wall, quiz and states
```
Design the memory wall (replace the uniform masonry with something that feels like a table of prints and notes, still fast and scannable), tabs, reactions as a long-press fan, memory sheet with comments, challenge board, quiz (question, answered, result), and large-text (A+ 125%) and English versions. Keep tap targets at 44px and contrast at 4.5:1. Specify motion for a new memory arriving.
```
**Move on when:** it is calm, readable by a grandparent, and still alive.

## Step 6. Couple: sign-in, account and the editor
```
Design for phone and laptop: email-code sign-in, first-run create form with validation, "your event is ready", my weddings, create wedding, add event, upgrade page (manual payment via WhatsApp), payment result pages, and the editor (couple details, six colour sets plus own colours, four page decorations, live preview of the real guest pages, one-link-for-all-events, event cards with cover photo and crop, time, place, hashtag, greeting, welcome-screen switch). Use Warkah's own full brand chrome (neutral), with the couple's theme only inside previews. Organise by purpose, with sub-navigation on phones. Prefer undo to confirm.
```
**Move on when:** setup could be finished without help.

## Step 7. Couple: the event dashboard
```
Design the event dashboard on a laptop and phone: summary, review queue (swipe to approve or hide with undo, long-press multi-select, keyboard J/K/A/H on laptop; nothing pre-selected), memory sheet showing the memory itself with approve/hide/delete, quiz editor, downloads, and settings grouped by purpose (approval modes, thank-you note, guest uploads, Live Wall settings, ten camera frames with reorder and own-frame upload, throwback photos). Compact header with an account menu. Show the confirm dialog only for irreversible actions.
```
**Move on when:** the day-of tasks take two or three taps.

## Step 8. Tools and print products
```
Design the QR designer (3 steps, six looks, four paper sizes, print enquiry), the report, the keepsake album, and the ten photo frames (drawn in code: shapes, borders, patterns, type, simple ornaments in the couple's colours). Printed pieces use the flat or one-colour seal and must work in black and white and print one sheet per page. Show each look at A6 and A3.
```
**Move on when:** printed pieces look like paper keepsakes, not screens.

## Step 9. The TV Live Wall
```
Design the Live Wall for a 16:9 TV read across a hall: the start screen (one tap for fullscreen, music and keep-awake), gallery layout, single layout, idle state, music mini-player, QR corner. Large type, no small controls, controls hide when idle. Motion is slow and ambient; a new memory arrives with a clear but gentle entrance. Specify everything a developer needs.
```
**Move on when:** it reads from ten metres and feels like part of the wedding.

## Step 10. Public site, staff page, English
```
Design the marketing home (show the real product: a phone with the wall, a TV with the Live Wall; keep it on-brand and original), pricing, privacy and terms, and the staff page (wedding list, search, activate package). Then show the couple's account, dashboard and QR designer in English. The tone is warm and courteous, like a letter.
```
**Move on when:** the site sells the product without clichés.

## Step 11. Motion and interaction specs
```
Write the motion spec and the interaction spec. For each animation: trigger, element, property, duration, easing, delay, end state, reduced-motion fallback (use transform and opacity only, no heavy libraries). For each gesture: what it does, feedback, undo, and the keyboard or mouse equivalent. Then deliver clickable, animated prototypes of the nine flows: visitor to first event; couple designs the event; guest sends a photo; guest sends a wish, voice or video; guest cannot send; guest browses; the day itself; printing and keeping; upgrade and staff activation.
```
**Move on when:** every motion has a purpose and a fallback.

## Step 12. Audit and handoff
```
Produce the final checks: (1) a coverage table of every screen and state in the audit's 148 screens (screen, states, phone, laptop, motion, done); (2) a brand-compliance table (each rule from the company profile and where it is met: no gold areas, no retyped wordmark, correct logo file per size, footer credit only on guest cards); (3) the slop check; (4) an accessibility check (44px targets, 4.5:1 contrast, focus, 125% text, reduced motion); (5) a list of any functional change as a separate "proposals" list with reasons; (6) per-component handoff notes with spacing, sizes, states, BM and EN copy, and which existing CSS class or variable it replaces.
```
**Done when:** every audited screen is covered, nothing is off-brand, and proposals are separated from design.

---

**Tip:** if a step's result is not good enough, reply "keep X, change Y" rather than restarting. If the tool runs out of room, start a new conversation, re-attach the three files, paste Step 0 plus a one-line recap of the chosen direction, and continue from the next step.
