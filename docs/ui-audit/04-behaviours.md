# Behaviours a still image cannot show

What happens over time, offline, on tap, on print or on a slow phone. A revamp must keep each of these working. [Back to the guide](README.md).

## Sending a memory
- **The send button is never left locked.** If the connection drops mid-send the button comes back and a short message says there is no internet ([screenshot](screens/guest/send-offline--mobile.jpg)). Retrying never creates a duplicate: each send screen carries one hidden id and the server returns the first copy.
- **Limits are told early.** On the choose screen the photo tiles show "Baki N gambar" and switch off at the limit, with a reason. If the couple closes uploads while a guest is composing, the send screen shows the reason under the disabled button instead of a toast that disappears.
- **Errors say what went wrong.** Temporary problems (no internet, server busy, file too large) allow a retry; permanent ones (wall closed, uploads closed, limit reached) keep the reason on screen and do not offer a pointless retry.
- **Approval modes decide the thank-you wording.** A wish in "wishes only" mode says it is already on the wall; a photo says it will appear after the couple approves.
- **Drafts:** the guest's typed name is remembered on that phone. There is no saved draft of a half-written wish.

## Camera, microphone, video
- The browser asks for camera or microphone permission the first time; a denial shows a message pointing to the upload option instead.
- **Frames are drawn over the live camera view** so the guest sees the result; the final image is composed on the phone and only then uploaded.
- Group mode lengthens the timer, beeps and speaks the countdown, and shows a "make room" hint. Strip frames take 1 to 6 photos in a row, in a layout the guest picks for that count (vertical, side by side, one large with small ones, grids).
- Video records to MP4 where the phone allows it and WebM otherwise; live captions run in the browser where supported.
- Everything above only works on a real phone; the screenshots use a test pattern as the camera feed.

## Photos, speed and caching
- Photos are resized to 1600 px on the phone before upload.
- Approved memories and the event's public page are cached for up to 10 seconds in the browser and up to 30 seconds at the edge, so a change the couple makes can take about 30 seconds to reach guests. The couple's own dashboard and the editor's preview always ask for fresh data.
- The wall refreshes itself; the Live Wall polls every 5 seconds and puts new memories at the front of the queue.

## Live Wall (the TV)
- **One tap to start** (browsers only allow fullscreen and sound after a tap). The start tap goes fullscreen, asks the screen to stay awake (Wake Lock) and starts the YouTube music; the address with `?auto=1` starts without a tap (sound may then be blocked).
- Idle for 3 seconds hides the cursor and the top buttons; the **F** key toggles fullscreen.
- Each hour the most-reacted memory of that hour gets a slide of its own marked "Pilihan jam".
- The gallery layout changes one tile per beat; new memories replace tiles first.

## The couple's editing screens
- **Cover photo** saves the moment it is cropped; other fields save with their section's button. A short "Disimpan" message confirms each save.
- **The live preview** is an iframe of the real guest page; it reloads after every save.
- **Sticky rules:** a changed wedding date moves the wall's end date; the event link is fixed; deleting an event keeps its slot used.
- **Destructive actions** (close uploads, delete an event) use the browser's own confirm dialog.
- **QR designer** keeps the design on that device after every change (no save button) and prints on the chosen paper with no margin.
- Own colours must keep cream text readable on the main colour; a pale colour is refused with a message.

## Sign-in
- No passwords. An email code is valid for a few minutes; asking again within a minute is refused politely; five wrong codes lock that code. A session lasts 30 days.
- Staff use the same screen; the Admin link appears in their account header.

## Printing and exporting
- QR sheet, album and report use the browser's print dialog ("Save as PDF" for a print shop). Navigation and buttons disappear when printing.
- Downloads: single photo, a ZIP of everything (Penuh), merged voice notes, a highlight video recorded in the browser in real time (the screen must stay on).

## Deletion and reminders
- A daily job removes expired memories and files; a deleted event's data is kept 30 days, a cover photo is removed about 30 days after the wall closes.
- Two days before the wall closes the couple gets an email (if there is at least one photo).

## Accessibility and motion
- Text can be enlarged to 125% with the A+ switch; layouts must not break.
- Reduced-motion settings switch off transitions and animations.
- Focus rings show on keyboard use; buttons carry text or an aria-label.
