# 5. Data and architecture (for feasibility checks)

## Stack
- Front end: **Vite + vanilla JavaScript** (no framework), about 100 modules, one CSS file. Routes handled by a tiny
  router in `src/main.js`; each screen is a function returning DOM built with a small `h()` helper.
- Hosting: Firebase Hosting (`warkah-kenang.web.app`). Database: Firestore (project `warkah-kad`). Auth: Google sign-in
  for couple and Warkah staff only; guests are anonymous.
- Media: Cloudflare R2 behind a Worker (`workers/media`): `PUT /upload/<slug>/<id>.<ext>`, `GET /m/<slug>/<id>.<ext>`;
  checks event and expiry, size, type, rate limits; a daily job deletes expired media.
- A **demo store** (IndexedDB in the browser) runs the whole app without any account; it is what the screenshots used.
- Guest-facing strings pass through `t("Malay text")` with an English table.

## Firestore model
```
events/<slug>                       { owners: [emails] }                    never public
events/<slug>/settings/event        public config: couple names, date, package, theme, frames, hashtag,
                                    eventCode, prompts, accessDays, expiresAt, videoMaxSeconds, voiceMaxSeconds
events/<slug>/settings/main         { autoApprove, thanks, quiz:[{q,options,answer}] }   public read, owner write
events/<slug>/memories/<id>         { type, name, message, frame, prompt, mediaPath, captions, status,
                                      source?, createdAt, expireAt }
events/<slug>/memories/<id>/hearts/<device>    { emoji, at, expireAt }      one reaction per phone
events/<slug>/memories/<id>/comments/<id>      { name, text, at, expireAt }
codes/<code>                        { slug }                                 event code and hashtag lookup
admins/main                         { emails }                               hand-set
```
`status` is `pending`, `approved` or `rejected`; `frame` holds the photo frame name or, for wishes, the card tone.
Every document has `expireAt` (Firestore TTL deletes it).

## What the client computes (so a redesign can change how it is shown without new data)
- Leaderboard and champions, per-hour counts, top contributors, most reacted: from the approved memories list.
- Reaction totals: tallied per memory from the reactions subcollection.
- All images (frames, filters, stickers, wish card, Story card), the ZIP, the merged voice MP3 and the highlight video.
- Language, text size, best quiz score, challenges done, reactions given, remembered name: localStorage on the phone.

## Config that is theme-driven
The event config carries theme name and four colours, `layout` ("framed" or "full"), the list of frames, the hashtag,
the event code and the prompts. A redesign that wants new per-event options (a hero image, a font choice) needs a
field there and a Studio input.

## Files worth opening
`src/style.css` (all styling), `src/screens/*.js` (one per screen), `src/lib/frames.js` (canvas art), `src/lib/dom.js` (icons),
`events/demo.json` (a full event config), `docs/DECISIONS.md` (history of choices).
