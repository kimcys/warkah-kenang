# What the screenshots show: defects and opportunities

Observations from going through every screen on a phone and on a laptop. Defects are things that are wrong today; opportunities are places the design could be much stronger. Each item says where to look. Numbers (contrast ratios, tap-target sizes) were measured from the stylesheet, not guessed. [Back to the guide](README.md).

## Defects: all ten are fixed

Each was reproduced first, fixed, and then checked again in a real browser (phone-sized, touch). The screenshots in the catalogues show the fixed interface.

| # | Where | What was wrong | What changed | How it was checked |
|---|---|---|---|---|
| D1 | Couple dashboard on a phone | The page was wider than the screen (sideways scrolling): the long email, "Log keluar" and the package badge pushed the header past 390 px. | The title can shrink and wrap and the badge wraps in its own box. | The capture tool now measures every screen for sideways overflow; none of the 150+ phone screens overflows. |
| D2 | Moderation detail sheet | The sheet showed reactions and comments only: **not the memory itself**, no approve, hide or delete button, and "Komen tidak dapat dimuatkan" for any memory still waiting (comments are only readable once a memory is live). | The sheet opens with the photo, clip, voice note or wish. It offers the actions that fit the memory's status (waiting: approve, reject, delete; live: hide, delete; hidden: approve, delete), applies them and closes. A memory that isn't live says plainly that comments and reactions come after approval. | Browser: sheet shows the memory, shows the right buttons, approving closes it and removes the row; delete asks first. Unit tests for the status rules. |
| D3 | Camera frame row | The first frames could not be reached: the row was centred and scrolls sideways, and a centred scrolling row hides its left end. The chosen frame could sit half outside. | Centred with auto margins instead, and the chosen frame is scrolled into view each time. | Browser: chosen frame fully inside the row, and the first frame reachable. |
| D4 | Wall tabs | The tab row scrolls sideways; the chosen tab was not brought into view and the right-edge fade stayed even at the end. | The chosen tab scrolls into view; the fade shows only while there is more to the right. | Browser: chosen tab visible, fade state correct. |
| D5 | Frame step | The preview was so tall that the looks and stickers started below the first screen of a phone, so a guest could easily miss that stickers exist. | A smaller preview and one sideways-scrolling row each for looks and stickers, so everything is above the button bar. | Browser: the sticker row now ends at about 676 px of an 844 px screen. |
| D6 | Review queue | Every waiting memory started ticked, so one tap approved everything unseen. Worse, **the selection could never be emptied**: whenever it became empty it was refilled with every waiting memory, so "Nyahpilih semua" did nothing. | Starts unticked; the bar says to tick something and its buttons are disabled until you do; "Pilih semua" and "Nyahpilih semua" really toggle. | Browser: all five behaviours; unit tests for the selection rules. |
| D7 | Contrast | The small grey text passed only just (4.8 : 1). Names under wishes on light paper used the decorative line colour (as low as **1.8 : 1**), and the rank numbers on the top contributors list were gold on paper (2.7 : 1). | Names under wishes mix 82% of the wish's text colour (above 4.5 : 1 on every tone); rank numbers use the main colour; the muted grey is a little darker (about 5.9 : 1). Gold stays for lines and borders only. | Measured in the browser on the live landing strip (6.2 : 1 and above). |
| D8 | Tap targets | Many controls were smaller than 44 px: language switch 28, reaction pills 28, wall tabs 34, chips 36, small buttons 40. | On touch screens: tabs, chips, round buttons, small buttons and reaction, comment and share pills are 44 px; the language buttons get a 44 px tap area around a 32 px look. Mouse users keep the compact sizes. | Measured in a touch-emulated browser. |
| D9 | Destructive actions | Close uploads and delete event used the browser's plain confirm box (a different look in every browser, and the phone's language). | One in-app confirm dialog (title, explanation, Cancel and a red confirm button; Cancel is focused for destructive actions; Escape or a tap outside cancels), used for close uploads, delete event, delete memory and activate package. | Browser: opens, focuses Cancel, Escape cancels, cancelling changes nothing. |
| D10 | Language | The couple's whole interface was Bahasa Malaysia only. | About 570 texts across 17 files now have English, with a BM | EN switch on every couple page (account, editor, dashboard, QR designer, report, album, staff and sign-in). The printed QR sheet deliberately keeps its Malay wording. | A test fails if any text the couple screens wrap in `t()` lacks English (comments are ignored) or a placeholder differs; a browser pass over every couple page in English found no leftover Malay apart from the printed sheet. |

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
