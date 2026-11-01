# v2 release report (branch `revamp-v2`)

Written at the end of phase 8. Nothing here has been merged to `main` or deployed from this branch yet.

## What was checked automatically (local, in a test browser)

| Check | Result |
|---|---|
| Tests and type check | 522 tests pass, `tsc` clean |
| Accessibility (axe-core, WCAG 2 A and AA) | No violations on home, pricing, privacy, event page (laptop and phone), camera start, wall, join, my weddings, dashboard, editor and staff page. Before the fixes: a scrollable table without keyboard focus (pricing), tab roles without a tablist (wall, 7 critical), one low-contrast "not ready" button. All fixed. |
| Reduced motion | With "reduce motion" on: the home hero is already open, the letter opening does not play, the wall's sway and the home's washing line do not move. |
| Large text (A+) | No sideways overflow at 360 px on home, pricing, event page, camera start and wall. |
| Sideways overflow | None at 390 and 1440/1360 px on the pages above. |
| Console errors | None on any of those pages. |
| Tap targets | The language switch and small links get a 44 px hit area; the dashboard tabs, footer links, pricing lines and link buttons were raised to 44 px. What is left under 40 px is inline text links in the privacy and terms pages. |
| Slow phone (4x slower processor, 1.6 Mbit/s, 150 ms delay) | Home: first paint 1.5 s, 417 KB. Event page: first paint 1.2 s, largest picture 4.3 s, 703 KB (mostly the couple's cover photo at 261 KB and the 59 KB test prints). Wall: first paint 1.2 s but the test wall loads 2.7 MB of full-size pictures (see "Known weak spots"). |

## Size

| | main | revamp-v2 |
|---|---|---|
| Main script (gzip) | 133 KB | **86 KB** (rarely used screens now load only when opened: dashboard, account, staff, TV wall, print pages, home, pricing, legal) |
| Style sheet (gzip) | 26 KB | 40 KB (+14 KB) |
| Seal image | 112 KB PNG | **18 KB** WebP (`public/brand/seal.webp`) |
| New code that loads only on the home page (gzip) | n/a | home 7 KB, TV table and arrival 3 KB, legal 8 KB |

No new animation library was added; icons, sounds and all motion are plain code.

## Known weak spots (not fixed in this round)

1. **The wall loads full-size pictures.** Guests' photos are shown as the originals (about 100 KB each in the test, more from real phones). A wall with 100 photos will be heavy on mobile data. A thumbnail size made when a photo is uploaded would fix it (backend change, so it was left out of a design round).
2. **Style sheet growth** (+14 KB gzip). Some of it can be trimmed later by removing rules of screens that were replaced.
3. **After the first step the memory flow on a laptop is still the narrow column** (frame, name, send).
4. **Ubah butiran** does not show unsaved typing in the preview (it autosaves and the preview is the real page).
5. **The TV start screen** drops the prints onto the table on "Mula paparan" instead of the design's envelope opening.
6. **Cover photo and colours** are not asked in the new "create wedding" conversation; they are in Ubah butiran.
7. **Counters on the public home** are labelled samples; the slot for real figures is not built.
8. Test data in the local seeds (green wedge photos) makes some screenshots look poor; real photos fix it.

## Before you merge and deploy

1. **Real-phone testing**: run the v2 sections of `docs/PHONE-TEST.md` (phases 1 to 7) on an iPhone and an Android phone, and the TV section on the real TV. These cannot be tested without hardware: swipe against scroll, the sound switch on iPhone, vibration, the real microphone on a laptop, QR scanning, the camera.
2. **English**: read `docs/V2-ENGLISH-REVIEW.md` (212 new lines) and send corrections.
3. **Legal and keys** (unchanged, still owed): the points in `docs/LEGAL-REVIEW.md`, rotating the Resend key, the DMARC record, "Always Use HTTPS".
4. **Photos permission** from the couple for the photos on the public site.

## How it gets released

1. Say "deploy to staging": the 34 resized photos in `site-photos-out/` are uploaded to R2 under `site/`, then `npm run deploy:edge` runs from `revamp-v2`. No database change is needed.
2. Check staging on the phones.
3. Say "merge to main": `revamp-v2` is merged into `main` (fast, no conflicts expected since `main` has not moved) and deployed the same way.
4. Rollback if needed: redeploy the previous Worker version from the Cloudflare dashboard (`ea5b6724-1f92-42c7-a17b-fe751e5f92da` was the last version before v2); the photos in R2 can stay.
