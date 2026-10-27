# What the screenshots show: defects and opportunities

Observations from going through every screen on a phone and on a laptop. Defects are things that are wrong today; opportunities are places the design could be much stronger. Each item says where to look. Numbers (contrast ratios, tap-target sizes) were measured from the stylesheet, not guessed. [Back to the guide](README.md).

## Defects (worth fixing whatever the revamp decides)

| # | Where | What is wrong | Evidence |
|---|---|---|---|
| D1 | Couple dashboard on a phone | **The page was wider than the screen** (sideways scrolling): the long email, "Log keluar" and the package badge in the header pushed it past 390 px. **Fixed in this pass** (the header now shrinks and wraps); the capture tool now flags any screen that scrolls sideways. | `dashboard/*--mobile` |
| D2 | Moderation detail sheet | The sheet shows reactions and comments only. **It does not show the photo, video or wish it is about**, has no approve, hide or delete button of its own, and for a memory that is still waiting it says "Komen tidak dapat dimuatkan" (comments are only readable once a memory is approved). The couple has to go back to the list to act. | <img src="screens/dashboard/memory-sheet--mobile.jpg" width="150"> |
| D3 | Camera, frame row | The selected frame can sit half outside the row on the left (the row scrolls but does not bring the selected frame into view); labels are 11 px. | <img src="screens/guest/camera--mobile.jpg" width="150"> |
| D4 | Wall tabs | The tab row is cut off at the right edge ("Cabaran 6" is clipped) with no hint that it scrolls. | <img src="screens/guest/wall--mobile.jpg" width="150"> |
| D5 | Frame step | The sticker row sits behind the fixed "Seterusnya" bar until the guest scrolls; a first-time guest may never see stickers exist. | <img src="screens/guest/frame-step--mobile.jpg" width="150"> |
| D6 | Review queue | Every waiting memory starts **ticked**, so one tap on "Luluskan N" approves everything unseen. Worse, **the selection can never be emptied**: the screen refills it with every waiting memory whenever it becomes empty (`admin.js` line 65), so "Nyahpilih semua" (deselect all) and unticking the last row both re-tick everything. | <img src="screens/dashboard/review--mobile.jpg" width="150"> |
| D7 | Contrast | Gold on paper is **2.7 : 1** and white on gold **3.1 : 1** (both below the 4.5 : 1 needed for small text). The muted grey text (0.7 to 0.85 rem) is **4.8 : 1**, passing only just. Cream on the maroon is fine (8.1 : 1). Custom colours are only checked for the main colour, not the accent. | `02-design-system.md` |
| D8 | Tap targets | Many controls are smaller than the 44 px recommended for fingers: language switch 28 px, reaction pills 28 px, wall tabs 34 px, chips 36 px, small buttons 40 px. Hardest on the wall, used by relatives with big thumbs in a dark hall. | <img src="screens/guest/wall--mobile.jpg" width="150"> |
| D9 | Destructive actions | "Padam majlis ini" and "Tutup muat naik" use the browser's plain confirm box (different look in every browser, English text on some phones). | `04-behaviours.md` |
| D10 | Language | The couple's whole interface is Bahasa Malaysia only, including error messages; guests can switch to English. | `account/*`, `dashboard/*` |

## Opportunities (design problems, not bugs)

