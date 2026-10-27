# Prompt: redesign Warkah Kenang end to end (v2: on-brand, intuitive, animated, original)

Paste this into Claude Design (or hand it to a designer) together with three files: `warkah-kenang-ui-audit.zip` (the contents of `docs/ui-audit`), `Company Profile.pdf` and `Logo.zip` (both in `docs/`).

---

You are the lead product designer for **Warkah Kenang**, a Malaysian wedding memory wall. Redesign the **whole interface: every screen, every flow and every state**, on phone and laptop. The result must be **intuitive, alive with purposeful motion, genuinely interactive, original (not generic "AI-made" UI), and unmistakably Warkah**: built on the company's own logo, colours, type and voice. You are redesigning look, structure and interaction, not inventing features.

## 1. Read first (attached)
1. **`Company Profile.pdf`**, section 02 *Identiti jenama* (pages 3 to 5): the brand idea, logo set, colours, typography, usage rules, voice. This is law (section 3 below repeats the essentials).
2. **`Logo.zip`**: the real logo files (`svg/` and `png/`, plus `preview.png`). Use these files; never redraw or retype them.
3. **The audit bundle:** `README.md`, `01-system-map.md` (users, routes, packages, rules), `02-design-system.md`, `BRAND-SPEC.md` (the brand rules and where the app departs from them), `03-flows.md` (nine journeys), `04-behaviours.md` (what stills can't show), `05-findings.md` (the 18 opportunities), and the seven catalogues (181 screenshots, 148 screens). Treat the screenshots as the current truth; photos in them are placeholders.

## 2. The product
Guests scan a QR code at a Malaysian wedding, open a phone web page (no app, no account, no password), take a framed photo or record a wish, voice note or video, and it lands on a shared memory wall and a TV display. The couple sets it up before the day (colours, cover photo, camera frames, QR sheet), barely touches it on the day (approve, close uploads, run the TV wall), and keeps the album, report and downloads afterwards. Warkah staff activate paid packages by hand for now. It must feel like part of the couple's invitation card, work in a loud hall on a mid-range phone, and be usable by grandparents.

## 3. The brand (from the company profile; non-negotiable)
- **The idea:** *warkah* means letter. The brand is **the moment of opening a letter: a maroon wax seal, cream paper, handwriting.** Tagline: *"Setiap jemputan, satu kenangan."*
- **Colours (exact):** Marun lilin `#6B2119` (logo, headings, buttons; the main colour), Emas `#B98A3E` (**thin lines and accents only, never large areas**), Krim `#F5EDE0` (main background), Taupe `#A88D72` (tagline, small text), Dakwat `#2B1B18` (body text). Derive every other tint from these five; do not add unrelated greys or blues.
- **Type:** the wordmark "warkah" is **hand-drawn lettering, not a font**: logo files only. **Cormorant Garamond** (500 and italic) for headings and names; **Jost** (400 and 500) for body text, buttons and prices, with letter-spaced uppercase labels.
- **Logo files and where they go:** `warkah-primary` (website header, covers); `warkah-stacked` / `warkah-reversed-maroon` (posters, dark backgrounds); `warkah-seal` / `seal-cream` (3D seal: **screens and images**, hero, profile); `warkah-seal-w` / `app-icon` (the "W" seal: app icon, small sizes); `warkah-seal-flat` / `mark-onecolour-*` (**stamps, emboss, one-colour and cheap printing: the printed QR sheet, photo strips**); `warkah-wordmark` in maroon / ink / cream / white (titles, on pictures); `warkah-mark-small-*` and favicon (**below 64 px**: the word in the seal is unreadable small); `warkah-footer-credit` light and dark ("Kad oleh warkah · warkah.web.app").
- **Rules:** on a client's card **only the footer credit carries the Warkah brand; the card follows the couple's own theme** (so guest pages belong to the couple, not to Warkah). Warkah's own surfaces are the marketing site, sign-in, the couple's tools and the staff page: those carry the full brand.
- **Voice:** warm, courteous Bahasa Malaysia like a letter, with a little natural English. No heavy slang, no pushy sales lines. Model: *"Tuan/Puan, warkah anda sedia untuk dikongsi."* Audience: couples aged 25 to 35 on Instagram, Threads and TikTok, and their families.
- **The current app breaks several rules** (Montserrat everywhere; gold used as fills; many off-palette neutrals; the seal and the letter idea barely used). Fix all of them. The couple's colour sets still override the palette on guest pages; the default set "Emas diraja" is the brand palette.

## 4. Creative concept: "the letter"
Build one idea all the way through instead of decorating a generic app: **everything is paper, wax, ink and handwriting.** Propose how it shows up, for example (you may do better):
- **Opening:** the guest's welcome is an invitation that opens: seal pressed, flap lifts, card slides out. The TV wall's start screen likewise.
- **Sending:** a memory is **sealed with wax** (a stamp press with a tiny settle) and drops into the wall; the thank-you is a photo that **develops**.
- **The wall as a table of prints and notes**, tilted, overlapping, pinned or taped, not a uniform masonry grid; wishes on real paper tones; voice notes as small reels.
- **Approval as handling paper:** approve stamps a seal; hide tucks a card away; delete tears off.
- **Ink for emphasis:** selected tabs and progress drawn like a pen stroke; occasional handwritten accent (from the brand's lettering, used sparingly).
- Each couple's colour set and decoration (botanical, paper, songket) gives the same letter its own **personality**.
Keep it ceremonial, tactile and Malaysian: songket, botanical and paper-grain motifs with intent. No literal clip-art.

## 5. Intuitive: measurable bars
- **One obvious primary action per screen**; secondary actions visibly secondary. Words beat icons; every icon has a label or a tooltip.
- **Guest loop:** scan to a framed photo on the wall in **4 taps or fewer and under 30 seconds**, with no explanation needed. Time a first-timer against your prototype in your head and say where they would hesitate.
- A couple can **set up an event end to end without help**; the dashboard answers "what do I do now?" at a glance.
- No dead ends: every empty, error, limit and offline state says what happened and what to do next.
- **Prefer undo to confirm** for reversible actions (approve, hide, close uploads); confirmation only for the irreversible (delete, activate a paid package).
- Progressive disclosure: advanced settings (frames, Live Wall, own colours) never crowd the first view.

## 6. Interactive: make it feel handled, not clicked
Design direct manipulation where it removes steps: **swipe between camera frames**; drag, pinch and zoom to crop; drag to reorder frames and quiz questions; **swipe to approve or hide in the review queue** (with undo) plus long-press multi-select; hold-to-record voice; place stickers by dragging; reactions as a long-press fan; pull to refresh the wall; haptic taps on send and approve (where supported); live previews everywhere (the editor's phone frame, the QR sheet, the frames on a sample photo); inline editing; keyboard shortcuts and hover affordances on laptop (J/K through the queue, A/H to approve or hide, F for fullscreen). Show the **optimistic state** of every action (it feels instant, then settles), and the **loading** state as paper skeletons, not grey spinners.

## 7. Motion system
- **Purposeful only.** Motion explains cause and effect, shows hierarchy, or delivers a small moment of delight tied to the letter idea. Never motion for its own sake, never blocking a task.
- Define tokens: durations (micro 120 to 180 ms, standard 240 to 320 ms, ceremony 500 to 900 ms for the seal and open moments), easings (one calm standard curve, one gentle spring for settle), stagger rules, distance rules.
- **Performance:** transform and opacity only; smooth on a mid-range phone; no layout-shifting animation; keep the camera and TV wall at a steady frame rate.
- **Reduced motion** is a first-class design: provide the static equivalent of every animation (state change shown by colour, position or a short fade), not just "off".
- The TV wall's motion is **slow and ambient** (read across a hall); new memories arrive with a clear but gentle entrance.
- Deliver motion as **specs a developer can build**: trigger, element, property, duration, easing, delay, end state, reduced-motion fallback (CSS or small JS; no heavy libraries).

## 8. Anti-slop rules (reject any of these)
No purple-to-blue gradients, glass-morphism, glowing blobs or sparkles; no uniform grid of identical rounded cards with icons in coloured circles; no emoji as decoration; no stock illustrations or generic 3D shapes; no centred hero on a gradient with two buttons; no "everything is `rounded-2xl` with a soft shadow"; no lorem ipsum or placeholder marketing copy ("Revolutionize your…", "Seamlessly…"); no Inter/Roboto-by-default type; no dark-mode-by-default; no fake dashboards with meaningless charts. Instead: **real brand assets, real copy in BM and EN, editorial typography with scale contrast, asymmetric layouts with intent, tactile material (paper, wax, ink, thread), restraint (gold only as hairlines)**, and details that could only belong to this product. Include a short **"slop check"** table in your handoff: for each rejected pattern, where you deliberately avoided it.

## 9. Scope: cover all of it
Both devices where a page is used on both. Guest pages stay **one phone-width column even on a laptop**; the couple's pages need a **deliberate laptop design**.
1. **Public site:** home (show the real product: a phone with the wall, a TV with the Live Wall), pricing, privacy, terms.
2. **Sign-in and first run:** email-code sign-in, create-first-event with validation, "your event is ready" (QR, link, code).
3. **Couple account:** my weddings, create wedding, add event, link and QR, **the editor** (details, six colour sets plus own colours, four decorations, live preview, one-link-for-all-events, event cards with cover photo and crop, time, place, hashtag, greeting, welcome-screen switch), upgrade page (manual payment via WhatsApp), payment result pages.
4. **Event dashboard:** summary, review queue and memory sheet, quiz editor, downloads, settings (approval modes, thank-you note, uploads switch, Live Wall settings, ten camera frames and own-frame upload, throwback photos), confirm dialog.
5. **Tools:** QR designer (3 steps, 6 looks, 4 sizes, print enquiry), report, keepsake album, **Live Wall** (start, gallery, single, idle).
6. **Warkah staff:** wedding list, search, activate package.
7. **Guest:** welcome, landing, wedding hub, join by code, choose how to share, camera (frames, timer, group, strips of 1 to 6 photos with a choice of layouts), upload and frame step, send, thank-you, wish card, voice, video, boomerang, wall (tabs, memory sheet, reactions, comments, challenge board), quiz, and **every edge state** (photo limit, uploads closed, offline, wall closed, not found, wrong code, empty wall).
8. **The couple's screens in English** (BM | EN switch).
Also: **print products** (QR sheet in six looks and four sizes, album, report; use the flat or one-colour seal here) and the **ten photo frames** (drawn in code, in the couple's colours).

**Flows to prototype end to end:** visitor to first event; couple designs the event; guest sends a photo; guest sends a wish, voice note or video; guest cannot send (limits, closed, offline); guest browses wall and quiz; the day itself (review, close uploads, TV); printing before and keeping after; upgrade and staff activation.

## 10. Constraints you must keep
No password, no app, no guest account. The couple's colour set flows through the guest page, frames, QR sheet, wall and TV (four variables: main, accent, soft, paper), and own colours must keep cream text readable on the main colour. **Bahasa Malaysia first, English second**; BM | EN and large-text (A+, 125%) switches keep working without breaking layouts. Limits are told **before** the guest does the work; a retried send never duplicates; the send button is never left locked. Approval modes, uploads open or closed, and package gating (free: 10 photos, 1 frame, no video; Warkah RM79; Penuh RM149) stay visible. The event link is permanent (printed on QR codes). Accessibility: 44 px targets, 4.5 : 1 contrast, visible focus. Mid-range phones on weak signal. The TV wall is 16:9, read across a hall. Printed outputs are one sheet per page, acceptable in black and white. Frames and the QR sheet are drawn in code, so design them as shapes, borders, patterns, type and simple ornaments.

## 11. Opportunities to solve (from the findings)
A calmer landing hero (one voice, not four messages); the choose screen leading with the main action; a quieter, easier-to-scan wall; a lighter send screen; a thank-you moment that invites more; status pages in the event's own look; a camera that feels part of the same product; couple tools in a neutral Warkah chrome with the theme only in previews; a compact dashboard header with an account menu; editor and settings organised by purpose, with sub-navigation on phones; one vocabulary per language (Live Wall / Persembahan / Slideshow, Dinding / Wall, Standee / Reka kod QR); "preview first, controls beside it" used everywhere; the wax seal, songket and botanical motifs used with intent; empty states with character.

## 12. How to work
1. Summarise back in 10 lines and ask **at most five questions** (only what truly blocks you).
2. Propose **two or three directions**, each a different take on "the letter", applied to three hero screens (guest landing and its opening, the camera or frame step, the couple dashboard on a laptop), **with their key motion described**. Wait for a choice.
3. Build the **design system** on the brand: tokens mapped to the app's CSS variables, the brand palette and derived tints, the Cormorant Garamond + Jost scale, spacing, radii, elevation, iconography, motion tokens, and every component in all states (default, hover, focus, pressed, disabled, loading, error, empty).
4. Design every screen in section 9, both devices, every state in the catalogues, both languages for couple screens.
5. Prototype the nine flows **with the motion and interactions of sections 6 and 7**.
6. Keep a **coverage table** (screen, states, devices, motion, done) against the 148-screen list.
7. Any **functional change** goes in a separate "proposals" list with the reason; never silently add features.

## 13. Deliverables
Design system; all screens and states labelled with route and catalogue name; clickable, animated prototypes of the nine flows; print layouts and the ten frames; the TV wall; **motion specs** and **interaction specs** (gesture, feedback, undo, keyboard); per-component handoff (spacing, sizes, states, BM and EN copy, the CSS class or variable it replaces); a **brand-compliance table** (each rule in section 3, where it is met); the **slop check** (section 8); a one-page rationale mapped to the 18 opportunities.

## 14. Acceptance
Every audited screen and state has a redesign; the palette, type, logo and footer-credit rules are followed exactly (no gold areas, no retyped wordmark, correct logo file at each size, only the footer credit on guest cards); the guest loop is four taps or fewer; every animation has a purpose, a spec and a reduced-motion fallback; swipe, drag, long-press and keyboard interactions are specified; contrast, 44 px targets and 125% text pass; a couple's colour set visibly re-themes guest page, frames, QR sheet and TV; nothing in section 10 is broken; every functional change is a proposal; none of the slop patterns in section 8 appear.
