# 4. Features and rules the design must respect

## Approval (who sees what, when)
- Setting `autoApprove` on the couple's dashboard: **all** (everything goes straight to the wall), **text** (only
  written wishes), **off** (the couple approves one by one).
- Guests only ever see approved items. The couple sees everything and can hide any item later ("Sembunyi").
- The consent line before sending changes with the mode; the "sent" message changes too.
- If the setting is switched off after a guest opened the page, their submission is queued as pending instead of failing.
- Not built: guests reporting an item.

## Memory types
| Type | Made with | Notes |
|---|---|---|
| photo | camera or gallery + frame | Polaroid or theme frame; 1 image |
| strip | camera (2 or 3 shots) or 2 to 3 gallery photos | Penuh allows 3 |
| message | text only | Shown as a coloured card; image version for sharing |
| voice | microphone | Max 60 s |
| video | camera + mic (both paid packages) | Max 15 s, about 3 to 4 MB, captions optional |
| boomerang | camera (Penuh) | 18 frames in about 1.5 s, forward and back, 2.8 s file |
Throwback ("Imbas kembali"): photos the couple adds from the dashboard, always approved, tagged.

## Limits
Names 60 characters, wishes 400, comments 200 (name 40), captions 600, challenge text and quiz question about 140.
Uploads: images and voice up to 3 MB, video up to 10 MB. Rate limits per IP and per event ("Terlalu ramai menghantar
serentak" message). Quiz: 2 to 4 options, max 10 questions. Wall tab "Cabaran" shows only if the event has challenges.

## Reactions and comments
Five emoji (❤️ 😂 🥹 👏 🔥), one reaction per phone per memory (tap another to switch, tap the same to remove). Comments
need a name and text, appear immediately, only on approved memories; the couple can delete any. Name is remembered on the phone.

## Challenges
The couple lists challenges; a guest picks one before creating a memory. A challenge is complete when a memory with
that text is sent. The leaderboard ranks guests by number of distinct challenges done, then total. Finishing all =
gold badge. Progress ticks live only on the guest's phone (no accounts).

## Slideshow logic
Poll every 5 s. New items go first. Ticker shows the 6 most recent non-throwback items. At the start of each clock hour
(Malaysia time) the most-reacted memory of the previous hour gets a labelled slide, only if it has a reaction.

## Sharing
Phone share sheet with a file (WhatsApp, Instagram), else download. Story format (9:16) for photos, wishes and now video: a clip is re-recorded onto a 720 x 1280 canvas with names, captions and hashtag, which takes about as long as the clip (progress shown on the button).

## Access window
Both paid packages: 14 days after the event date. Each event has its own window, so a second event months later is open for its own 14 days. After that every page shows the "telah tamat" message and data is deleted.

## Languages
BM default, EN complete for guest pages. The couple's dashboard, Studio, standee, album, report are BM only.
Text length: English is usually 10 to 30 percent longer in buttons; chips and tabs must scroll or wrap.

## Platform constraints
- Camera, microphone and speech need HTTPS and a user tap; permission can be denied (every capture screen has a fallback message).
- Video format depends on the phone (mp4 on iPhone, often webm on Android Chrome; older iPhones cannot play webm).
- Large work (ZIP, MP3 merge, reel) runs in the couple's browser; the reel records in real time and needs the tab open.
- Print pages (standee, album, report) use the browser print dialog, so layouts need print CSS (exact paper sizes on the standee).
- Hall conditions: poor signal, bright or dark rooms, one hand holding the phone, ages 5 to 80.
