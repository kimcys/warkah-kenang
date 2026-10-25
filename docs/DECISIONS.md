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
| Foto scope | Per Company Profile: uploads, selfie + timer, polaroid, 1-2 strips, messages, voice, wall, 14 days | Video, boomerang, 3-strips, ZIP, 30 days are Kenang Penuh. |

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
- 3-photo strip (Kenang Penuh): **built.** Camera chip "Strip 3" and up to 3 uploads when `feature(event, "strip3")` (Penuh by default); Foto keeps 1-2. Cells are shorter at 3 photos so the strip stays about 1000x2000.
- Video message (max 15 s) and boomerang (Kenang Penuh): **built.** `src/lib/media.js` records with MediaRecorder (mp4 first, webm fallback, ~1.8 Mbps, so 15 s is about 3-4 MB). A boomerang grabs 18 frames over ~1.5 s and records them forward then back into one 2.8 s file, so every phone loops it the same way. The Worker takes video up to 10 MB (`VIDEO_MAX_BYTES`), other files 3 MB. Wall has a Video tab; the slideshow plays clips; the ZIP has a `video/` folder; the printed album only counts them. **Not tested on a real phone**, only with a synthetic camera in Chrome. Note: webm clips (Chrome without mp4 support) will not play on older iPhones.
- Pre-event "memory lane": couple uploads throwback photos from the dashboard, shown on the wall with an "Imbas kembali" tab. **Built**
- AI captions or photo clean-up: **held** (cost, unpredictable results).
- Photo booth printer integration: **held** (niche, complex).

## Open

- Storage: Cloudflare R2 + Worker (profile's choice) vs Firebase Storage (needs Blaze). `docs/STORAGE.md`.
- `warkah-kad` Firebase project does not exist on the account yet (create, add web app, enable Firestore + Auth).
- Who sees the wall: guests (approved only) as built, or the couple only.
