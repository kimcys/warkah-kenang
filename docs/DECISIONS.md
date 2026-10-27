# Decisions

| Topic | Decision | Why |
|---|---|---|
| Separate repo | `warkah-kenang`, not a folder in warkah-engine | Different runtime (camera, uploads, approvals), different risk (guest media incl. children), different release pace. The card must stay light and static. |
| Shared | Event slug + Firebase project `warkah-kad` | One key per couple; separate Hosting sites so deploys never overwrite each other. |
| One app, many couples | `/<slug>` routes, one deploy | Kenang is dynamic anyway; a build per client is waste. |
| Stack | Vite + vanilla JS, Firebase SDK | No framework needed for ~6 screens; small bundle on guests' phones. |
| Language | Malay UI | Profile is BM. (The reference product is English.) |
| Approval | Guests can only add "pending"; the wall shows "approved"; the couple decides | Profile §08: guests record other people, so the couple moderates; one consent line before upload. |
| Frames | Drawn on a canvas in code (polaroid, strip cream / sage) | No licensed art; names/date come from the event. |
| Demo store | IndexedDB on the guest's own phone | Lets the whole flow run with no account; swapped for Firebase through `src/lib/store.js`. |
| Package scope | Kenang Warkah (RM79, id `foto`): uploads, selfie + timer, polaroid, 1-3 strips, messages, voice, **15 s video**, wall, 14 days. Kenang Warkah Penuh (RM149, id `penuh`): adds boomerang, ZIP, highlight reel and 2 events, 14 days **per event**. | Product decision 2026-10-27: video moved down to the mid package, Penuh priced at RM149 and its access cut from 30 to 14 days per event so two events far apart each get their own window. Names changed to Kenang Percuma / Kenang Warkah / Kenang Warkah Penuh. |

## Candidate features

Status: **built (demo store)** = works end to end in the app on the IndexedDB demo store; **needs backend** = UI done, the Firebase store still has to implement it; **held** = deliberately not built.

**Guest experience**
- Filters and stickers: warm, B&W, film grain; per-event stickers (initials, date, hashtag), as canvas overlays. **Built (demo store)**
- Themed frame ("Tema majlis") using the couple's theme colours, names, date, hashtag. **Built**, with art per card theme: royal-gold (double gold border, corner flourishes), lover (heart garland, dotted border), glasshouse (arched photo window), enchanted-garden (diamond border, leaf sprigs).
- Optional guest name on the photo caption ("dari Aiman"). **Built**
- Reactions on the wall: tap-to-like per memory, no accounts. **Built (demo store)**; Firestore needs the `hearts` subcollection (rules written).
- Prompts or challenges, set per event in `events/<slug>.json` (`prompts`). **Built**
- Guest download and share through the phone share sheet, on the thank-you screen and on every wall photo. **Built**

**Couple side**
- Wall slideshow mode `/<slug>/slideshow`: full-screen rotation, polls every 5 s, new memories jump the queue, QR in the corner. **Built**
- Bulk approve **built**. Auto-approve for written messages **built (demo store)**; **built on the real store too**: the Firestore rules let a guest create an "approved" message only when `settings/main.autoApprove == "text"`; photos and voice always wait (tested live).
- Keepsake album `/<slug>/keepsake`, print to PDF. **Built.** Paid-extra gating is a pricing decision, not made.
- Voice notes: play-all playlist + per-note download in the dashboard. **Built.** **Merged into one MP3: built** (Kenang Penuh, `src/lib/voice-merge.js`): each note is decoded by the browser, resampled to mono 24 kHz, joined with 0.8 s of silence and encoded at 64 kbps (about 0.5 MB per minute), with a chapter list of who starts when. A note the browser cannot decode is skipped and reported. The encoder is `@breezystack/lamejs` (**LGPL-3.0**): loaded only on click as its own chunk; swap `mergeVoiceNotes` for another encoder if the licence is a concern for the product.
- Stats **built**. Thank-you note the couple writes, shown to guests on the "sent" screen **built**. Pushing a message to guests afterwards is **held**: guests give no phone number or email.

**Distribution**
- QR standee / table card `/<slug>/standee` (A4, A5, A6), print to PDF. **Built**
- `features.kenang` button on the invitation: **not built** (change belongs in warkah-engine). Post-event reminder: **held** (no guest contact data).
- Event code or hashtag at `/join`. **Built**

