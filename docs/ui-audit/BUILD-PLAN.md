# Build plan: turning the Sampul redesign into the app

Written 30 Oct 2026 from the Claude Design handoff (`Warkah Kenang-handoff.zip`, 542 files) and its Step 12 final-checks page, checked against the app as it stands at commit `6c3e4f8` plus staging version `18151cd0`.

## What the handoff is

- The zip holds 32 design files (`*.dc.html`: boards and prototypes), the brand assets, and a copy of the audit. They are prototypes with inline styles, so they are a **reference to rebuild from**, not code to copy.
- The loose `Warkah Handoff - Step 12 Final Checks.html` is the same page as `Warkah Step 12 Final Checks.dc.html`, packed into one file. Read the `.dc.html` (the zip copy); its data sits in the script at the bottom.
- The bundle's README tells coding agents to start from `Step 1 Directions`. That is generic. The chosen direction is "1a Sampul" and the source of truth is Step 2 (system), Steps 3 to 10 (boards) and Step 11 (motion and interaction), with Step 12 as the index.
- **The redesign is front end only.** No migration, no new endpoint, no change to prices, packages or legal text. The one piece of new logic is the offline queue (phase 2d), and it is on the phone.

## Corrections: where the handoff disagrees with the app

These were found by reading the code. Build to the right-hand column.

| # | The handoff says | The app actually | Build |
|---|---|---|---|
| 1 | Routes such as `/<event>/cipta`, `/kamera`, `/ucapan`, `/terima-kasih`, `/app/masuk`, `/app/siap`, `/<event>/semakan`, `/muat-turun`, `/tetapan` | The guest flow is **one route** (`/<event>/create`) with internal steps. The dashboard is one route (`/<event>/admin`) with tabs. `/app/*` is `edit`, `upgrade`, `billing`, `admin` | **Keep every route.** QR codes already point at `/<event>`. The board's paths are labels only |
| 2 | Reaction fan has 6 cells: Sayang, Gelak, Terharu, Tepuk, Doa, Tahniah | **7 reactions** (❤️ 😂 🤲 😍 🔥 🥹 👏), stored per emoji | Keep all 7. Names are only for screen readers; I will choose them |
| 3 | "Approved-memories list in Semakan" is missing (coverage row 6, proposal 8) | It **exists**: the "Diluluskan · n" view with a Sembunyi button (`admin.js:119`) | Restyle it. The **Disembunyikan list is the new part**, over the existing status API |
| 4 | Offline queue across tab close: "perlu disahkan dengan kod" | **Not built.** `store.js` IndexedDB is only the demo store. The send has a `clientId` (server-side duplicate safety) but it is made per compose and lost on reload | New work, size **L** (phase 2d). Persist the blob and its `clientId` together |
| 5 | Dashboard sign-in and "wedding limit reached" are not designed | Both exist (`wedding_limit` message in `account-form.js`; the dashboard shows the sign-in) | Restyle the existing ones |
| 6 | Keyboard shortcuts, undo bar, swipe, new-memory announcements | None exist. Only a few `role=alert` / `aria-live` spots | New code, as the board's proposals say |
| 7 | Fonts: Cormorant Garamond 500 + Jost | Montserrat everywhere (`index.html:18`; `--serif` and `--body` in `style.css`); `.serif` is weight 600 | Swap the two variables and the font link; `.serif` must become 500 |
| 8 | Tokens named `--c-*`, `--t-*`, `--sp-*`, `--r-*` | `--text`, `--text2`, `--text3`, `--card`, `--field`, `--on-ink`, `--ok`, `--bad`, `--radius`, `--shadow`; set tokens `--ink --accent --soft --paper` | Add the new tokens and **alias the old names** to them, so the 1,148-line stylesheet is not renamed. The set tokens keep their names |
| 9 | Focus ring: two rings in ink | `:focus-visible` is a 2 px **accent** outline. Accent on paper is 2.2 to 3.9 : 1 across the six sets | Replace in phase 0 |
| 10 | Gold is never text | Two places: `.toprow .rank` (`style.css:623`) and `.qrs-steps i` (`:671`) | Move to ink with a gold line |
| 11 | Choose screen: the live camera is the preview; "Hias & hantar" merges frame and send | Today: tiles, then a separate camera, then a frame step, then the send step (`create.js` choose / camera / pick / frameStep / compose / sent) | Biggest restructure. Split into 2a, 2b, 2e below |
| 12 | Boomerang and video shown locked ("Dalam pakej Penuh") | The tiles are **hidden** when the package lacks them (`feature()`) | Show them locked with the plain line |
| 13 | Challenge board only in the wall tab | The choose screen also has a prompt picker (`chcard`) that sets `state.prompt` | Keep it; "Sertai cabaran" just sets the same prompt and opens the camera |
| 14 | Wall tabs "Semua, Gambar, Ucapan, Suara, Video" | "Semua, **Foto**, Ucapan, Cabaran, Video, Suara, Imbas kembali" | Use the app's words |
| 15 | Dark hall variants for every set | **No dark mode exists.** The board never says what switches it | **Decision 1 below** |
| 16 | Three sets (Rumah kaca, Taman permai, Terakota) drawn only as swatches | All six exist in `themes.js` | I computed them: cream on ink is 6.6 to 12.2 : 1 and `#5C4A3E` on paper is 7.2 to 7.7 : 1, so text passes in all six. But **accent on paper is only 2.2 to 3.9 : 1**, so the accent may colour lines and borders, never the only sign of a selected or active state |

