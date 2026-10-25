# 2. Screens

All routes are `/<slug>/...` where `<slug>` is the event (the demo is `/demo`). Guest screens are mobile-first in a
max 480 px column. The slideshow uses the full width. Screenshots are in `screens/`.

## Route map
```
/join                      enter an event code (for guests who cannot scan the QR)
/<slug>                    landing
/<slug>/create             create flow (single route, internal steps)
/<slug>/wall               memory wall
/<slug>/slideshow          full-screen TV mode
/<slug>/quiz               "Teka Pengantin"
/<slug>/admin              couple dashboard (sign-in on the real build)
/<slug>/standee            printable QR sheet
/<slug>/keepsake           printable album
/<slug>/report             shareable summary
/studio                    Warkah staff: events
(expired event, unknown event: full-page message)
```
Most guest screens (landing, create, wall, quiz, join) have the **BM | EN | A+** switch (language and large text) near the top; the slideshow does not.

---

## Landing `/<slug>`
![landing](screens/01-landing.png) ![landing scrolled](screens/02-landing-scrolled.png)
- Hero with a blurred decorative background in soft theme-related colours; a frosted card holds: eyebrow "MAJLIS
  PERKAHWINAN · date", the couple's names in Playfair Display, the tagline, the hashtag, and up to three buttons.
- Buttons: **Cipta Kenangan** (primary), **Lihat Kenangan (count)**, **🎯 Teka Pengantin** (only if the couple wrote a quiz).
- Below: "Kenangan setakat ini" horizontal strip of the latest 8 approved memories as small cards, link "Lihat semua".
- Footer credit "Kad oleh warkah · warkah.web.app".
- Variant: `theme.layout = "full"` removes the card background and shows white text on the hero.
- English + large text: ![en](screens/30-landing-english-large-text.png)

## Create: choose `/<slug>/create`
![choose](screens/03-create-choose.png)
- Header (back, title), language switch.
- "Cabaran (pilihan)": challenge chips set by the couple, a ✓ on those this phone already completed, with
  "done/total cabaran". One can be selected; it tags the next memory.
- 2-column tiles: **Swafoto** (camera), **Muat naik** (gallery), **Ucapan** (write), **Nota suara**, and for Penuh
  **Video** and **Boomerang**.

## Create: camera `Swafoto`
![camera](screens/04-camera-group-themed-frame.png) ![camera controls](screens/05-camera-controls.png)
- 3:4 live view with a **frame overlay** drawn over it (polaroid matte with names, accent border for the theme frame,
  matte for strips with "Gambar 1 / 2").
- Controls row: flip camera, big shutter, **Mod kumpulan** (group mode toggle). Timer chips Off / 3s / 5s / 10s.
- "Bingkai" chips: Polaroid, Tema majlis, Strip krim, Strip hijau; for strips a "2 / 3 gambar" chip row; then look
  chips (Asal, Hangat, Hitam putih, Filem).
- Group mode: hint bar "Beri ruang — rapatkan semua dalam bingkai", 10 s default timer, beep each second and a
  spoken count, "Senyum! 📸" on the last 3 seconds.
- States: camera blocked (message "Kamera tidak dapat dibuka... guna Muat naik"), counting down (huge number over the
  view), strip in progress ("Gambar 1 / 2 diambil").

## Create: frame step `Pilih bingkai`
![frame](screens/06-frame-step.png)
- Large preview of the finished image (frame drawn on a canvas), chips for frame, look, stickers (initials, date,
  hashtag, ♥), a "put my name on the picture" checkbox with a name field, **Seterusnya**.

## Create: video and boomerang, voice
![video](screens/10-video-camera.png) ![voice](screens/09-voice-note.png)
- Video: same camera area, "0:00 / 0:15" clock, red shutter that becomes a rounded square while recording, timer
  chips Off / 3s / 5s. Then a preview step (video player or looping boomerang, size in MB, "Rakam semula", Seterusnya).