**Later or premium**
- Photo strips of 1 to 6 photos (Kenang Warkah and Penuh): **built.** The guest picks how many photos (camera: buttons 1 to 6, or up to 6 uploads) and then a layout for that count (12 layouts in `src/lib/strip-layouts.js`, in the style of the Instagram Layout app: vertical, side by side, one large with small ones, grids). Allowed when `feature(event, "strip3")` (the flag keeps its old name; both paid packages since 2026-10-28, with migration 0010 for couples who already hold Foto); other packages keep 2 photos. The layout is baked into the image, not stored. Cells are shorter at 3 photos so the strip stays about 1000x2000.
- Video message (max 15 s) and boomerang (Kenang Penuh): **built.** `src/lib/media.js` records with MediaRecorder (mp4 first, webm fallback, ~1.8 Mbps, so 15 s is about 3-4 MB). A boomerang grabs 18 frames over ~1.5 s and records them forward then back into one 2.8 s file, so every phone loops it the same way. The Worker takes video up to 10 MB (`VIDEO_MAX_BYTES`), other files 3 MB. Wall has a Video tab; the slideshow plays clips; the ZIP has a `video/` folder; the printed album only counts them. **Not tested on a real phone**, only with a synthetic camera in Chrome. Note: webm clips (Chrome without mp4 support) will not play on older iPhones.
- Pre-event "memory lane": couple uploads throwback photos from the dashboard, shown on the wall with an "Imbas kembali" tab. **Built**
- AI captions or photo clean-up: **held** (cost, unpredictable results).
- Photo booth printer integration: **held** (niche, complex).

## Added later (all built)