What matches and needs no change: the 12 strip layouts, the photo-limit rules (strip counts as one, video does not), `Baki n gambar`, welcome once per visit (`sessionStorage`), 6:5 cover (1200 × 1000), the six QR looks and four sizes, the 5 s wall poll, the hourly highlight on Malaysian clock hours, 3 weddings per account, wish length 400, and all package names and prices.

## Decisions (answered 30 Oct 2026)

1. **Dark halls.** Guest pages follow the phone's setting (`prefers-color-scheme`). The Live Wall is always dark. The dark palette is built from the same tokens (`--night` is the set's main colour mostly replaced by near-black) and checked the same way as the light one (`api/test/sampul-foundation.test.ts`, all six sets and the lightest custom colour). No manual toggle yet. A screen turns dark only once it has been restyled (`body[data-hall="auto"]`, set in `main.js`).
2. **Consent.** Build the one-time tick on a guest's first post. Store its timestamp and a version of the wording with the memory, so there is proof of what was agreed. **This is the one server change in the whole redesign**: a migration for `consent_at` and `consent_version` on `memories`, accepted by the guest send endpoint. It lands in phase 2c. Photos of identifiable people fall under Malaysia's PDPA, so the wording needs a lawyer before launch (it does not block the build).
3. **Live camera on the choose screen.** Built last (2e), behind a switch. Ships only if it works on a real iPhone (Safari) and a real Android phone (Chrome), including permission denied. The normal photo picker stays as the fallback and works without the camera.
4. **Taupe `#A88D72`** (2.7 : 1): decoration only. Never text, never an icon that carries meaning, never an input or button border (controls need 3 : 1).
5. **Design files** are committed in `docs/ui-audit/handoff/`; the source zips are git-ignored.

## Progress

