# The guest experience

Always one phone-width column. From scanning the QR to sending a memory, browsing the wall and playing the quiz, plus every edge state.

66 screens, 66 screenshots. Phone = 390 px wide, laptop = 1360 px wide. Test data: invented names, placeholder pictures (soft scenes) instead of real photos. [Back to the guide](README.md).

| # | Screen | Route | Shown to |
|---|---|---|---|
| 1 | [Welcome screen](#welcome-screen) | `/<event>` | guest |
| 2 | [Landing page (what a scan opens)](#landing) | `/<event>` | guest |
| 3 | [Landing hero (top of the page)](#landing-hero) | `/<event>` | guest |
| 4 | [Guest page on a laptop](#landing-on-laptop) | `/<event>` | guest |
| 5 | [Landing page of a second event](#landing-second-event) | `/<event>` | guest |
| 6 | [One link for all events](#wedding-hub) | `/w/<wedding>` | guest |
| 7 | [Landing page with uploads closed](#landing-uploads-closed) | `/<event>` | guest |
| 8 | [Landing page of a brand-new event](#landing-empty) | `/<event>` | guest |
| 9 | [Wall closed (expired)](#sealed) | `/<event>` | guest |
| 10 | [Event not found](#not-found) | `/<anything>` | guest |
| 11 | [Enter an event code (/join)](#join) | `/join` | guest |
| 12 | [Event code not found](#join-error) | `/join` | guest |
| 13 | [Colour set: royal-gold](#theme-royal-gold) | `/<event>` | guest |
| 14 | [Colour set: lover](#theme-lover) | `/<event>` | guest |
| 15 | [Colour set: glasshouse](#theme-glasshouse) | `/<event>` | guest |
| 16 | [Colour set: enchanted-garden](#theme-enchanted-garden) | `/<event>` | guest |
| 17 | [Colour set: midnight](#theme-midnight) | `/<event>` | guest |
| 18 | [Colour set: terracotta](#theme-terracotta) | `/<event>` | guest |
| 19 | [Colour set: custom](#theme-custom) | `/<event>` | guest |
| 20 | [Page decoration: botanical](#decoration-botanical) | `/<event>` | guest |
| 21 | [Page decoration: paper](#decoration-paper) | `/<event>` | guest |
| 22 | [Page decoration: songket](#decoration-songket) | `/<event>` | guest |
| 23 | [Choose how to share](#choose) | `/<event>/create` | guest |
| 24 | [Choose: photo limit reached](#choose-limit) | `/<event>/create` | guest |
| 25 | [Choose: uploads closed](#choose-closed) | `/<event>/create` | guest |
| 26 | [Camera](#camera) | `/<event>/create (Swafoto)` | guest |
| 27 | [Camera with timer on](#camera-timer) | `/<event>/create` | guest |
| 28 | [Camera in group mode](#camera-group) | `/<event>/create` | guest |
| 29 | [Camera with the Polaroid frame](#camera-frame-polaroid) | `/<event>/create` | guest |
| 30 | [Camera in strip mode](#camera-strip) | `/<event>/create` | guest |
| 31 | [Pick a frame (after choosing a photo)](#frame-step) | `/<event>/create` | guest |
| 32 | [Frame preview: Bingkai sendiri](#frame-bingkai-sendiri) | `/<event>/create` | guest |
| 33 | [Frame preview: Marun](#frame-marun) | `/<event>/create` | guest |
| 34 | [Frame preview: Polaroid](#frame-polaroid) | `/<event>/create` | guest |
| 35 | [Frame preview: Tema](#frame-tema) | `/<event>/create` | guest |
| 36 | [Frame preview: Strip krim](#frame-strip-krim) | `/<event>/create` | guest |
| 37 | [Frame preview: Tiada](#frame-tiada) | `/<event>/create` | guest |
| 38 | [Frame step with a look and sticker chosen](#frame-step-options) | `/<event>/create` | guest |
| 39 | [Send screen (photo), nothing filled in](#compose-photo-empty) | `/<event>/create` | guest |
| 40 | [Send screen (photo), ready to send](#compose-photo-ready) | `/<event>/create` | guest |
| 41 | [Thank-you screen (photo awaiting approval)](#sent-photo) | `/<event>/create` | guest |
| 42 | [Write a wish (card)](#compose-wish-empty) | `/<event>/create (Ucapan)` | guest |
| 43 | [Wish card filled in (maroon paper)](#compose-wish-ready) | `/<event>/create` | guest |
| 44 | [Thank-you screen (wish, appears at once)](#sent-wish) | `/<event>/create` | guest |
| 45 | [Voice note: ready to record](#voice-idle) | `/<event>/create (Nota suara)` | guest |
| 46 | [Voice note: recording](#voice-recording) | `/<event>/create` | guest |
| 47 | [Voice note: listen back](#voice-review) | `/<event>/create` | guest |
| 48 | [Video message camera](#video-camera) | `/<event>/create (Video)` | guest |
| 49 | [Boomerang camera](#boomerang-camera) | `/<event>/create (Boomerang)` | guest |
| 50 | [Sending without internet](#send-offline) | `/<event>/create` | guest |
| 51 | [Memory wall](#wall) | `/<event>/wall` | guest |
| 52 | [Wall tab: Foto 17](#wall-tab-1) | `/<event>/wall` | guest |
| 53 | [Wall tab: Ucapan 7](#wall-tab-2) | `/<event>/wall` | guest |
| 54 | [Wall tab: Cabaran 6](#wall-tab-3) | `/<event>/wall` | guest |
| 55 | [Wall tab: Video 1](#wall-tab-4) | `/<event>/wall` | guest |
| 56 | [Wall tab: Suara 1](#wall-tab-5) | `/<event>/wall` | guest |
| 57 | [Wall tab: Imbas kembali 2](#wall-tab-6) | `/<event>/wall` | guest |
| 58 | [Memory opened (reactions and comments)](#wall-memory-sheet) | `/<event>/wall` | guest |
| 59 | [Memory wall with nothing yet](#wall-empty) | `/<event>/wall` | guest |
| 60 | [Couple quiz: a question](#quiz-question) | `/<event>/quiz` | guest |
| 61 | [Couple quiz: after answering](#quiz-answered) | `/<event>/quiz` | guest |
| 62 | [Couple quiz: result](#quiz-result) | `/<event>/quiz` | guest |
| 63 | [Landing page in English](#landing-en) | `/<event>` | guest |
| 64 | [Choose how to share, English](#choose-en) | `/<event>/create` | guest |
| 65 | [Landing page with large text (A+)](#landing-large-text) | `/<event>` | guest |
| 66 | [Wall with large text](#wall-large-text) | `/<event>/wall` | guest |

## 1. Welcome screen
<a id="welcome-screen"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** welcome screen on
- **What it shows:** Optional full-screen welcome the couple switches on: cover photo, names, date, greeting, time and place, one Masuk button, language switch.

![Welcome screen, mobile](screens/guest/welcome-screen--mobile.jpg)

## 2. Landing page (what a scan opens)
<a id="landing"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** busy event, themed, with cover
- **What it shows:** Hero (cover photo behind the names, songket band, monogram, names, date, time and place, tagline, hashtag), big Cipta Kenangan button, Lihat count, Teka Pengantin quiz button, 'memories so far' strip, credit.

![Landing page (what a scan opens), mobile](screens/guest/landing--mobile.jpg)

## 3. Landing hero (top of the page)
<a id="landing-hero"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **What it shows:** Just the hero block, for comparing themes.

![Landing hero (top of the page), mobile](screens/guest/landing-hero--mobile.jpg)

## 4. Guest page on a laptop
<a id="landing-on-laptop"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** laptop
- **What it shows:** Guest pages stay one phone-width column, centred, even on a wide screen.

![Guest page on a laptop, desktop](screens/guest/landing-on-laptop--desktop.jpg)

## 5. Landing page of a second event
<a id="landing-second-event"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** event 2 of 2
- **What it shows:** Each event of a wedding has its own link, cover, time and place; the wedding's theme is shared.

![Landing page of a second event, mobile](screens/guest/landing-second-event--mobile.jpg)

## 6. One link for all events
<a id="wedding-hub"></a>

- **Route:** `/w/<wedding>`
- **Shown to:** guest
- **State:** two events
- **What it shows:** Wedding page listing its events with date, time and place; each card opens that event. A closed event is greyed out.

![One link for all events, mobile](screens/guest/wedding-hub--mobile.jpg)

## 7. Landing page with uploads closed
<a id="landing-uploads-closed"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** uploads closed
- **What it shows:** The main button is replaced by 'Muat naik ditutup. Anda masih boleh melihat dinding kenangan.'. Pink theme with botanical decoration.

![Landing page with uploads closed, mobile](screens/guest/landing-uploads-closed--mobile.jpg)

## 8. Landing page of a brand-new event
<a id="landing-empty"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** empty event, default theme
- **What it shows:** No memories yet: the strip says 'Jadilah yang pertama meninggalkan kenangan.' and the count is 0.

![Landing page of a brand-new event, mobile](screens/guest/landing-empty--mobile.jpg)

## 9. Wall closed (expired)
<a id="sealed"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** expired
- **What it shows:** 'Warkah ini telah dimeterai': the wall is closed and its data deleted.

![Wall closed (expired), mobile](screens/guest/sealed--mobile.jpg)

## 10. Event not found
<a id="not-found"></a>

- **Route:** `/<anything>`
- **Shown to:** guest
- **State:** unknown link
- **What it shows:** Unknown link: message and a hint to rescan the QR or enter the code.

![Event not found, mobile](screens/guest/not-found--mobile.jpg)

## 11. Enter an event code (/join)
<a id="join"></a>

- **Route:** `/join`
- **Shown to:** guest
- **State:** empty
- **What it shows:** For guests who cannot scan: type the code printed on the card or the hashtag.

![Enter an event code (/join), mobile](screens/guest/join--mobile.jpg)

## 12. Event code not found
<a id="join-error"></a>

- **Route:** `/join`
- **Shown to:** guest
- **State:** error
- **What it shows:** Wrong code: an inline error.

![Event code not found, mobile](screens/guest/join-error--mobile.jpg)

## 13. Colour set: royal-gold
<a id="theme-royal-gold"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** theme royal-gold
- **What it shows:** Guest landing hero in the royal-gold colour set.

![Colour set: royal-gold, mobile](screens/guest/theme-royal-gold--mobile.jpg)

## 14. Colour set: lover
<a id="theme-lover"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** theme lover
- **What it shows:** Guest landing hero in the lover colour set.

![Colour set: lover, mobile](screens/guest/theme-lover--mobile.jpg)

## 15. Colour set: glasshouse
<a id="theme-glasshouse"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** theme glasshouse
- **What it shows:** Guest landing hero in the glasshouse colour set.

![Colour set: glasshouse, mobile](screens/guest/theme-glasshouse--mobile.jpg)

## 16. Colour set: enchanted-garden
<a id="theme-enchanted-garden"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** theme enchanted-garden
- **What it shows:** Guest landing hero in the enchanted-garden colour set.

![Colour set: enchanted-garden, mobile](screens/guest/theme-enchanted-garden--mobile.jpg)

## 17. Colour set: midnight
<a id="theme-midnight"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** theme midnight
- **What it shows:** Guest landing hero in the midnight colour set.

![Colour set: midnight, mobile](screens/guest/theme-midnight--mobile.jpg)

## 18. Colour set: terracotta
<a id="theme-terracotta"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** theme terracotta
- **What it shows:** Guest landing hero in the terracotta colour set.

![Colour set: terracotta, mobile](screens/guest/theme-terracotta--mobile.jpg)

## 19. Colour set: custom
<a id="theme-custom"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** theme custom
- **What it shows:** Guest landing hero in the custom colour set.

![Colour set: custom, mobile](screens/guest/theme-custom--mobile.jpg)

## 20. Page decoration: botanical
<a id="decoration-botanical"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** decoration botanical
- **What it shows:** Landing hero with the botanical decoration.

![Page decoration: botanical, mobile](screens/guest/decoration-botanical--mobile.jpg)

## 21. Page decoration: paper
<a id="decoration-paper"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** decoration paper
- **What it shows:** Landing hero with the paper decoration.

![Page decoration: paper, mobile](screens/guest/decoration-paper--mobile.jpg)

## 22. Page decoration: songket
<a id="decoration-songket"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** decoration songket
- **What it shows:** Landing hero with the songket decoration.

![Page decoration: songket, mobile](screens/guest/decoration-songket--mobile.jpg)

## 23. Choose how to share
<a id="choose"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** paid package
- **What it shows:** Six tiles on a paid package: Swafoto, Muat naik, Ucapan, Nota suara, Video, Boomerang, plus the couple's photo challenge card. Photo tiles show 'Baki N gambar' when the package caps photos.

![Choose how to share, mobile](screens/guest/choose--mobile.jpg)

## 24. Choose: photo limit reached
<a id="choose-limit"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** photo limit
- **What it shows:** Free package, 10 of 10 photos used: Swafoto and Muat naik are switched off with 'Had gambar telah dicapai' and a red note; wishes and voice notes still work.

![Choose: photo limit reached, mobile](screens/guest/choose-limit--mobile.jpg)

## 25. Choose: uploads closed
<a id="choose-closed"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** uploads closed
- **What it shows:** Every tile is switched off and the note explains uploads are closed.

![Choose: uploads closed, mobile](screens/guest/choose-closed--mobile.jpg)

## 26. Camera
<a id="camera"></a>

- **Route:** `/<event>/create (Swafoto)`
- **Shown to:** guest
- **State:** camera open, custom frame
- **What it shows:** Full-screen dark camera: the chosen frame drawn over the live view, timer and group chips, flip camera, gallery shortcut, big shutter, frame picker row. (Camera feed here is a test pattern.)

![Camera, mobile](screens/guest/camera--mobile.jpg)

## 27. Camera with timer on
<a id="camera-timer"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** timer 3s
- **What it shows:** Tapping the timer chip cycles Off, 3s, 5s, 10s.

![Camera with timer on, mobile](screens/guest/camera-timer--mobile.jpg)

## 28. Camera in group mode
<a id="camera-group"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** group mode
- **What it shows:** Group mode: longer timer, a hint to squeeze everyone into the frame, a spoken count.

![Camera in group mode, mobile](screens/guest/camera-group--mobile.jpg)

## 29. Camera with the Polaroid frame
<a id="camera-frame-polaroid"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** polaroid
- **What it shows:** The frame is drawn over the live view so the guest sees the result.

![Camera with the Polaroid frame, mobile](screens/guest/camera-frame-polaroid--mobile.jpg)

## 30. Camera in strip mode
<a id="camera-strip"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** strip
- **What it shows:** Strip frames take 1 to 6 photos; number buttons pick how many, small previews pick the layout for that count, and the overlay says 'Gambar 1 / 4'.

![Camera in strip mode, mobile](screens/guest/camera-strip--mobile.jpg)

## 31. Pick a frame (after choosing a photo)
<a id="frame-step"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** custom frame selected
- **What it shows:** Step 1 of 2: the framed photo preview, a row of the frames the couple enabled, photo looks (Asal, Hangat, Hitam putih, Filem), stickers, 'put my name on the photo' switch.

![Pick a frame (after choosing a photo), mobile](screens/guest/frame-step--mobile.jpg)

## 32. Frame preview: Bingkai sendiri
<a id="frame-bingkai-sendiri"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** frame Bingkai sendiri
- **What it shows:** The photo in the "Bingkai sendiri" frame.

![Frame preview: Bingkai sendiri, mobile](screens/guest/frame-bingkai-sendiri--mobile.jpg)

## 33. Frame preview: Marun
<a id="frame-marun"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** frame Marun
- **What it shows:** The photo in the "Marun" frame.

![Frame preview: Marun, mobile](screens/guest/frame-marun--mobile.jpg)

## 34. Frame preview: Polaroid
<a id="frame-polaroid"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** frame Polaroid
- **What it shows:** The photo in the "Polaroid" frame.

![Frame preview: Polaroid, mobile](screens/guest/frame-polaroid--mobile.jpg)

## 35. Frame preview: Tema
<a id="frame-tema"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** frame Tema
- **What it shows:** The photo in the "Tema" frame.

![Frame preview: Tema, mobile](screens/guest/frame-tema--mobile.jpg)

## 36. Frame preview: Strip krim
<a id="frame-strip-krim"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** frame Strip krim
- **What it shows:** The photo in the "Strip krim" frame.

![Frame preview: Strip krim, mobile](screens/guest/frame-strip-krim--mobile.jpg)

## 37. Frame preview: Tiada
<a id="frame-tiada"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** frame Tiada
- **What it shows:** The photo in the "Tiada" frame.

![Frame preview: Tiada, mobile](screens/guest/frame-tiada--mobile.jpg)

## 38. Frame step with a look and sticker chosen
<a id="frame-step-options"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** look + sticker
- **What it shows:** Selected chips are filled; the preview updates at once.

![Frame step with a look and sticker chosen, mobile](screens/guest/frame-step-options--mobile.jpg)

## 39. Send screen (photo), nothing filled in
<a id="compose-photo-empty"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** empty, send disabled
- **What it shows:** Step 2 of 2: a tilted thumbnail of the framed photo, a message box, a name field, the consent checkbox, privacy link, and a disabled send button with a hint line.

![Send screen (photo), nothing filled in, mobile](screens/guest/compose-photo-empty--mobile.jpg)

## 40. Send screen (photo), ready to send
<a id="compose-photo-ready"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** ready
- **What it shows:** Filled in and consented: the send button is enabled.

![Send screen (photo), ready to send, mobile](screens/guest/compose-photo-ready--mobile.jpg)

## 41. Thank-you screen (photo awaiting approval)
<a id="sent-photo"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** pending approval
- **What it shows:** Confirmation: thanks, a note that photos wait for the couple's approval in this event's mode, the couple's thank-you message, challenge progress badge, share to Story, save, add more, view the wall.

![Thank-you screen (photo awaiting approval), mobile](screens/guest/sent-photo--mobile.jpg)

## 42. Write a wish (card)
<a id="compose-wish-empty"></a>

- **Route:** `/<event>/create (Ucapan)`
- **Shown to:** guest
- **State:** empty
- **What it shows:** A card preview on paper, four paper tones, a message box with counter, name, consent, disabled send.

![Write a wish (card), mobile](screens/guest/compose-wish-empty--mobile.jpg)

## 43. Wish card filled in (maroon paper)
<a id="compose-wish-ready"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** ready, maroon tone
- **What it shows:** The preview card updates live; the paper tone follows the choice.

![Wish card filled in (maroon paper), mobile](screens/guest/compose-wish-ready--mobile.jpg)

## 44. Thank-you screen (wish, appears at once)
<a id="sent-wish"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** approved at once
- **What it shows:** In this event's mode wishes go live immediately, so the screen says it is on the wall.

![Thank-you screen (wish, appears at once), mobile](screens/guest/sent-wish--mobile.jpg)

## 45. Voice note: ready to record
<a id="voice-idle"></a>

- **Route:** `/<event>/create (Nota suara)`
- **Shown to:** guest
- **State:** idle
- **What it shows:** Big record button, the time limit, and a hint.

![Voice note: ready to record, mobile](screens/guest/voice-idle--mobile.jpg)

## 46. Voice note: recording
<a id="voice-recording"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** recording
- **What it shows:** Live level bars and a running clock; tap again to stop.

![Voice note: recording, mobile](screens/guest/voice-recording--mobile.jpg)

## 47. Voice note: listen back
<a id="voice-review"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** recorded
- **What it shows:** After stopping: play it back, record again, or continue.

![Voice note: listen back, mobile](screens/guest/voice-review--mobile.jpg)

## 48. Video message camera
<a id="video-camera"></a>

- **Route:** `/<event>/create (Video)`
- **Shown to:** guest
- **State:** video camera
- **What it shows:** Dark camera with a record button, a clock against the limit (15 s), timer, and live captions for the hard of hearing where the browser supports it.

![Video message camera, mobile](screens/guest/video-camera--mobile.jpg)

## 49. Boomerang camera
<a id="boomerang-camera"></a>

- **Route:** `/<event>/create (Boomerang)`
- **Shown to:** guest
- **State:** boomerang
- **What it shows:** Tap to record about 1.5 seconds that loops back and forth. Full package only.

![Boomerang camera, mobile](screens/guest/boomerang-camera--mobile.jpg)

## 50. Sending without internet
<a id="send-offline"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** offline error toast
- **What it shows:** A brief message says there is no connection and the send button works again (not locked), so the guest can retry; a retry never creates a duplicate.

![Sending without internet, mobile](screens/guest/send-offline--mobile.jpg)

## 51. Memory wall
<a id="wall"></a>

- **Route:** `/<event>/wall`
- **Shown to:** guest
- **State:** busy event
- **What it shows:** Header with back/language/slideshow, tabs with counts, a masonry of photo cards, wish cards (four paper tones), voice and video cards, reaction pills. New memories show a 'Baru!' badge.

![Memory wall, mobile](screens/guest/wall--mobile.jpg)

## 52. Wall tab: Foto 17
<a id="wall-tab-1"></a>

- **Route:** `/<event>/wall`
- **Shown to:** guest
- **State:** tab Foto
17
- **What it shows:** A filtered view of the wall.

![Wall tab: Foto 17, mobile](screens/guest/wall-tab-1--mobile.jpg)

## 53. Wall tab: Ucapan 7
<a id="wall-tab-2"></a>

- **Route:** `/<event>/wall`
- **Shown to:** guest
- **State:** tab Ucapan
7
- **What it shows:** A filtered view of the wall.

![Wall tab: Ucapan 7, mobile](screens/guest/wall-tab-2--mobile.jpg)

## 54. Wall tab: Cabaran 6
<a id="wall-tab-3"></a>

- **Route:** `/<event>/wall`
- **Shown to:** guest
- **State:** tab Cabaran
6
- **What it shows:** A filtered view of the wall.

![Wall tab: Cabaran 6, mobile](screens/guest/wall-tab-3--mobile.jpg)

## 55. Wall tab: Video 1
<a id="wall-tab-4"></a>

- **Route:** `/<event>/wall`
- **Shown to:** guest
- **State:** tab Video
1
- **What it shows:** A filtered view of the wall.

![Wall tab: Video 1, mobile](screens/guest/wall-tab-4--mobile.jpg)

## 56. Wall tab: Suara 1
<a id="wall-tab-5"></a>

- **Route:** `/<event>/wall`
- **Shown to:** guest
- **State:** tab Suara
1
- **What it shows:** A filtered view of the wall.

![Wall tab: Suara 1, mobile](screens/guest/wall-tab-5--mobile.jpg)

## 57. Wall tab: Imbas kembali 2
<a id="wall-tab-6"></a>

- **Route:** `/<event>/wall`
- **Shown to:** guest
- **State:** tab Imbas kembali
2
- **What it shows:** A filtered view of the wall.

![Wall tab: Imbas kembali 2, mobile](screens/guest/wall-tab-6--mobile.jpg)

## 58. Memory opened (reactions and comments)
<a id="wall-memory-sheet"></a>

- **Route:** `/<event>/wall`
- **Shown to:** guest
- **State:** sheet open
- **What it shows:** Bottom sheet: the memory large, the seven reactions, existing comments, a name + comment form, and Simpan.

![Memory opened (reactions and comments), mobile](screens/guest/wall-memory-sheet--mobile.jpg)

## 59. Memory wall with nothing yet
<a id="wall-empty"></a>

- **Route:** `/<event>/wall`
- **Shown to:** guest
- **State:** empty
- **What it shows:** Empty state text inviting the first memory.

![Memory wall with nothing yet, mobile](screens/guest/wall-empty--mobile.jpg)

## 60. Couple quiz: a question
<a id="quiz-question"></a>

- **Route:** `/<event>/quiz`
- **Shown to:** guest
- **State:** question 1
- **What it shows:** Progress, the question, 2 to 4 answer buttons.

![Couple quiz: a question, mobile](screens/guest/quiz-question--mobile.jpg)

## 61. Couple quiz: after answering
<a id="quiz-answered"></a>

- **Route:** `/<event>/quiz`
- **Shown to:** guest
- **State:** answered
- **What it shows:** The right answer is marked, a wrong choice is marked too, then a next button.

![Couple quiz: after answering, mobile](screens/guest/quiz-answered--mobile.jpg)

## 62. Couple quiz: result
<a id="quiz-result"></a>

- **Route:** `/<event>/quiz`
- **Shown to:** guest
- **State:** result
- **What it shows:** Score with a short message and a link back.

![Couple quiz: result, mobile](screens/guest/quiz-result--mobile.jpg)

## 63. Landing page in English
<a id="landing-en"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** English
- **What it shows:** The BM | EN switch on every guest page; the couple's own words (greeting, names) are not translated.

![Landing page in English, mobile](screens/guest/landing-en--mobile.jpg)

## 64. Choose how to share, English
<a id="choose-en"></a>

- **Route:** `/<event>/create`
- **Shown to:** guest
- **State:** English
- **What it shows:** English labels.

![Choose how to share, English, mobile](screens/guest/choose-en--mobile.jpg)

## 65. Landing page with large text (A+)
<a id="landing-large-text"></a>

- **Route:** `/<event>`
- **Shown to:** guest
- **State:** large text
- **What it shows:** The A+ switch raises the root size to 125% for older guests; layout must not break.

![Landing page with large text (A+), mobile](screens/guest/landing-large-text--mobile.jpg)

## 66. Wall with large text
<a id="wall-large-text"></a>

- **Route:** `/<event>/wall`
- **Shown to:** guest
- **State:** large text
- **What it shows:** Large text on the wall.

![Wall with large text, mobile](screens/guest/wall-large-text--mobile.jpg)
