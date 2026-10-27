# Prompt: redesign Warkah Kenang end to end

Paste this into Claude Design (or any designer or design tool) together with the bundle `warkah-kenang-ui-audit.zip` (the contents of `docs/ui-audit`).

---

You are the lead product designer for **Warkah Kenang**, a Malaysian wedding memory wall. Redesign the **whole interface: every screen, every flow and every state**, for phone and laptop. You are redesigning the look, structure and interaction, not inventing new features.

## 1. Read first (attached)
`README.md`, then `01-system-map.md` (users, routes, packages, rules), `02-design-system.md` (what exists today), `03-flows.md` (nine journeys as screenshot strips), `04-behaviours.md` (what stills cannot show), `05-findings.md` (defects already fixed, and **18 opportunities you must address**), and the seven catalogues with all 181 screenshots (148 screens). Treat the screenshots as the current truth. Photos in them are placeholders and the camera feed is a test pattern.

## 2. The product in one paragraph
Guests scan a QR code at a Malaysian wedding, open a phone web page (no app, no account, no password), take a framed photo or record a wish, voice note or video, and it lands on a shared memory wall and a TV display. The couple sets it up before the day (colours, cover photo, camera frames, QR sheet), barely touches it on the day (approve, close uploads, run the TV wall), and keeps the album, report and downloads afterwards. Warkah staff activate paid packages by hand until online payment opens. It must feel like part of the couple's invitation card, work in a loud hall on a mid-range phone, and be usable by grandparents.

## 3. Who and where (design each for its own context)
- **Guest:** phone only, thumbs, one hand, bad light and signal, ages 8 to 80. Pages stay **one phone-width column even on a laptop**.
- **Couple:** phone on the day, **laptop for setup, printing and the TV**. Needs a real laptop design, not a stretched phone.
- **Warkah staff:** laptop, a handful of tasks.
- **Visitor:** a marketing site (home, pricing, privacy, terms) that must convert couples.

## 4. Scope: cover all of it
Redesign and deliver every screen in these areas, both devices where the page is used on both:
1. **Public site:** home, pricing, privacy, terms.
2. **Sign-in and first run:** email-code sign-in, create-first-event form with validation, "your event is ready".
3. **Couple account:** my weddings, create wedding, add event, link and QR, **the editor** (couple details, six colour sets plus own colours, four page decorations, live preview, one-link-for-all-events, event cards with cover photo and crop, time, place, hashtag, greeting, welcome-screen switch), upgrade page, payment result pages.
4. **Event dashboard:** Ringkasan (summary), Semakan (review queue and memory sheet), Kuiz editor, Muat turun (downloads), Tetapan (approval modes, thank-you note, uploads switch, Live Wall settings, ten camera frames and own-frame upload, throwback photos), confirm dialog.
5. **Tools:** QR designer (3 steps, 6 looks, 4 sizes, print enquiry), report, keepsake album, **Live Wall** for the TV (start screen, gallery, single, idle).
6. **Warkah staff:** wedding list, search, activate package.
7. **Guest:** welcome screen, landing, wedding hub, join by code, choose how to share, camera (frames, timer, group, strip), upload and frame step, send screen, thank-you, wish card, voice note, video, boomerang, wall (tabs, memory sheet, reactions, comments, challenge board), quiz, and **every edge state** (photo limit, uploads closed, offline, wall closed, not found, wrong code, empty wall).
8. **Couple screens in English:** the BM | EN switch exists on every couple page.