- **Phase 0 (foundation): done.** Tokens and aliases, Cormorant Garamond and Jost (Montserrat stays loaded because the photo frames, reel and story video draw their text on a canvas in it; those belong to phase 6), ink focus ring, 150 ms reduced motion, controls outlined at 3 : 1 (`controlBorder`, worked out per colour set), gold-text fixes, flat seal and small marks copied to `public/brand`, `src/lib/motion.js`.
- **Phase 1 (guest entry): done.** `src/lib/envelope.js` (the Sampul and its ceremonies), landing with the welcome opening, join, hub, sealed and not-found pages, all in light and dark, BM and English. The cover photo appears on the letter. Old landing and hub CSS is left in place for now and can go in a cleanup once phase 3 is done.
- **Phase 2 (guest loop): built, not yet shipped to staging.** 2a choose screen (camera first, live "Baki n gambar", locked rows), 2b Hias & hantar with the seal and thank-you, 2c consent record (**migration 0011 must be applied remotely before the deploy**), 2d the phone's outbox (24 hours), 2e the live camera behind `?livecam=1`. The live camera ships only after the real-phone checks in `docs/PHONE-TEST.md`.
- **Phase 3 (guest wall): built.** A table of prints (fixed tilts, a wide print every third photo), seven tabs, one-tap reaction with a long-press fan, the memory sheet, new-memory chip and arrival (checked every 7 s on the newest 30), the Cabaran tab with "Sertai cabaran", Imbas kembali, a guest's own waiting memory (kept on the phone for 3 days), loading, empty and failed states, scroll position kept, dark mode. The quiz keeps its screens with the new type and colours. Not done: true list virtualisation (prints are added 30 at a time instead), and the old wall CSS (`.wall`, `.memory`, `.tabs`...) is still in `style.css` for a later cleanup.
- **Phase 4 (couple account and editor): built.** Warkah's own chrome (cream, wordmark bar), the sign-in with a code step, a 60 s resend countdown and a message for each failure; My weddings with status chips and one clear action; first run without full names; "Majlis anda sudah siap" with the seal; the "Menunggu pengaktifan" note after the WhatsApp tap; the editor with tabs, autosave, undo and the preview beside the form on a laptop. Not done: the cover-crop drag/pinch redesign (the existing crop stays), the uploads switch in the editor (it lives in the dashboard), and a wedding-limit message restyle.
- **Phase 5 (event dashboard): the day-of part is built.** The review queue changes a memory at once with a six-second undo (no confirm boxes except Padam), has one-tap buttons, swipe, press-and-hold choosing, "Luluskan semua (n)" with a frozen count, the Disembunyikan list with "Paparkan semula", keyboard J K A H X Z with the keys printed on the buttons, a rollback with the reason when a change cannot be saved, and a sign-in that returns to the same tab. The dashboard header uses the wordmark bar, and Ringkasan leads with the next action. **Not done:** the settings tabs still have their own Save buttons (the editor's autosave model is not applied there), the quiz editor, downloads and settings keep their current layouts with the new type and colours, the event switcher (the dashboard does not know a wedding's other events), and the "approval off" and "uploads closed" panels were not redrawn.
- **Phase 6 (print and the TV): the parts that matter are built.** The printed QR (every look) and the Live Wall QR are now **black on white** with error correction Q and a quiet margin (the minimal look had none). Software scan test, 6 looks at A6 and A3 at 300 dpi: **all 12 decode in colour and in black and white**; A6 also decodes at 150 and 75 dpi; one decoder (jsQR) failed A3 at exactly 150 dpi while passing 300 and 75, which points at that decoder, not the sheet. **The paper test with real phones is still to do.** The Live Wall is sized from one unit (1 at 1920 x 1080): names 64, body type 30 to 32, QR 190 on a white tile, a 5% safe area, the dark background taken from the colour set, a gentler arrival, and a quiet offline line that keeps what is already loaded. **Not done:** the report and album keep their layouts (they already read well with the new type), the frame family (the photo frames draw their text on a canvas in Montserrat), the one-colour seal on print, and a bleed/crop note on the print step.
- **Phase 7 (public site and polish): the parts that matter are built.** The home hero is the Sampul envelope that opens once per visit (about 1.6 s, skippable by tap, key or scroll; plain when motion is reduced), with three notes that land around it; sections fade up as they come into view (and are never left blank after a jump); the footer has a "Kurangkan gerakan" switch kept on the device only; the marketing screens are under the English-coverage test; two ambiguous "lulus" sentences now say "luluskan"; the staff result cards have their side margin. **Not done:** the real couple photos (the hero uses a sample letter; the photo slots wait for photos and their permission), the language cross-fade, the seal that presses on the main button, the pricing-row highlight, and a redrawn staff page (it already uses Warkah's chrome).
- **Smaller leftovers (done 31 Oct 2026):** 63 unused CSS rules removed (about 7 KB); the dashboard's thank-you message, approval choice, Live Wall options and camera frames now save by themselves with an undo (their Save buttons are gone; the quiz editor keeps its explicit save because it validates); the cover crop zooms with two fingers, the wheel and the keyboard (arrows, + and -) and previews the event-card strip; the photo frames, the highlight reel and the Story video now draw their text in Cormorant Garamond and Jost (Montserrat is no longer loaded); the print step says plainly that it prints from the browser with no crop marks and what to check; the pricing comparison highlights the row under the pointer. **Still open:** the wedding-limit message restyle, the uploads switch in the editor, the one-colour seal on print, the language cross-fade, the seal that presses on the main button, the event switcher, and the real couple photos.
- **Remaining items (done 31 Oct 2026):** a full account sees "Had majlis perkahwinan dicapai" with a WhatsApp link instead of a button that fails (the limit of 3 is tested against the server's number); each event in the editor has an uploads switch with undo; the print sheet's footer is the flat one-colour seal with plain text (it prints the same in colour and black and white); changing the language fades the page out and back (opacity only, skipped with reduced motion); the seal presses beside the label on the main button of the home page; a wedding with two events has a switch between their dashboards. The A3 whole-image scan failure in the software test is the decoder (jsQR) failing on a 17-million-pixel image: the same sheet decodes when cropped around the code and at 1/3, 1/4 and 1/6 size. **The only open item is the real couple photos** (waiting for photos and written permission), and the real-phone checks in `docs/PHONE-TEST.md`.

## Phases

Each phase is its own commit series, tested, and deployed to staging only when you ask. Nothing is launched yet, so there is no need for per-event switches except where marked.

Test rules for every phase: `npm test` and `tsc` stay green (452 tests today); new logic goes in `src/lib/` with a test; every new `t()` string gets an English line (`couple-i18n.test.ts` fails otherwise); re-run `scripts/ui-audit` on the touched screens for before-and-after shots; tap targets 44 px, small text 4.5 : 1, A+ 125%, reduced motion.

### Phase 0. Foundation (size S to M)
- `index.html`: load Cormorant Garamond 500 / italic and Jost 400 / 500 (Latin subset, `font-display: swap`, preload two weights); keep Montserrat as fallback for one release.
- `style.css` `:root`: add the board's two token blocks, alias the old names, set `.serif` to 500, replace the focus ring, fix the two gold-text spots, add the reduced-motion duration overrides.
- Copy `seal-flat.png`, `mark-small.png`, `mark-onecolour-ink.png` to `public/brand/` (the other assets already match).
- New `src/lib/motion.js` (about 1 KB: run a sequence, check reduced motion).
- Restyle the base parts: button, field, chip, switch, banner, toast. No layout change.
- Ship check: every existing screen still works; fonts load fast on 4G.

### Phase 1. Guest entry (size M). Boards: Step 2, Step 3 v2
- New `src/lib/envelope.js` (the Sampul in its states), used by the welcome opening and the closed-wall page.
- `landing.js`: one voice (names, one line, one action), the quiet hashtag chip with Salin, "Kenangan terbaru" row, welcome opening with Langkau, states for uploads closed / empty / Dimeterai / not found.
- `join.js`, `hub.js`, `status.js`: wrong code, hub cards (shared colours, own cover), closed and not-found pages.
- Colour sets and decorations keep working through the same four tokens.

### Phase 2. Guest loop (size L, in five commits). Boards: Step 4; prototypes 3, 4, 5
- **2a** Restyle choose, camera, strip picker, voice, video, wish card in place. Live `Baki` counter (refresh on open and about every 10 s), limit state with "Tulis ucapan" as the main button, locked video / boomerang tiles.
- **2b** Merge frame and send into "Hias & hantar"; the Hantar seal (request starts at the tap, ceremony 1.3 s); thank-you with the developing photo and pending-approval wording.
- **2c** Consent per decision 2.
- **2d** Offline queue in a new `src/lib/outbox.js`: IndexedDB, the blob and its `clientId` kept together, auto-retry on `online`, 24 hours, then "Simpan ke galeri". Needs a unit-tested core and a real-phone test (Safari private tab, low storage, a 6-photo strip).
- **2e** Live camera on the choose screen, behind a switch, last (decision 3).

### Phase 3. Guest wall (size M to L). Boards: Step 5; prototype 6
- Print tiles with fixed tilts, tabs (seven, Cabaran and Imbas kembali only with content), the arrival chip that never moves the page, the reaction fan with a one-tap button (7 reactions), memory sheet and comments (a plain failure line), challenge board inside the Cabaran tab, quiz states including no questions.
- Keep the 5 s poll and the paged loading; keep scroll position when a sheet closes.

### Phase 4. Couple account and editor (size M). Boards: Step 6; prototypes 1, 2
- Sign-in states (including "Kod baharu diperlukan" and the hourly limit), first run with only the short names, My weddings with "Menunggu pengaktifan", upgrade page (WhatsApp only), editor with the real preview, autosave status and undo, event cards, cover crop at 6:5 with the hero, card and wall previews.

### Phase 5. Event dashboard (size L). Boards: Step 7; prototype 7
- Swipe, multi-select and keyboard (J K A H X Z), nothing pre-selected, undo bar (the API already accepts any status, so undo is a second status call), the new Disembunyikan list with Paparkan semula, Padam keeps its plain confirm, settings grouped by purpose, expired session returns to the same place.
- Replace remaining native-style confirms last, once undo is proven on a real phone.

### Phase 6. Tools, print and the TV (size M to L). Boards: Steps 8, 9; prototypes 8, QR, Live Wall
- QR sheet looks and sizes (flat seal, black-and-white proof); **print each look at A6 and scan with three phones before release**. Report and album layouts. The ten frames as a family. Live Wall: 5% safe area, 64 px names, arrival, highlight, empty, offline.

### Phase 7. Public site, staff, English, motion polish (size M). Boards: Steps 10, 11; prototypes 1, 9
- Home with the hero moment (once per visit, skippable), pricing, privacy and terms reading layouts (text unchanged), staff page with the grant confirm, English check of every couple screen, "Kurangkan gerakan" link (stored on the device only), the four action-tied extras.
- The real couple photos are placed on the home page (hero letter, Polaroid, "Contoh sebenar" strip) with the credit "Gambar dengan izin pasangan". They are hosted on Cloudflare R2 under `site/` and served by `/site/:file`. Originals stay outside the repo (`../warkah-photos-originals`); regenerate with `python3 -I scripts/site-photos.py`, then upload `site-photos-out/*` to R2 `site/` before deploying. Still open: TV start screen and guest cover slots, and the couple's written permission.

## Risks to test on a real phone, in order
1. Live camera preview speed and permission timing (2e).
2. Offline queue across tab close and in private mode (2d).
3. Hantar seal on a 2 to 3 GB phone: confirm the request starts at the tap.
4. Fonts on mobile data: first paint.
5. Swipe-to-approve while scrolling one-handed; VoiceOver and TalkBack alternatives.
6. QR at A6 in dim light.
7. Live Wall on a projector in a lit room.
8. "Warna sendiri" with extreme colours: the contrast guard must block them.

## Still open outside the build
Rotate the Resend key; add the DMARC record; turn on Always Use HTTPS; run `docs/PHONE-TEST.md`; decide the items in `docs/LEGAL-REVIEW.md`. The boards also leave the guest page on a laptop, cover-crop interaction, and the report, album and ZIP pages as board-only ("belum" in the handoff's own table).
