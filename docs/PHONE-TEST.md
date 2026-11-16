# Phone test checklist

Address: **https://kenang.warkah.com.my** (type the `https://`). Everything so far was tested in a desktop browser. Real phones are where camera, microphone, video, share sheets and weak
signal behave differently, so this list is mostly about those.

Tick as you go: `[ ]` not done, `[x]` works, `[!]` problem (write it down, see "How to report"). **Do the 20-minute smoke test first.** If any step in it fails, stop and tell me before doing the rest.

## Setup

- **Two phones if you can**, ideally one iPhone and one Android: **Phone A** is the couple (and later the admin), **Phone B** is a guest. With one phone, use it as the couple and a second browser profile on a laptop as the guest, but the camera, microphone and QR checks then only cover one phone.
- **A spare email address for the couple** (any provider; your domain is verified, so it does not have to be yours). The admin is `aimanhakimcy@gmail.com`.
- **Use today's date** as the wedding date, so the free wall is open (the free package stays open until 3 days after the date).
- If the address does not open at all, your phone is probably holding a stale "this name does not exist" answer. Switch from Wi-Fi to mobile data (or the other way) and try again.
- Test on **mobile data for at least the upload steps**, not only Wi-Fi.

## The 20-minute smoke test

Phone A, the couple:

- [ ] 1. Open `/app`. A dark red sign-in screen with the title **Cipta kenangan majlis anda** and an email box.
- [ ] 2. Enter the spare email, press **Hantar kod ke e-mel**. The code email arrives **in the inbox, not spam**, within about 2 minutes, from **Warkah Kenang** `hello@warkah.com.my`, with the code in the subject.
- [ ] 3. Type the code, press **Log masuk**. The create form (**Majlis baharu**) opens.
- [ ] 4. Fill in two names, pick a date with the phone's date picker, press **Cipta majlis**. The screen **Majlis anda sudah sedia** shows a QR code, a link, an event code and a hashtag.
- [ ] 5. Press **Salin**. A "Pautan disalin" message appears, and pasting elsewhere gives the link.

Phone B, the guest:

- [ ] 6. Scan the QR code on Phone A's screen with the camera app. It opens the couple's page with their names and the date.
- [ ] 7. **Cipta Kenangan**, **Swafoto**. The phone asks for camera permission; allow it. Take a photo, choose a frame, **Seterusnya**, type a name, tick the consent box, **Hantar**. You see **Terima kasih, <name>**.
- [ ] 8. Send a **Ucapan** (written wish).
- [ ] 9. Send a **Nota suara** (voice note): allow the microphone, record about 5 seconds, send.

Phone A again:

- [ ] 10. **Buka dashboard pasangan**. **Semakan** shows 3 items waiting (check that the photo and the voice note actually show and play). Press **Luluskan 3**.

Phone B again:

- [ ] 11. **Lihat dinding kenangan**. The photo is visible (not a broken picture), the wish shows, the voice note plays.
- [ ] 12. React with an emoji, and add a comment on a photo. Both appear.

Money path (Phone A, then the admin):