Also deliver: **print products** (the QR sheet in six looks and four paper sizes, the album, the report) designed as pages that print on A6/A5/A4/A3, and the **frames** guests see on photos (ten canvas frames, drawn in code in the couple's colours).

## 5. Flows to design end to end
(1) visitor to first event, (2) couple designs the event, (3) guest sends a photo, (4) guest sends a wish, voice note or video, (5) guest cannot send (limits, closed, offline), (6) guest browses wall and quiz, (7) the day itself (review, close uploads, TV), (8) printing before and keeping after, (9) upgrade and staff activation. Show each as a connected sequence with its states.

## 6. Constraints you must keep
- No password, no app, no guest account. One scan to a framed photo on the wall.
- **The couple's colour set flows through** the guest page, frames, QR sheet, wall and TV (four variables: main, accent, soft, paper). Own colours must keep cream text readable on the main colour.
- **Bahasa Malaysia first, English second**, warm courteous tone. The BM | EN switch and a large-text (A+, 125%) switch must keep working; layouts must not break at 125%.
- Limits are told **before** the guest does the work; a retried send never duplicates; the send button is never left locked.
- Approval modes (everything / wishes only / one by one), uploads open/closed, package gating (free: 10 photos, 1 frame, no video; Warkah RM79; Penuh RM149 with boomerang, strips, ZIP, highlight video, two events) must be visible in the UI as today.
- The event link is permanent (it is printed on QR codes).
- Accessibility: touch targets 44 px, text contrast 4.5 : 1 (3 : 1 for large), visible focus, respects reduced motion, works in a bright hall and in a dark one.
- Performance: mid-range phones, weak signal; no heavy imagery or scripts.
- The TV wall is 16:9, read from across a hall: large type, no small controls, hides its chrome when idle.
- Printed outputs: one sheet per page, no app chrome, colours survive black-and-white printing acceptably.
- Frames and the QR sheet are drawn in code (canvas and CSS), so designs must be expressible that way (shapes, borders, patterns, type, simple ornaments; not photographic textures).

## 7. The opportunities to solve
From `05-findings.md`: a calmer landing hero (one voice, not four messages); the choose screen leading with the main action; a less noisy, easier-to-scan wall; a lighter send screen; a thank-you moment that invites more; status pages in the event's own look; a camera that feels part of the same product; couple tools in a **neutral chrome** with the theme only in previews; a compact dashboard header with an account menu; the editor and Tetapan **organised by purpose** with sub-navigation on phones; one vocabulary per language (Live Wall / Persembahan / Slideshow, Dinding / Wall, Standee / Reka kod QR); the strongest existing pattern (preview first, controls beside it) extended everywhere; a home page that shows the real product; the wax seal, songket and botanical motifs used with intent; empty states with character; **a deliberate laptop design** for dashboard, editor, report and album.

## 8. Design direction
Warm, ceremonial, Malaysian. Think invitation card and heirloom keepsake, not generic SaaS: cream paper, wax seal, gold hairlines, songket and botanical motifs, soft print-like shadows. Current type is Montserrat; the brand profile asks for **Cormorant Garamond** for display. Propose a type pairing and justify it. Brand assets (seal, wordmarks, credits) are in the bundle's logo set. Keep it feeling like one family from the home page to the TV.

## 9. How to work
1. Summarise back in 10 lines what you understood and list **at most five questions** (only what truly blocks you).
2. Propose **two or three visual directions** applied to the three hero screens: the guest landing, the camera or frame step, and the couple dashboard on a laptop. Wait for a choice.
3. Build the **design system**: tokens (map to the CSS variables in `02-design-system.md`), type scale, spacing, radii, elevation, iconography, motion, every component with all its states (default, hover, focus, pressed, disabled, loading, error, empty).
4. Design every screen in section 4, phone and laptop, with every state in the catalogues, in both languages for couple screens.
5. Keep a **coverage table** (screen, states, devices, done) so nothing is missed against the 148-screen list.
6. Anything that needs a **functional change** goes in a separate "proposals" list with the reason; do not silently add features.

## 10. Deliverables
- Design system file/page (tokens, components, patterns, accessibility notes).
- All screens and states, labelled with the route and the catalogue name from the audit.
- Clickable prototypes of the nine flows.
- Print layouts (QR sheet looks and sizes, album, report) and the ten frames.
- The TV wall designs.
- A short handoff spec per component: spacing, sizes, states, copy (BM and EN), and which existing CSS class or variable it replaces.
- A one-page rationale: what changed and why, mapped to the 18 opportunities.

## 11. Acceptance
Every audited screen and state has a redesign; the nine flows work as prototypes; contrast, 44 px targets and 125% text pass; a couple's colour set visibly re-themes the guest page, frames, QR sheet and TV; nothing in section 6 is broken; every functional change is listed as a proposal.