### Guest experience
- **O1. The landing hero stacks four messages.** A tagline, the couple's own greeting, the time and place, and the hashtag all compete under the names. Choose one voice and make the rest secondary. <img src="screens/guest/landing--mobile.jpg" width="120">
- **O2. The choose screen puts the couple's challenge card above the main actions.** The thing most guests want (take a photo) starts halfway down; the three empty dotted circles are unclear. <img src="screens/guest/choose--mobile.jpg" width="120">
- **O3. The wall is dense and noisy.** A "♡ 0" and a comment icon repeat on every card, the language switch takes its own row, the slideshow button is a bare play triangle, and the floating "Tambah kenangan" button covers content. Masonry with uneven card heights makes it hard to scan. <img src="screens/guest/wall--mobile.jpg" width="120">
- **O4. The send screen asks for a lot before the reward.** Name, message, consent checkbox, privacy link, and a disabled button with a hint. The guest has already framed the photo; the consent text is correct but long. <img src="screens/guest/compose-photo-empty--mobile.jpg" width="120">
- **O5. The thank-you screen is the best moment in the product and does little with it.** The Polaroid with the wax seal is lovely; there is no prompt to invite someone else, see where the photo landed, or react to others'. <img src="screens/guest/sent-photo--mobile.jpg" width="120">
- **O6. Status pages (wall closed, not found, join) look like a different product.** They use the older cream-and-seal style, not the event's colours. <img src="screens/guest/sealed--mobile.jpg" width="120">
- **O7. The camera is a separate dark world.** Different buttons, different type size, and frame thumbnails as small coloured rectangles; the frame names are the only clue what each does. <img src="screens/guest/camera--mobile.jpg" width="120">

### Couple tools
- **O8. The couple's tools wear the guest theme.** A pink wedding gives a pink dashboard, a navy one a navy dashboard. Charming at first, but it changes the contrast of controls and makes the tools feel like part of the guest page. Consider a fixed neutral chrome with the theme only in previews. <img src="screens/dashboard/summary-uploads-closed--mobile.jpg" width="120">
- **O9. The dashboard header is cramped on a phone.** The names wrap to two lines, the email and "Log keluar" sit under them, and a badge squeezes in beside. An account menu would free the space. <img src="screens/dashboard/summary--mobile.jpg" width="120">
- **O10. The editor is one very long page.** Five or more panels (link, couple, colours, preview, each event) scroll past on a phone; on a laptop it is fine. Needs sub-navigation or collapsible sections on a phone. <img src="screens/account/edit-details--mobile.jpg" width="120">
- **O11. "Tetapan" (Settings) is a grab-bag.** Approval, thank-you note, guest uploads, Live Wall, frames and throwback photos are unrelated and in an arbitrary order. Group by purpose. <img src="screens/dashboard/settings--mobile.jpg" width="120">
- **O12. Names for the same thing differ.** Live Wall / Persembahan / Slideshow; Dinding Kenangan / Wall; Standee / Reka kod QR; Semakan / Review. Pick one vocabulary per language.
- **O13. The QR designer, frame picker and Live Wall settings are the strongest couple screens** (real previews, live feedback). Their pattern (preview first, controls beside it) could be the template for the editor and the other settings.

### Public site and brand
- **O14. The home page is clear but abstract.** The hero shows three paper cards, not the product. A real phone showing the wall and a TV showing the Live Wall would sell it faster. <img src="screens/public/home-top--mobile.jpg" width="120">
- **O15. The brand's richest assets are barely used.** The wax seal, wordmarks and the songket and botanical motifs appear in a few places; empty states are plain text with no illustration.
- **O16. Typography is one family at one weight range.** Montserrat everywhere is consistent but flat; the original brand profile calls for Cormorant Garamond for display, which is not in the app.

### Layout
- **O17. Phone layout is the only real design.** Laptop layouts were added as a stretch of the same components (sidebar, columns). A revamp should design the laptop screens deliberately: the dashboard, the editor, the report and the album are used on laptops.
- **O18. The guest pages must stay one column on laptops** (they do); the QR sheet, album and report are print products and should be designed as pages first.

## What to keep
- No password, no app, no guest account. One scan to a framed photo on the wall.
- The couple's colour set flowing through the guest page, the frames, the QR sheet and the wall.
- Frames drawn over the live camera view; the Polaroid-style thank-you; the wax-seal motif.
- Limits told before the guest does the work; sends that never create a duplicate.
- Real previews while editing (live preview, QR sheet, frame thumbnails on a stand-in photo).
- Bahasa Malaysia first with warm, courteous copy.