- **Auto-approve for everything.** `settings/main.autoApprove` is `"off" | "text" | "all"`. `"all"` puts photos, strips, voice, video, boomerangs and messages on the wall on arrival, so the couple does not have to watch their phones on the day. Firestore rules have a third `create` rule for it. The couple can still hide anything afterwards (Diluluskan > Sembunyi). If the setting was switched off after a guest's page loaded, the refused write is retried as "pending". New events made in Studio default to "all"; events with no setting stay "off". Not built: a guest "report this photo" button (it would need a rule letting guests change status).
- **Emoji reactions** (❤️ 😂 🥹 👏 🔥, one per device, tap again to remove) and **comments** (name + up to 200 characters, no accounts, the couple deletes any). Reactions live in the old `hearts` subcollection with an `emoji` field (no emoji = a heart). A memory's reactions are read with one query per memory; comments are loaded when a guest opens them.
- **Group mode** in the camera: 10 s timer, a beep each second, a spoken count (Malay or English, from the phone's speech voices), and a "make room" hint.
- **Frame choice before the shot**: Polaroid, event theme, cream or green strip, drawn as an overlay on the live camera (matte, border, caption).
- **Guestbook cards**: a written wish is a card in one of four colours (`frame` field: cream, sage, rose, night), shown as a card on the wall, slideshow and printed album, shareable as an image (`messageCard` in `frames.js`), and put in the ZIP as `kad/`.
- **BM / EN** for the guest pages (`src/lib/i18n.js`, English in `i18n-en.js`; the Malay text is the key, a missing translation falls back to Malay). The couple's dashboard, Studio, standee and report stay in Malay.
- **Highlight reel** (Kenang Penuh, `feature(event, "reel")`): `src/lib/reel.js` plays every approved video and boomerang (optionally photos) into a 720x1280 canvas and records it, with a title card, guest names and an end card. It runs in real time in the couple's browser and the tab must stay open. Chosen over ffmpeg.wasm (25 MB download, needs cross-origin isolation headers). Not tested with a real iPhone-recorded clip; sound depends on the browser allowing audio capture.
- **Report** `/<slug>/report`: guests, memories by type, memories per hour (per day when they span more than two days), top contributors, most-reacted memories. Anyone with the link sees it; it only uses approved memories and guest names the wall already shows.

## Added after that (built, not deployed until noted)

- **Photo challenges**: a memory sent with a prompt completes it. The wall's Cabaran tab ranks guests by distinct prompts done (`src/lib/challenges.js`, from approved memories by name); finishing all of them earns a gold badge on their cards and a message on the sent screen. Prompt chips show a tick for what this phone already did (localStorage).
- **Slideshow**: a "who just added what" badge and ticker, and each new clock hour (Malaysia time) the most-reacted memory of the hour that ended gets its own 11 s slide (skipped when nothing was reacted to).
- **Teka pengantin**: the couple writes questions on the dashboard (`Soalan | A | B* | C`, stored in `settings/main.quiz`, public read like the thank-you note). Guests get a 🎯 button on the landing page, instant feedback and a score; best score stays on the phone.
- **Story cards**: 1080x1920 image with names, date, the picture or wish card and the hashtag, from the sent screen and a 📲 button on wall photos and wishes. Videos still share the raw clip.
- **Large text** (A+ next to BM/EN, remembered on the phone) and **video captions**: a `captions` field (max 600 characters), filled by the browser's speech recognition while recording when it is available and always editable, shown a few words at a time over the clip on the wall and slideshow, and listed in the ZIP's `ucapan.txt`. Needs the rules in `firestore.rules` deployed before the new app, otherwise video uploads with captions are refused.

- **Reel recording fix:** the title card was missing from the recorded reel because the recorder waits for the first audio samples and the audio destination was empty until the first clip played. A muted always-on tone and a slow zoom on still frames fix it; without a running AudioContext the reel is recorded silent.

- **Story format for video** (`src/lib/story-video.js`): a video message or boomerang is drawn into a 720x1280 canvas between the couple's names and the hashtag, with the guest's captions, and recorded again in the browser. It takes about as long as the clip (a boomerang plays twice), keeps the clip's sound when the browser lets audio run, and shares through the phone's share sheet (mp4 on iPhone and recent Chrome, webm elsewhere, which Instagram may refuse). If the browser cannot record, the plain clip is shared. On the sent screen and as 📲 on wall clips. Tested in desktop Chrome only.

## UI revamp (Warkah identity, from the Claude Design handoff)

Every screen was redrawn from `Warkah Kenang Revamp.dc.html`: wax-seal maroon, cream paper, gold hairlines, Cormorant Garamond for display and Jost for UI (`src/style.css` was rewritten; the brand files are in `public/brand/`, the favicon set in `public/`). The couple's theme still sets four variables: `--ink` (maroon in the default theme) drives buttons and headings, `--accent` (gold) the hairlines, `--soft` and `--paper` the tints and the page. "Warkah Marun" is the old `royal-gold` theme under its new name, so the card artwork keys did not change (Taman = enchanted-garden, Kekasih = lover, Rumah Kaca = glasshouse).

Choices that change behaviour or data:
- **Reactions**: all seven emoji are offered, ❤️ 😂 🤲 😍 🔥 🥹 👏 (🥹 and 👏 come from the first picker), and the Firestore rule accepts all seven, so the rules must be deployed before the app.
- **Reaction and comment sheet**: tapping the reaction pill or the comment pill on a card opens a bottom sheet (`src/lib/sheet.js`) with the five emoji, the comments and a comment form. The couple opens the same sheet from the dashboard to delete comments.
- **Frames**: the camera shows a carousel of Polaroid, Tema, Strip krim, Strip marun and Tiada (no frame). Strip marun replaces the green strip; older strips stay as they are. Filters and stickers moved into the frame step ("Rupa", "Pelekat"). The framed photo itself is redrawn in the new style (cream card, gold line, italic names).
- **Wish cards** come in Krim, Marun, Taupe and Malam. Cards sent as sage or rose before still render in their colours.
- **Quiz**: a question can carry an optional `note` that is shown after the guest answers, and the couple edits the quiz in a visual editor (add questions and options, tap the circle for the right answer) instead of the pipe format. The old text format helpers remain in `src/lib/quiz.js`. The result page does not say "more than N% of guests" because that needs a server.
- **Dashboard** has five tabs (Ringkasan, Semakan, Kuiz, Muat turun, Tetapan). Moderation is multi-select with a bottom bar (Tolak / Luluskan n); approved items are hidden from the "Diluluskan" list.
- **Studio**: event cards with a status bar, filter chips (Aktif, Akan datang, Tamat), grouped collapsible form, theme swatches.
- **Slideshow** is a 16:9 split layout: the picture on the left, badge, words, name and reactions on the right, a progress bar across the top and the QR with the activity line in the footer.
- **Standee** says "Walimatul Urus" above the names; an event can set `occasion` to change it.
- Fonts used by the canvas artwork (frames, cards, Story, reel) are loaded before drawing (`fontsReady` in `src/lib/frames.js`).

## Open

- Storage: Cloudflare R2 + Worker (profile's choice) vs Firebase Storage (needs Blaze). `docs/STORAGE.md`.
- `warkah-kad` Firebase project does not exist on the account yet (create, add web app, enable Firestore + Auth).
- Who sees the wall: guests (approved only) as built, or the couple only.