- Boomerang: tap once, records about 1.5 s, builds a forward-and-back loop.
- Voice: big timer "0:00 / 1:00", **Mula rakam** button that turns into **Berhenti**, then an audio player and Seterusnya.

## Create: send `Hantar kenangan`
![compose photo](screens/07-compose-photo.png) ![compose wish](screens/08-compose-wish-card.png)
- Photo/clip/voice: thumbnail, optional "Cabaran" note, name, optional message, a consent checkbox, **Hantar**.
  Video adds an editable captions box (pre-filled by speech recognition when the browser supports it).
- Wish (no photo): a live **card preview** in the chosen colour, "Gaya kad" chips (Krim, Hijau, Merah jambu, Malam), name, wish.
- The consent sentence changes: with approval on, "...dipaparkan di dinding kenangan"; without, "...selepas diluluskan oleh pasangan".
- **Hantar** stays disabled until consent + name (+ text for wishes).

## Create: sent
![sent](screens/11-sent.png)
- Tick circle, "Terima kasih!", one line (on the wall now / will appear after approval), the couple's thank-you note
  in italic serif, challenge progress or the gold "🏅 Juara Cabaran" message, **Kongsi ke Story**, **Simpan / kongsi
  gambar** (or clip), **Tambah lagi**, **Lihat dinding**.

## Wall `/<slug>/wall`
![wall](screens/12-wall.png) ![wall scrolled](screens/13-wall-scrolled.png)
- Header: back, title, slideshow button, **Tambah**. Language switch. Couple and date line.
- Filter tabs (horizontal scroll): Semua, Foto, Ucapan, Video, Suara, Imbas kembali, and **Cabaran** when the event has challenges.
- Masonry, 2 columns. Card types: framed photo or strip (image, optional caption, tags), video (controls, captions
  overlay, caption), boomerang (looping, muted), voice (mic label, audio player), **wish card** (coloured card with ❝
  ornament, serif italic quote, name).
