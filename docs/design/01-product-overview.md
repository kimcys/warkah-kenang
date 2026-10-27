# 1. Product overview

**Warkah Kenang** is a digital photobooth and memory wall for wedding guests, sold by Warkah as an add-on to its
digital invitation cards (the cards live in a separate app, `warkah-engine`; the two share only the event slug and
the Firebase project).

## People
| Who | Where | What they do |
|---|---|---|
| **Guest** | Phone, opened from a QR code on a standee or table card (or `/join` with an event code) | Takes a selfie or picks a photo, frames it, writes a wish, records a voice note or short video, reacts and comments, plays the quiz, does photo challenges |
| **Couple** | `/<slug>/admin` (Google sign-in, listed as owner) | Sets approval mode and a thank-you note, writes the quiz, adds throwback photos, hides unwanted items, downloads everything, prints the standee, shows the slideshow, opens the report |
| **Warkah staff** | `/studio` (Google sign-in, admin list) | Creates and edits events: names, date, package, theme, owners, hashtag, event code, prompts, approval mode |
| **Reception crew** | A TV or projector showing `/<slug>/slideshow` | Nothing: it plays by itself |

## Packages
| | Kenang Warkah (RM79) | Kenang Warkah Penuh (RM149) |
|---|---|---|
| Access after the event | 14 days | 14 days per event (each event from its own date) |
| Events | 1 | 2 |
| Photo, selfie camera with timer, filters, stickers, polaroid and theme frames | yes | yes |
| Strips | 1 to 2 photos | 1 to 3 photos |
| Written wishes (shown as cards), voice notes (max 60 s) | yes | yes |
| Reactions, comments, challenges, quiz, slideshow, report, standee, album print | yes | yes |
| Video message (15 s) | yes | yes |
| Boomerang | no | yes |
| ZIP of everything, merged voice-note MP3, highlight reel video | no | yes |

Data is deleted automatically when access ends. The Penuh-only features are hidden for Kenang Warkah events. There is also a
free tier, Kenang Percuma, in the new API only (see `docs/ARCHITECTURE-C.md`).

## The day, in order
1. **Before:** Warkah staff create the event in Studio. The couple signs in, sets approval to "everything goes straight
   to the wall", adds a thank-you note, a few challenges and quiz questions, and throwback photos. They print the
   standee (A4, A5 or A6 with QR and event code).
2. **At the reception:** guests scan, create memories. The slideshow runs on the TV with a ticker ("Hakim added a
   video"), a "Baru!" badge for new items and an hourly "pick of the hour".
3. **During:** guests react, comment, play the quiz, race for the challenge badge, share a Story-format card.
4. **After:** the couple opens the report, downloads the ZIP, the merged voice-note MP3 and the highlight reel, and
   prints the album to PDF. Guests can still open the wall until access ends, then everything is deleted.

## Tone
Warm, polite, Malay first ("Cipta Kenangan", "Tinggalkan sedikit kenangan bersama kami"). English is a full
alternative language. Light emoji use (🏅 🎯 ⭐ 📲 🎉), always in addition to words.

## Scale
One wedding is typically 100 to 500 guests and 50 to 300 memories. The wall loads everything for the event in one go;
it is not built for thousands of items.