- [ ] 13. Phone A: **Majlis saya**, **Naik taraf pakej**. A note says online payment is not open and shows **017-265 5375**. Press **Naik taraf melalui WhatsApp**: WhatsApp opens with a message already written (package, price, the couple's names, their link, an ID). **Do not send it.**
- [ ] 14. Sign in as `aimanhakimcy@gmail.com` on another browser or phone, open **Admin**, search the couple's email, press **Aktifkan Kenang Warkah**, confirm. On Phone A the package is now **Kenang Warkah**; on Phone B, reload the create screen and a **Video** tile appears.

## Full checklist

### Laptop layout (open these on a laptop or desktop browser, 1000 px wide or more)
- [ ] Couple pages use the whole window, not a phone column: **/app** (weddings side by side), **Ubah butiran** (two columns with a sticky live preview), the **dashboard** (header across the top, the five sections down the left, content beside them; **Tetapan** in two columns; **Semakan** in two columns with the approve bar under the content), **Reka kod QR** (the sheet on the left, controls on the right), **Laporan**, **Album**, and the sign-in screen (a centred card).
- [ ] Staff **/app/admin** lists the weddings in two columns with a narrow search box.
- [ ] **Guest pages stay a phone-width column** even on a laptop: the landing page, **Cipta Kenangan**, the wall, the quiz, `/join` and the `/w/...` page.
- [ ] On a phone every page above is the same single column as before, with no sideways scrolling.

### A0. The public pages (any phone, no sign-in)
- [ ] `/` shows the maroon home page: **Dinding kenangan majlis anda…**, the three steps, features, pricing cards and the FAQ. No sideways scrolling, nothing cut off, and the buttons are easy to hit.
- [ ] **Cipta majlis percuma** goes to `/app`. **Lihat contoh dinding** opens the demo wall at `/demo`. **Log masuk** goes to `/app`.
- [ ] `/harga` shows two plans (**Percuma** and **Warkah Premium, RM79**) and the comparison table (it scrolls sideways inside its own box on a narrow phone). The numbers match what the upgrade page and the admin offer.
- [ ] The **BM / EN** switch changes the whole page. The FAQ items open and close.
- [ ] **WhatsApp 017-265 5375** opens WhatsApp with a message written.
- [ ] Footer links **Notis Privasi** (`/privasi`) and **Terma Perkhidmatan** (`/terma`) open readable pages on the phone, in Malay and English. The sign-in screen links to both, and the guest send screen has a small **Notis privasi** link under the consent box.

### A. Sign-in and email
- [ ] A code that is wrong gives "Kod tidak sah atau sudah tamat".
- [ ] Asking for another code within a minute gives "Kod baru sahaja dihantar. Tunggu seminit…".
- [ ] After signing in, closing the browser and reopening `/app` is still signed in. **Log keluar** signs out.
- [ ] Sign-in also works in a private/incognito tab.
- [ ] Try **three different providers** (Gmail, Outlook or Hotmail, Yahoo or another): where does the code email land? Record each (inbox, spam, nowhere).
- [ ] The email is readable on the phone (code large, not cut off), in the Gmail app and in the phone's own mail app.

### B. Creating a wedding
- [ ] The keyboard is sensible for each box, and no label or placeholder is cut off.
- [ ] Names with Malay words, an apostrophe (O'Brien), an ampersand and an emoji are kept exactly.
- [ ] A custom link with a space or capitals gives a clear message; a link someone already used says it is taken; `admin` is refused.
- [ ] A date in the past cannot be picked.
- [ ] If the first event fails but the wedding saves, you can fix just the event (try a taken link to see it).
- [ ] The QR code on Phone A's screen scans from Phone B at arm's length, and at a slight angle.
- [ ] Refresh on the **sudah sedia** screen: you land on **Majlis saya** with the event listed, and **Pautan & QR** brings the QR back.
- [ ] The phone's back gesture or button behaves sensibly on every screen (no trap, no blank page).

### C. The guest experience (Phone B)
- [ ] BM / EN toggle works; **A+** makes text bigger without breaking the layout.
- [ ] **Swafoto:** front and back camera switch, the timer (3 s and 5 s) counts down, the frame is drawn over the live view, filters and stickers work, the photo is not rotated or stretched.
- [ ] **Photo strips:** with **Strip krim** or **Strip marun** on, in the camera press **1 to 6** and pick a **layout** (small previews under the numbers), then take that many photos; or in **Muat naik** pick several photos (up to 6) and choose **Susun atur** in the frame step. Check each count draws cleanly (nothing cut off, names readable) and that sending works. On the free package a strip is limited to 2 photos.
- [ ] **Muat naik:** pick 1 photo, then several. An **iPhone photo (HEIC)** works, and so does a large one.
- [ ] **Ucapan:** the card colours change, a long wish fits, an emoji is kept.
- [ ] **Nota suara:** it stops at the limit shown ("sehingga 15 saat" on the free package), and you can listen before sending.
- [ ] After sending: **Kongsi ke Story** opens the phone's share sheet with an image; **Simpan** saves it; **Tambah lagi** starts another.
- [ ] `/join` with the **event code** (and with the hashtag) opens the right event.
- [ ] **Weak signal:** start a send, then turn on airplane mode (or move out of range). A brief message says **"Tiada sambungan internet. Semak sambungan anda dan cuba lagi."** and the Send button works again (it is not locked). Turn the signal back and retry: **the memory arrives exactly once**, even if the first send had actually got through (check the dashboard count). Do the same for a **reaction** and a **comment** (a comment is also posted once): each should explain itself instead of doing nothing.
- [ ] **The free limit:** the **Swafoto** and **Muat naik** tiles show **"Baki 10 gambar"** and count down as photos arrive ("Baki 1 gambar" at the end). At the limit both tiles switch off with **"Had gambar telah dicapai"** and a note says a wish or voice note still works (which they do). Check the same texts in **English** (the EN toggle). Wishes and voice notes never show a count.
- [ ] **Uploads closed:** on Phone A, dashboard, **Tetapan**, **Muat naik tetamu**, **Tutup muat naik** (confirm). The **Ringkasan** tab shows a red "Muat naik ditutup" banner. On Phone B the landing page says "Muat naik ditutup" and every tile on the create screen is off. **Buka semula muat naik** brings it back.
- [ ] No Video or Boomerang tile on the free package.

### B2. Editing details (Phone A)
- [ ] **Majlis saya**, **Ubah butiran**. The couple's names, date, venue and address are filled in. Change a name and the venue, **Simpan butiran**: "Disimpan", and Phone B's guest page shows the new name.
- [ ] **Warna halaman tetamu:** pick another colour set, **Simpan warna**. Reload Phone B's guest page: the colours changed.
- [ ] Per event: change the name, add a **hashtag** (a bad one like `a b!` is refused with a message) and an **Ucapan sambutan**. Phone B's landing page shows the hashtag and the greeting under the names.
- [ ] **Gambar muka depan:** under an event, **Pilih gambar**, pick a photo from the phone (try a portrait photo and an iPhone HEIC one: HEIC may be refused with "Gunakan gambar JPG, PNG atau WebP", which is expected for now). A crop box opens: drag the picture with a finger, slide to zoom, **Guna gambar ini**. The cover appears in the editor, and on Phone B's guest page (within about 30 seconds) behind the names. **Tukar gambar** and **Buang gambar** work.
- [ ] **Hiasan halaman:** pick **Botani**, **Kertas** and **Songket** in turn (**Simpan warna dan hiasan**). Phone B's landing page shows leaves in two corners, a paper grain with a double frame, and a gold woven band along the top and bottom. Names and buttons stay easy to read, also with a cover photo behind them.
- [ ] **Masa mula** and **Tempat majlis ini**: set a time (try 19:30) and a place. Phone B's landing page shows them under the names ("7.30 malam · Hotel ...", in English "7:30 PM"). Leave the place empty and the wedding's venue is used.
- [ ] **Skrin sambutan:** tick the box and save. Phone B opens the page with a full-screen welcome (names, greeting, **Masuk**); **Masuk** goes to the page, and it does not show again in the same visit.
- [ ] **Warna:** six built-in colour sets plus **Warna sendiri**: pick a dark main colour and a gold colour and save. A very pale main colour is refused with a message. The guest page, frames and QR sheets use the new colours.
- [ ] **Pratonton:** the phone frame in the editor shows the real guest page (**Sambutan**, **Halaman**, **Dinding**) and refreshes after each save.
- [ ] **Satu pautan untuk semua majlis** (`/w/<link>`): with two events, the page lists both with date, time and place; each opens its own page. A closed event is greyed out.
- [ ] The guest link under each event says it cannot be changed. Choosing a date in the past is refused.
- [ ] **Padam majlis ini** asks to confirm. After it, the event's link on Phone B says "Kenangan tidak dijumpai", and **Tambah majlis** does not give the slot back (the package's event count stays used).

### D. The couple's dashboard (Phone A)
- [ ] **Ringkasan** counts are right. **Semakan** lists new items newest first; **Luluskan**, **Tolak** and **Sembunyi** each do what they say.
- [ ] Photos load quickly on mobile data; voice notes play.
- [ ] **Tetapan:** choose **Ucapan bertulis sahaja**, then send a wish from Phone B: it appears on the wall **at once** while a photo still waits.
- [ ] **Tetapan:** write a **thank-you note**; Phone B sees it after sending.
- [ ] **Tetapan, Bingkai kamera:** ten frames are listed, each drawn on a stand-in photo (Polaroid, Tema, Songket, Botani, Kertas, Marun, Minimal, Strip krim, Strip marun, Tiada). On the **free package** only one can be on and the rest are greyed out, with a note about the limit. On a paid package, turn some on or off, use the arrows to order them (the first is marked **Utama**), and **Simpan bingkai**. At least one single-photo frame must stay on. Reload the dashboard: the choice is still there. On Phone B (after about 30 seconds) the frame row shows exactly those frames, starting on **Utama**, both in the camera and after picking a photo; try each new frame and check the names, date and hashtag are readable and the photo is not stretched. **Cuba sebagai tetamu** opens the guest flow.
- [ ] **Bingkai sendiri:** in the frame list, **Muat turun panduan** gives a guide image. Design a 1000 × 1250 px PNG with a transparent middle (Canva: download with a transparent background) and **Muat naik PNG**. A square or non-4:5 image, or a PNG with no transparent part, is refused with a clear message. After uploading, turn it on and put it first: Phone B's camera shows your border over the live view, and the photo comes out with the border on it. **Buang** removes it and it disappears from the guests' list.
- [ ] **Kuiz:** add a question; Phone B can play it.
- [ ] **Muat turun:** download one photo to the phone.
- [ ] **Reka kod QR** (dashboard, Ringkasan): six looks (Klasik, Marun, Minimal, Botani, Songket, Kertas) each show a real small preview. **Ayat:** change the occasion line and add a note, and the sheet updates; turn the hashtag, code and steps on and off. **Semak & cetak:** pick A6, A5, A4 or A3. **Cetak / simpan PDF** opens the print dialog on the chosen paper (a laptop is easier for this; on a phone use Save as PDF) and the printed page is one sheet. Scan the QR from a screen and from a printout with a second phone: it opens the guest page. Leave the page and come back: your design is still there (it is kept on that device). **Muat turun kod QR sahaja** saves a PNG. **Cetak untuk saya** (last step): changing the quantity updates the WhatsApp message, which opens with your design, size, quantity and event link already written.
- [ ] **Live Wall** (dashboard, **Tetapan**, **Live Wall**): choose **Satu gambar** or **Galeri**, a speed, and what to show (wishes, QR, the "who just added" line). Paste a YouTube playlist link as music (a non-YouTube address is refused). **Buka paparan** on a laptop or TV: a start screen with your names appears; press **Mula paparan** once. It goes fullscreen, the screen does not dim, the music starts (a small player in the corner; the **♪** button hides it) and approved memories appear. **Galeri** shows six tiles that change one at a time. Send a new photo from Phone B: it appears within about 10 seconds. After 3 seconds without moving the mouse the buttons hide; **F** toggles fullscreen. On a screen with no mouse use the link with `?auto=1` added to start without a tap (sound may then be blocked by the browser).

### E. The wall
- [ ] Tabs (**Semua**, **Foto**, **Ucapan**, **Video**, **Suara**) show the right counts.
- [ ] The seven-emoji picker opens; one reaction per phone; tapping the same one removes it; the count updates.
- [ ] Tapping a photo opens it large, with comments.

### F. Upgrading by WhatsApp
- [ ] The number is shown as **017-265 5375** and the link goes to the same number.
- [ ] With the WhatsApp app installed it opens the app; without it, WhatsApp Web (try both if you can).
- [ ] The message is readable, with line breaks, and the link inside it opens the couple's page.
- [ ] Both packages have a button; the second one's price and message are for **Penuh**.

### G. The admin and the paid packages
- [ ] `aimanhakimcy@gmail.com` signs in and sees **Admin** on the first screen. A normal couple does **not**.
- [ ] Search finds the couple by part of their email, by their link, and by their wedding ID.
- [ ] **Aktifkan Kenang Warkah** is pre-filled with **79**. The confirmation dialog works on a phone; after confirming, the card shows the new package.
- [ ] The couple's phone shows **Kenang Warkah**; **Naik taraf pakej** now offers only **Penuh**, at **RM70** "beza harga (harga penuh RM149)".
- [ ] **Video (mid package):** on Phone B record a 30-second video, add a caption, send, approve it on Phone A.
  - [ ] It plays on the phone that recorded it, **and on the other phone** (record on Android and play on iPhone, then the reverse). **Report any that will not play.**
  - [ ] There is **no Boomerang** tile yet.
- [ ] **Aktifkan Kenang Warkah Penuh** (amount 70): a **Boomerang** tile appears for the guest (the 3-photo strip is already there on Kenang Warkah); the dashboard's **Muat turun** has the ZIP and the highlight video. Try the highlight video on the phone: it records in real time and needs the screen kept on.
- [ ] After that, the admin card says **Sudah pada pakej tertinggi**, and the couple's upgrade page says they are on the highest package.

### H. Devices and networks (a quick matrix)
Do the smoke test steps 6 to 12 at least once on each of these, and write down anything odd:
- [ ] iPhone, Safari
- [ ] Android, Chrome
- [ ] An older or low-end phone, if you can borrow one
- [ ] Mobile data, and Wi-Fi
- [ ] Phone in silent mode (does a video still play with sound when tapped?)
- [ ] Low Power Mode on an iPhone (does recording or upload stall?)

### I. Overnight (optional)
- [ ] The **expiry reminder email**: it is sent by the daily job at about 04:00 Malaysia time, once the wall is within 2 days of closing. For a free wedding dated today, that is about **two days later, at 04:00**. Check that it arrives (inbox or spam), reads well, and its links open. (Needs at least one photo on the wall.)

## Known rough edges (not news)

1. **Nothing links to `/app`.** Type or bookmark the address.
2. **`http://` is not redirected to `https://`** until "Always Use HTTPS" is turned on in Cloudflare, and sign-in does not stick over plain http.
3. **The admin cannot undo** an activation, and no receipt is sent. Payment is manual until the business bank account exists.
4. **No separate welcome screen yet** (the landing page with its greeting is the welcome), no cover on the slideshow or standee, and no way to edit a wedding's guest link. HEIC photos cannot be used as a cover (the app has no converter).
5. **Video across iPhone and Android is unproven.** The app records MP4 where the phone allows and WebM otherwise, and an older iPhone cannot play WebM.

## How to report a problem

## The new guest loop (Sampul, phase 2)

Use a real phone, once on iPhone (Safari) and once on Android (Chrome).

1. [ ] Open an event link, tap **Cipta kenangan**. The first thing under the title is **Ambil swafoto**; a free event shows "Baki n gambar".
2. [ ] Tap **Ambil swafoto**, allow the camera, take a photo. You land on **Hias & hantar** with the photo in its frame.
3. [ ] Type a name. On your first post a tick appears ("Saya bersetuju..."); tick it and tap **Hantar**. The envelope seals and the print develops in about a second; the status line goes from "Menghantar…" to "Dihantar".
4. [ ] Send a second memory. This time there is **no tick**, only a line under Hantar.
5. [ ] Deny the camera permission (iPhone: Settings, Safari, Camera). The camera screen says so and the gallery button still works.
6. [ ] **Offline**: turn on airplane mode at **Hantar**. You see "Belum dihantar · tiada sambungan" and the photo stays. Turn airplane mode off: it should send by itself, once. Close the tab while offline and reopen the link later: it should still send.
7. [ ] On a free event at its limit: the main button is **Tulis ucapan**, and photos show "Had dicapai".
8. [ ] **Live camera (switch, off by default).** Open an event link with `?livecam=1` on the end. The choose screen shows the framed front camera, and **Ambil swafoto** takes the photo straight from it (two taps from the link to Hias & hantar). Then try with the camera permission denied: the preview should disappear and the button should open the normal camera screen. Open with `?livecam=0` to turn it off again. **It ships only if this works on both phones.**

## The guest wall (Sampul, phase 3)

1. [ ] Open the wall (**Lihat dinding kenangan**). Prints sit on the page at slight angles; a voice note or video takes the full width; scrolling a long wall stays smooth.
2. [ ] **One tap** on the heart under a print reacts (tap again to take it back). **Press and hold** it: a paper tab with all seven reactions opens. Pick one.
3. [ ] Tap a print: the sheet shows the memory with all reactions as plain buttons, comments, and **Kongsi ke Story**.
4. [ ] Send a photo, then open the wall: your own memory is at the top with a **dashed edge** and "Menunggu kelulusan · hanya anda nampak" (if the couple approves photos). Ask a friend to open the wall on their phone: they must not see it.
5. [ ] With two phones: send from one while the other sits on the wall. At the top of the page the new print settles in by itself. Scroll down a little first and a **"1 kenangan baru"** chip appears instead, and the page does not move; tap the chip to go up.
6. [ ] Open the **Cabaran** tab (only appears when the couple set challenges): tap **Sertai cabaran** and you land on the camera with that challenge attached. Come back with the back button: the wall keeps your place.
7. [ ] Turn the phone to dark mode: the wall goes dark, the prints stay paper, and the back button is still visible.
8. [ ] Turn on large text (**A+**) and check nothing is cut off.

## The couple's side (Sampul, phase 4)

1. [ ] Open `/app` signed out: a cream page with the wordmark, **not** the old maroon one. Type a wrong address ("abc"): a plain message under the field.
2. [ ] Ask for a code. On the next screen the title is **Masukkan kod**, the big six-digit field is focused, and "Hantar semula dalam 60 s" counts down. Type six digits: it signs in without a button press. Try a wrong code: "Kod tidak betul atau sudah tamat".
3. [ ] **Majlis saya**: each event shows a status ("Aktif · n hari lagi", "Tamat dalam n hari" or "Tamat") and one filled button, **Papan pemuka**.
4. [ ] A new account: **Cipta majlis anda** asks only for the short names, date, place and event name (full names are in Ubah butiran). After creating, "Majlis anda sudah siap" shows the seal, link and QR, and the main button is **Pilih rupa halaman**.
5. [ ] **Upgrade by WhatsApp**: tap "Naik taraf melalui WhatsApp", come back to Majlis saya: a note "Menunggu pengaktifan" with **Tutup**. It goes away by itself once the package is activated.
6. [ ] **Editor (Ubah butiran)**: tabs Butiran, Rupa, Acara, Pratonton. Change the place and leave the field: the header says "Disimpan" and a bar offers **Buat asal** for six seconds. Tap it: the old value comes back.
7. [ ] Pick a colour set: it saves at once and the preview (tab **Pratonton** on a phone, beside the form on a laptop) shows the real guest page in the new colours.
8. [ ] Turn on airplane mode and change a field: "Belum disimpan" and a plain message, nothing lost silently.

## The event dashboard (Sampul, phase 5)

Do this on the day of an event, or send a few photos first to an event with approvals on ("Saya luluskan satu persatu").

1. [ ] **Ringkasan**: when memories are waiting, the first card says so ("n kenangan menunggu semakan") and takes you to **Semakan** in one tap.
2. [ ] In **Semakan**, tap **Luluskan** on one row: it leaves the list at once and a bar says "Diluluskan 1 · Buat asal". Tap **Buat asal** within six seconds: it comes back. No confirm box appears for approving, rejecting or hiding.
3. [ ] **Swipe** a row to the right: approved. To the left: rejected. Scrolling the list with your thumb must not change anything by accident.
4. [ ] **Press and hold** a row: it starts choosing several, with that one chosen. Nothing is chosen until you do it. The bottom bar shows the count ("Luluskan 3").
5. [ ] **Luluskan semua (n)** asks once, with the number, and approves exactly those.
6. [ ] The **Disembunyikan** list shows what you rejected or hid; **Paparkan semula** puts one back on the wall.
7. [ ] Turn off the signal and approve one: it comes back to the list with a plain message, not lost.
8. [ ] On a laptop: **J** and **K** move down and up, **A** approves, **H** takes away, **X** chooses, **Z** undoes. The keys are printed on the buttons.
9. [ ] **Padam** (inside a memory) is the only thing that still asks first, and says exactly what goes.

## Print and the TV (Sampul, phase 6)

1. [ ] **QR sheet**: open `/<event>/standee`. The code on every look is **black on a white tile** (not maroon). Print one of each look at **A6 on a home printer**, in colour and on a black-and-white printer, and scan each with **three different phones** at arm's length, once in dim light. This is the check the software test below cannot replace.
2. [ ] Print one at **A3** (or A4) and scan it from two metres.
3. [ ] **Live Wall**: open `/<event>/slideshow` on a real TV or projector (use a laptop with an HDMI cable). Tap **Mula paparan**. From the back of the room the couple's names, the "Imbas untuk tambah kenangan" line and the QR should be readable, and nothing important should be cut off at the screen edges (everything keeps 5% clear).
4. [ ] Scan the QR **on the TV** with a phone from your seat.
5. [ ] While it runs, send a photo from a phone: it appears gently, one tile at a time, and the line at the bottom says who added what.
6. [ ] Turn the laptop's wifi off for a minute: the wall keeps showing what it has, with one quiet line "Tiada sambungan…", and carries on by itself when the wifi returns.

## The public site (Sampul, phase 7)

1. [ ] Open the home page in a fresh tab. The envelope in the top picture **opens by itself** (about a second and a half), then three notes land around it. Open the home page again in the same tab: it is already open. Tap or scroll while it opens: it jumps to the end at once.
2. [ ] On a phone with **Reduce motion** turned on in the phone's settings: the envelope is simply open and nothing slides in as you scroll.
3. [ ] At the foot of the page, tap **Kurangkan gerakan**: it becomes "Gerakan penuh", and after a reload nothing animates. (This is kept on that phone only.)
4. [ ] Scroll down the home page: each section fades up gently as it comes into view. Jump straight to the bottom with a menu link: nothing you skipped is left blank.
5. [ ] Switch to **EN**: the whole home page, the pricing page and the footer read naturally in English (no Malay left over).
6. [ ] Sign in as Warkah staff and open `/app/admin`: search for a wedding by email, activate a package: the confirm shows the names and the amount and says it cannot be undone from that screen.

For each `[!]`, send me:
- **What you did**, step by step, and **what you expected**.
- **What happened**: a screenshot or screen recording, and the exact words of any message.
- **The phone**: model, iOS or Android version, and the browser.
- **Network** (Wi-Fi or mobile data) and the **time**.
- **The link** of the event, and the email you used.

## Clean up afterwards

Test weddings, memories and users stay in the staging database (memories are removed by the daily job once a wall closes, but wedding and user rows are not). Tell me the emails you used and I will delete their data. Do not
delete anything yourself from the database.

## v2 phase 1: the guest loop (letter opening, camera, postmark send)

Do these on a real iPhone (Safari) and a real Android phone (Chrome), on mobile data.

1. **Opening.** Open an event page that has a cover photo and the welcome screen on (add `?welcome` to the link to force it). Tap the seal: it breaks in two, the flap opens, the card rises, the photo grows to fill the top, and the page is usable within about 2.4 s. Try the "Langkau" link and a tap anywhere during the animation: both must jump to the finished page. Turn on "Reduce motion" in the phone settings: no animation should play and the page must appear at once.
2. **Camera swipe.** Swipe the viewfinder left and right: the frame changes, the page does not scroll sideways, a vertical scroll still works. The arrows and the dots do the same. Check the frame name and the date are inside the photo that is taken.
3. **Mode tabs.** Gambar and Jalur switch in place. Boomerang and Video open their own camera when the event has them; when it has not, the tab shows a lock and a short message.
4. **Hantar.** Tap "Hantar": the print turns over, gets a postmark and drops into "Peti kenangan", then the thank-you appears and the photo develops. Turn on airplane mode before tapping: the send must still queue (the usual offline notice), and the ceremony must not hang. Tap anywhere during it: it skips to the thank-you.
5. **Sound and vibration.** On the home page of the review board (`/papan`) switch sound on: the first tap is what lets iPhone play sound. Check the thump, shutter and stamp are soft enough for a quiet room. Android should also vibrate lightly on the thump and stamp.
6. **Page transitions.** Going from the event page to the camera and to the wall cross-fades (Safari 18 and Chrome). Older Safari simply swaps the page.

## v2 phase 2: the wall as a washing line

On a real phone, on a wall with at least 40 memories (use the demo or an event with test uploads):

1. Prints hang three to a row on a rope and sway a little. Scroll quickly: it must stay smooth, and rows far off screen must not be animating. Turn on "Reduce motion": the sway stops.
2. Tap a print: it comes down to the middle while the rest dims. Check a photo, a strip, a wish, a voice note (the player works) and a video (controls work).
3. Use the arrows to step through, and the "Letak semula" button to put it back. Open "Komen" from the lowered print: the comments sheet opens, and reactions still work (tap for the heart, hold for the fan).
4. A new memory arriving while you are at the top lands on the line with the settle animation; while you are further down it only shows the "n kenangan baru" chip.
5. Check the tabs (Foto, Ucapan, Cabaran, Video, Suara, Imbas kembali) and the "waiting for approval" print you just sent (dashed outline).

## v2 phase 3: the TV Live Wall (do this on the real TV or projector)

1. Open `/<slug>/slideshow` on the TV browser. The start screen shows the couple's names, the "Mula paparan" button and a sound switch. Tapping the switch must not start the wall; tapping anywhere else (or pressing Enter) does: fullscreen, the prints drop onto the table one after another, and (with sound on) a soft chime plays.
2. The prints lie on a maroon table and drift very slowly. Check that none is hidden behind the names (bottom left) or the QR (bottom right), and that the text on the prints reads from 10 metres.
3. Approve a new memory from the dashboard on a phone. Within about 5 seconds the wall dims and blurs, an envelope "Daripada <name>" rises, the seal breaks, and the memory comes out of the envelope and settles in the middle, with its words beside it. After 7 seconds it shrinks onto the table and the count in the corner goes up by one. Check a photo, a wish, a voice note (the player moves; it plays aloud only if sound is on) and a video (it comes out on its side and turns to landscape).
4. Approve three memories at once: the arrivals must play one after another, never over each other.
5. Leave it running for an hour: it must not slow down or reshuffle every print at once, and the screen must stay awake.
6. In the dashboard under the Live Wall settings, "Meja cetakan" is now the first layout and the default; "Satu gambar" and "Galeri" still work, and a new memory then also arrives with the envelope before the slides carry on.

## v2 phase 4: the public site (home, pricing, privacy and terms)

On a real iPhone and Android phone, on mobile data, and on a laptop:

1. **Home, the letter.** Open the home page: the headline words rise in, the ink line draws, and after about 2.6 s the seal on the right breaks by itself and the photo fills the panel. Tap or drag the seal before that: it must open at once. "Langkau" must skip. With "Reduce motion" on, the photo must be there already.
2. **Cara (the sticky phone).** Scroll through the four steps: the phone changes (scan, camera, frame, postmark) and the line fills. Tapping a step jumps to it. On a phone the small phone stays at the top while the steps scroll under it: check the text is never hidden.
3. **QR cards.** Tap each tab: the card turns over. "Cuba imbas" sweeps a line over the QR, shows a toast, and scrolls to the wall. The QR itself must scan with a real phone and open `/demo`.
4. **The washing line.** Drag it sideways with a finger: it follows, keeps going after a flick, and springs back at the ends. Tap a print: it opens large; arrows, swipe and "Tutup" work.
5. **The TV.** Pick a type and tap "Hantar kenangan baharu": the envelope arrives inside the TV frame, the memory comes out, and a toast says it was added; the new print then appears on the washing line.
6. **Cuba sendiri** opens the demo with the letter opening (`/demo?welcome`); the demo has no welcome screen of its own, so check this link opens the page normally.
7. **Top bar.** It slims down on scroll, the thin line along it fills, "Cipta majlis percuma" joins it after the hero, the icon links jump to the sections, and EN switches every line to English.
8. **Pricing.** "Berapa majlis?" 1 and 2 move the "Disyorkan" flag; tapping a line opens its explanation; "Salin nombor" copies 0172655375; "WhatsApp" opens WhatsApp.
9. **Privacy and terms.** Both read as a letter with the seal, a contents list that jumps to each section, and an icon per heading. The wording is the app's own text in both languages (compare with the earlier version if in doubt).
10. All the figures, names and activity on the home page are samples: the label "Contoh" must be visible wherever they appear.

## v2 phase 5: creating a wedding and the "ready" page

On a real phone, signing in with a new e-mail address (one that has no wedding yet):

1. **The conversation.** After signing in you land on "Siapa yang bakal disatukan?". The card above fills in as you type. Tapping "Seterusnya" with nothing typed must say what is missing and not move on. Enter on the keyboard moves on. Answer all questions; at the end the list shows every answer and "Ubah" on each goes back to that question.
2. **Date.** The date question uses the phone's own date picker; a past date must be refused with a message.
3. **Skips.** The venue and the link can be skipped ("Langkau, isi kemudian"). With a link typed, the line under it shows the address the QR will use; a link that is already taken must show the "pautan itu sudah digunakan" message and keep the answers.
4. **Cipta majlis.** The page after it: the envelope rises, opens, the card comes out, the QR is drawn from left to right, the seal is pressed (soft thump and a light vibration if sound is on), then the buttons appear. Tap anywhere during it: it jumps to the buttons.
5. **Scan the QR** on that card with another phone: it must open the guest page of the new wedding.
6. The buttons: "Cetak kad meja" opens the print page, "Salin pautan" copies, "Kongsi WhatsApp" opens WhatsApp with the link, "Lihat halaman tetamu" and "Buka paparan TV" open those pages; "Pilih rupa halaman" opens the editor. With "Reduce motion" on, the page shows at once, finished.
7. On a laptop the card sits on the left and the questions on the right.

## v2 phase 6: the couple's workspace

On a real phone (and a laptop), signed in as a couple with at least one event that has memories waiting:

1. **Majlis saya.** Each event is a tilted invitation card; tapping one lifts it and shows what it needs next under the shelf: "Buka papan pemuka" for a running event, "Sediakan majlis" before the date, "Muat turun" after the wall closes. "Pautan & QR", the guest page, the TV, "Ubah butiran", "Tambah majlis" and "Naik taraf pakej" are all still reachable. An unfinished payment or a package waiting to be switched on still shows as a note above the shelf.
2. **Dashboard.** It opens with "n kenangan menunggu anda": the oldest waiting memory is shown large with "Lulus ke dinding" and "Sembunyi" (both can be undone for six seconds), and "Di TV sekarang" shows the latest photos with a button to the TV. Check a photo, a wish, a video (controls work) and a voice note.
3. **Phases.** Before the date the dashboard shows three get-ready rows (details, QR cards, test the TV); after the date it shows download, memory book and report.
4. **Review, stack mode.** In "Semakan" turn on "Mod tindanan": one memory at a time, the oldest first, the next two peeking out. Swipe right to approve (the card flies off with a LULUS stamp), left to hide, or use the buttons; "Buat asal" brings the last one back. The screen at the end says how many went to the TV and how many were hidden. On a laptop A, H and Z work. The list view is still there when the mode is off.
5. **Ubah butiran.** The editor has no boxes now; changes still save by themselves, the preview of the real guest page sits beside it on a laptop and under the "Pratonton" tab on a phone.

## v2 phase 7: the staff page and the guest page on a laptop

**Staff page** (`/app/admin`, signed in as an admin):
1. It opens on the search box. Typing finds weddings as you type (by e-mail, the couple's names or the wedding link); an empty box lists the newest. A search with one result opens it by itself; no result says so kindly.
2. Each row says the couple, e-mail and links, and the package with "Boleh diaktifkan" (it can be raised) or "Aktif" (already at the top). Open a row: one block per package it can move to, with the amount received (pre-filled with the price) and a note. "Aktifkan <pakej>" asks once, with the amount, then activates; the row updates at once. Nothing about SMS or phone search: that is not part of this round.

**Guest page on a laptop** (open the wedding link in a laptop browser, window wider than 900 px):
3. The photo stays on the left while the right side has "Gambar / Ucapan / Nota suara". Drag a picture from the computer onto the box (or click it): it shows the picture and "Seterusnya" carries it into the frame and send step. A written wish carries over into the wish card. If the photo limit is reached the photo box says so.
4. "Nota suara": with a microphone the button asks for permission and opens the recorder; without microphone support it says voice notes are easiest from a phone. Record, listen back and send a real voice note from a laptop browser (Chrome and Safari) and make sure it plays on the wall and in the dashboard.
5. A phone must still show the single-column page with "Cipta kenangan", unchanged.