- Under each card: reaction button (☺ or your emoji) and count pills, a comment button, a Story button 📲 (photos and
  wishes), a download/share button (photos and clips). Tags: "Imbas kembali" (couple's throwback), the challenge text,
  "🏅 Juara cabaran".
- ![reactions](screens/15-wall-reaction-picker-comments.png) Tapping ☺ opens a picker of 5 emoji; tapping 💬 opens the
  comment thread with name + comment fields.
- ![challenge](screens/14-wall-challenge-board.png) Cabaran tab: a "Papan Cabaran" leaderboard (rank, name, done/total,
  gold row for champions), then the memories that carry a challenge.
- Empty state "Belum ada kenangan di sini."

## Slideshow `/<slug>/slideshow`
![slideshow](screens/16-slideshow.png)
- Dark full-screen stage (`#14110f`), one memory at a time, fade and scale in, 7 s each (9 s for video, 11 s for a highlight).
- New memories jump the queue with a red top-right badge "Baru! Hakim menambah video".
- A ticker line above the footer cycles "✨ Siti menulis ucapan · 2 min lalu".
- Every new hour: a slide labelled "⭐ Pilihan jam 3pm · 😂2 ❤️1" for the most-reacted memory of the previous hour, with a gold ring.
- Footer: names, date, hashtag at left; QR code + "Imbas untuk tambah kenangan" at right. Top: back and fullscreen buttons.
- Empty state: "Imbas kod QR untuk meninggalkan kenangan".

## Quiz `/<slug>/quiz`
![question](screens/17-quiz-question.png) ![result](screens/18-quiz-result.png)
- One question card, 2 to 4 option buttons, instant right (green) or wrong (red) with a line of feedback, then
  "Soalan seterusnya". End: tick, "Skor anda: 3/3", a verdict line, "Rekod baharu!" badge, Main semula / Cipta Kenangan / Kembali.

## Join `/join`
![join](screens/27-join.png)
- Centred: language switch, "Masuk ke kenangan", one input, **Teruskan**. Error line below for unknown codes.

## Not found / expired
![not found](screens/29-not-found.png)
- Unknown slug: "Kenangan tidak dijumpai / Sila imbas semula kod QR di majlis."
- Expired event (not captured): "Kenangan telah tamat" and a line saying the wall is closed and the data deleted.

## Couple dashboard `/<slug>/admin`
![admin top](screens/19-admin-top.png) ![admin quiz](screens/20-admin-quiz-memory-lane.png)
![admin zip](screens/21-admin-zip-reel-playlist.png) ![admin moderation](screens/22-admin-moderation.png)
- Real build first shows a Google sign-in card (title "Dashboard Pasangan", one button, error line) and a clear
  message if the signed-in email is not an owner. (Not captured.)
- Signed-in header with email and "Log keluar"; expiry note (turns red in the last 3 days); 8 stat tiles (tetamu,
  menunggu, diluluskan, gambar, ucapan, suara, video, ♥); quick buttons (Persembahan, Standee QR, Album, Laporan).
- Panels: **Tetapan** (approval select: all / text only / manual; thank-you message), **Teka pengantin** (a textarea
  where each line is `Soalan | A | B* | C`), **Imbas kembali** (caption + pick photo), **Muat turun semua** (ZIP),
  **Video sorotan** (reel: length select, include-photos checkbox, progress, preview), **Nota suara** (play all,
  merge to MP3 with chapter list, per-note download).
- Then, "Bulk approve" when there are pending items, the pending list with Luluskan / Tolak per card, and the
  approved list with Muat turun / Sembunyi and a comment-delete button inside each thread.

## Standee `/<slug>/standee`
![standee](screens/23-standee.png)
- Size chips (A4, A5, A6), a paper-like sheet: border, eyebrow, script names, date, tagline, QR in the ink colour,
  steps line, hashtag, "or enter the code at host/join", credit. **Cetak / simpan PDF**. Print CSS sets exact paper sizes.

## Keepsake album `/<slug>/keepsake`
![album](screens/24-keepsake-album.png)
- Cover (script names, date, counts), 2-column photo grid, then guest wishes as coloured quote cards. Print to PDF.

## Report `/<slug>/report`
![report](screens/25-report.png) ![report favourites](screens/26-report-favourites.png)
- Header, names and date, share-link and print buttons, 4-up stat tiles, a bar chart (per hour, or per day for long
  events; peak bar in the accent colour), top contributors list, "Paling disukai" grid of the most-reacted memories.

## Studio `/studio` (Warkah staff, not captured)
![studio](screens/28-studio-demo-message.png) (only the demo-mode message is capturable)
- Sign-in card, then a list of event cards (names, slug, date, package, expiry state, owners) with buttons: Buka,
  Dashboard, Standee, Sunting, Salin pautan, Padam (two-tap confirm).
- Event form: slug, two couple names (short and full), date, package (Foto/Penuh) with access days, theme select +
  four colour pickers (ink, accent, soft, paper), hashtag, event code, approval mode, challenges (one per line),
  owner emails (one per line), Simpan.

---

# More states and variants

Everything below was captured the same way (demo build, invented content). The Studio and sign-in screens use a
stand-in for the Google login so the real layouts show. The camera feed is a synthetic picture (video and boomerang
previews are therefore black). Wall, slideshow, album, report and dashboard states all use the same seeded event.

## Themes and the layout switch
Same landing page, different event config. Only buttons, the language switch, links, the section paper colour and the
hashtag follow the theme; the hero's blurred background is the same in every theme.

| Royal gold, `layout: full` (no frosted card) | Lover | Glasshouse |
|---|---|---|
| ![royal](screens/31-landing-theme-royal-gold-full-layout.png) | ![lover](screens/32-landing-theme-lover.png) | ![glass](screens/33-landing-theme-glasshouse.png) |

## Event expired
![expired](screens/34-expired-event.png)

## Create flow: every capture mode
| Camera, polaroid overlay | Camera, 3-photo strip overlay | Group mode countdown |
|---|---|---|
| ![polaroid overlay](screens/45-camera-polaroid-overlay.png) | ![strip overlay](screens/46-camera-strip-overlay.png) | ![countdown](screens/47-camera-group-countdown.png) |

| Frame step, polaroid | Frame step, 3-photo strip |
|---|---|
| ![frame polaroid](screens/48-frame-step-polaroid.png) | ![frame strip](screens/49-frame-step-strip-3.png) |

| Video recording (timer running) | Video preview | Video send form with captions |
|---|---|---|
| ![video rec](screens/50-video-recording.png) | ![video preview](screens/51-video-preview.png) | ![video compose](screens/52-compose-video-captions.png) |

| Boomerang capturing | Boomerang preview | Voice note recorded |
|---|---|---|
| ![boomerang rec](screens/53-boomerang-recording.png) | ![boomerang preview](screens/54-boomerang-preview.png) | ![voice recorded](screens/55-voice-recorded.png) |

(The black areas are the synthetic camera; on a phone they show the guest.)

## Challenges end to end
| Choose screen with progress (2 of 3 done) | Wish card with the challenge note | Sent: champion badge |
|---|---|---|
| ![progress](screens/56-create-challenge-progress.png) | ![wish challenge](screens/57-compose-wish-with-challenge.png) | ![champion](screens/58-sent-challenge-champion.png) |

## Wall: more filters, English, large text
| Voice tab | Wishes tab (cards) |
|---|---|
| ![voice tab](screens/59-wall-voice-tab.png) | ![wishes tab](screens/60-wall-wishes-tab.png) |

| English | Large text (A+), BM | Large text, scrolled |
|---|---|---|
| ![english](screens/63-wall-english.png) | ![large](screens/61-wall-large-text.png) | ![large scrolled](screens/62-wall-large-text-scrolled.png) |

English create flow and quiz (note the couple's own text stays in Malay):
![create english](screens/64-create-choose-english.png) ![quiz english](screens/65-quiz-wrong-english.png) ![quiz BM](screens/66-quiz-wrong-bm.png)

## Slideshow: more slides
![voice slide](screens/67-slideshow-new-voice-badge.png)
![pick of the hour](screens/68-slideshow-pick-of-the-hour.png)
The first shows a voice-note slide with the red "Baru!" badge and the ticker line. The second is the hourly highlight
(a wish card with a "⭐ Pilihan jam" label and the reaction summary). Photo and video slides look like the first
slideshow screenshot (16) with the picture or the clip in the centre.

## Couple dashboard: more states
| Signed-in header | Pending approvals (approval set to manual) |
|---|---|
| ![admin header](screens/40-admin-signed-in-header.png) | ![pending](screens/41-admin-pending-approval.png) |

| Highlight reel panel (Penuh) | Rendering progress | Finished reel with preview |
|---|---|---|
| ![reel idle](screens/42-admin-reel-panel-penuh.png) | ![reel progress](screens/43-admin-reel-progress.png) | ![reel result](screens/44-admin-reel-result.png) |

Sign-in:
![couple sign-in](screens/35-couple-sign-in.png)

## Studio (Warkah staff)
| Sign-in | Event list | New event form | Form, bottom |
|---|---|---|---|
| ![studio sign in](screens/36-studio-sign-in.png) | ![studio list](screens/37-studio-event-list.png) | ![studio form](screens/38-studio-event-form.png) | ![studio form bottom](screens/39-studio-event-form-bottom.png) |

## Album: wish cards
![album wishes](screens/69-album-wish-cards.png)
The album prints every memory that has text and is not a photo (including a video's caption line) as a card.

## Generated artwork (the images the app draws itself)
![frames](screens/70-artwork-frames.png)
Polaroid and the four theme frames (royal-gold, lover, glasshouse, enchanted-garden).

![strips and wish cards](screens/71-artwork-strips-and-wish-cards.png)
Cream and sage strips, and the four wish-card colours (cream, sage, rose, night).

![story cards](screens/72-artwork-story-cards.png)
Story format (1080 x 1920) for a photo and for a wish.

![reel frames](screens/73-artwork-highlight-reel-frames.png)
Frames of the highlight reel: title card, a clip with the guest's name and message, a guest photo, the closing card.
