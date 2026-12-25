# Warkah Kenang

A digital photobooth and memory wall for every kind of celebration: weddings of any culture, birthdays, open houses, company events,
thanksgivings and more. Guests scan a QR code at the majlis and, with no app and no account, leave a photo, photo strip, boomerang, video
message, voice note or wish. The host (a couple, a family or a company) approves what goes on the wall, shows it on a screen at the venue,
and keeps everything afterwards as an album, a report and a download.

**Live:** https://kenang.warkah.com.my · **Contact:** hello@warkah.com.my · **Try it:** `/demo` (a sample event, no account needed)

The interface is in Bahasa Malaysia with a complete English version (the BM / EN switch is on every screen).

## What it does

**Guests** open `/<slug>` from the QR code.
- A welcome screen in the couple's theme colours, with the couple's cover photo (or a drawn one if they have none).
- **Cipta kenangan**, with four camera modes: **Gambar** (selfie or upload), **Jalur gambar** (a photo strip of 1 to 6 pictures),
  **Boomerang** and **Video** (30 s, with captions), plus a **voice note** (60 s) and a written **wish**. A draft is kept per mode.
- **Camera screen:** a rounded viewfinder on black with a thirds guide, a round white shutter (with a progress ring while recording),
  a camera-snap sound, and an options list in front of the picture (frame, strip layout, timer, look, more) that can be collapsed.
- **Strip editor:** the strip hangs on a line; pick the number of pictures, the layout and the paper, retake any picture. Strip papers
  are named in English: the first eight (Airmail, Newspaper, Boarding Pass, Cinema Ticket, Film Negative, Premiere, Our Song, Polaroid,
  offered to new events) and 22 more a host can add in Settings (Receipt, Postage Stamps, Photograph, Torn Paper, Library Card, Vintage
  Lace, Favourite Moment, Gingham, Save Point, Candy Stripes, Confetti, Passport Stamp, Sweethearts, Washi Tape, Admit One, Magazine,
  The Moment, Cut-out Letters, Our Story, Capture Today, Happy Moment, Photo Series), plus the older plain colours.
- **Review and send:** the card sits on a desk, a wax seal presses when it is ready, the send button says why it is disabled when it is,
  and a postmark ceremony plays when it is sent. Motion and sound respect reduced-motion and the sound switch.
- **After sending:** the memory's status, the event hashtag, **Kongsi ke Story** (the phone's share sheet: Instagram Story, WhatsApp
  Status or any other app), **Simpan** (save to the phone) and a way to send another.
- A **wall** of approved memories with hearts and comments, a **quiz** about the couple (Teka Pengantin), and recovery of anything that
  could not be sent because the connection dropped.

**Hosts** (couples, families, companies) sign in at `/app` with an emailed six-digit code.
- **Majlis saya** lists their events; **Cipta majlis** is a short wizard (the kind of event, the names, the event, date and place, and an
  optional guest page address).
- Each event has one dashboard with one menu: **Ringkasan**, **Persediaan** (setup checklist), **Semakan** (approve, hide or delete),
  **Kuiz**, **Muat turun** (ZIP, voice notes, highlight reel) and **Tetapan** (approval, frames, thank-you message, venue screen,
  couple photos).
- Tools: **Ubah butiran** (details, palette, events, and a live preview of the welcome, page and wall), **Pautan & QR**, **Reka kod QR**
  (printable standee), **Album kenangan** (keepsake, print to PDF), **Laporan kenangan** (shareable summary) and **Skrin majlis**
  (a full-screen wall for a TV or projector).

**Installable app (PWA):** hosts and staff can install one app that opens at `/app` (`public/app.webmanifest`, `public/sw.js`,
`src/lib/pwa.js`). It is offered on the owner pages only; guests never see it. The service worker shows a "no connection" page
and notifications: it does not store app code, API answers or photos. It is registered in the production build, not in `npm run dev`.

**Push notifications** (`api/src/lib/push.ts`): hosts hear that memories wait for approval (at most every 10 minutes per event), staff hear
about sign-ups, upgrade requests and payments. Needs migration 0019 and the Worker secrets `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`
(`cd api && npm run make-vapid`, once per environment); without them everything about notifications stays hidden.

**Warkah staff** use `/app/admin` (an account with the admin role) to activate paid packages.

The public site is `/` (home), `/harga` (pricing), `/privasi` and `/terma`. Their contact address is hello@warkah.com.my.

## Packages

| | Percuma (free) | Warkah Premium (RM79) |
|---|---|---|
| Events per wedding | 1 | 1 |
| Open after the event's date | 3 days | 14 days |
| Memories per event | 3 in total, across all types | no package cap |
| Voice note / video message | 60 s / 30 s | 60 s / 30 s |
| Frames, strips of 1 to 6, boomerang, ZIP, highlight reel | all | all |

Both packages have every feature; only the price, the memory allowance and the access period differ. The price is one-time, with no
subscription. Payment is online through CHIP; the package switches on when CHIP confirms it (the callback, the owner's return page, or the
ten-minute check below). Warkah staff can also activate a package by hand after a bank transfer arranged by email (hello@warkah.com.my;
Warkah's contact is email only). Either way the customer is emailed a receipt.

The internal ids are `preview` (Percuma) and `foto` (Warkah Premium); stored events and orders refer to them, so only the names changed.
The source of truth is `shared/packages.ts` (the app's copy is `src/lib/packages.js`).

## How it is built

- **App:** a Vite single-page app in plain JavaScript modules (no framework). Screens are in `src/screens`, shared code in `src/lib`,
  styles in `src/style.css` and `src/styles`. All text is in BM, with English in `src/lib/i18n-en*.js`.
- **API:** one Cloudflare Worker (Hono and Valibot) in `api/`, with a D1 database, an R2 bucket for photos, video and audio, and a daily
  cleanup job (04:00 Malaysia time). It also serves the built app, so the app and API share one origin; the session cookie is
  same-origin and cross-origin writes are refused.
- **Email:** sign-in codes and reminders are sent through Resend from `hello@warkah.com.my`.
- **Shared code:** `shared/` (packages, frames, slugs) is used by both the app and the API.
- **No Firebase in the live app:** the edge build (`npm run build:edge`, `VITE_API=1`) never carries the old Firebase store, its SDK
  or config, whatever `.env` holds (`src/lib/store.js`, `vite.config.js`); an address the API does not know is "not found". The legacy
  Firebase code (`src/lib/firebase-store.js`, `/studio`, `workers/media`) is left only for the old Firebase Hosting build, and
  `firestore.rules` denies every read and write.
- **Demo:** `/demo` always uses the browser's own IndexedDB, even when an API is configured. Nothing is uploaded, and it never writes to
  a live backend.

Reserved first-path words (`app`, `api`, `media`, `harga`, `studio`, `join` and others) cannot be used as event addresses; the list is
in `shared/slugs.ts`.

## Run it locally

```bash
npm install
npm run dev                 # http://localhost:5180/demo (demo store: saved in this browser only)
```

Camera and microphone need HTTPS or `localhost`. To try it on a phone, use a tunnel to the dev server.

To run the app against the real API locally:

```bash
# 1. the API (local D1, fake emails: the sign-in code is printed in this terminal)
cd api
npm install
cp .dev.vars.example .dev.vars        # sets OTP_PEPPER and EMAIL_MODE=fake (see api/README.md)
npm run migrate:local
npx wrangler dev --port 8788 --ip 127.0.0.1     # the default port is 8787

# 2. the app, in another terminal, with the API on
echo "VITE_API=1"                        >> .env.local
echo "VITE_API_PROXY=http://127.0.0.1:8788" >> .env.local
npm run dev
```

`VITE_API=1` makes Vite proxy `/api`, `/media` and `/site` to `VITE_API_PROXY` so the app and API share one origin, as in production.
To work without any backend, leave `VITE_API` out and blank the Firebase variables; you then get the demo store only.

To make an account an admin: `cd api && npm run make-admin -- <email>` (add `--remote` for the live database).

## Tests

```bash
node --test test/*.test.mjs        # app tests
cd api && npx vitest run           # API tests, in an isolated test Worker
```

All of them pass. The `scripts/check-*.mjs` files are browser checks that use an existing Playwright installation.

## Release

Releases are made from `main`. From the repository root:

```bash
cd api && npx wrangler d1 migrations apply warkah-kenang --remote    # only when there are new migrations (now up to 0019)
cd .. && npm run deploy:edge                                          # builds the app and deploys the Worker
```

- **Address:** `api/wrangler.toml` (`routes` and `PUBLIC_ORIGIN`) and `api/src/lib/emails.ts` (`BRAND_ORIGIN`). They must change
  together. Everything that builds a link (emails, QR codes, reminders, payment return URLs) uses `PUBLIC_ORIGIN`.
- **Secrets** (set with `npx wrangler secret put <NAME>` from `api/`): `OTP_PEPPER`, `RESEND_API_KEY`, `EMAIL_FROM`
  (`Warkah <hello@warkah.com.my>`) and `EMAIL_REPLY_TO`. Payment provider keys are added only when online payment is switched on.
- Never set `EMAIL_MODE` or `PAYMENT_MODE` on the deployed Worker.
- DNS is on Cloudflare (the registrar's nameservers point to it). The Resend records for `warkah.com.my` live in the same zone.

## Behaviour worth knowing

**Kinds of event.** Every event has a kind: `wedding`, `birthday`, `open_house`, `corporate`, `thanksgiving` or `other`
(`shared/event-kinds.ts`, stored in `weddings.kind`; the table keeps its old name and every id). A wedding has two names, any other kind
one (a person, a family or a company). The guest page looks the same for every kind and the host only picks the colours; what changes is
the wording: on an event's own pages the app's "pengantin" / "the couple" become "tuan rumah" / "the host" ("penganjur" / "the organiser"
for corporate) through one layer in `t()` (`setEventKind` in `src/lib/i18n.js`, set by the router), so wedding pages read as before. The
couple quiz is offered for weddings only. Names are always joined with `displayNames()`, never "A & ".

**Approval.** Guests can only add memories as pending. The wall shows approved ones, and the couple decides. The couple can also
approve automatically for written messages or for everything. Memories added by the couple are approved at once.

**When guests can upload.** Counted from the majlis day in Malaysia time: the **day before**, guests can send at most 10 memories in all
(`earlyCap`); on the **majlis day** and the **two days after** there is no limit beyond the package; after that uploads are closed (guests
can still view the wall and react until the access window ends, 3 days for Percuma and 14 for Premium). An event with no date has no
schedule. The couple's own uploads are not bound by it, and the couple can still switch guest uploads off at any time. The numbers live in
`UPLOAD_WINDOW` in `shared/access.ts`. Emails to the owner: the morning after the event (how many days they have), a week before deletion
(Premium), in the last days, and the morning of the last upload day ("uploads close tonight").

**Notices to Warkah staff.** Every account with the admin role is emailed (from the same address, one email each) when a couple registers on
the free package, when a couple asks to upgrade, and when an online payment is confirmed. Each is sent once per sign-up / per wedding, package and day / per order, and never blocks or fails what it
reports. To receive them, make the account an admin (`npm run make-admin`).

**Payments that lose their callback.** Every ten minutes (the `*/10` cron) the Worker asks CHIP, server to server, about each unpaid
CHIP checkout from the last 48 hours (older than two minutes), and acts on a paid one exactly as on the callback: the same amount,
currency and test-mode checks, at most once, then the staff notice and the customer's receipt (`api/src/lib/payment-confirm.ts`). The
owner's return page asks for the same check for its own order. Nothing the browser sends is trusted.

**What guests' files may cost.** The event's limits are checked before a file is written to R2, and each event's guest files may take at
most 250 MB a day on Percuma and 10 GB a day on Premium (Malaysian day; `LIMITS.dailyGuestBytes` in `shared/limits.ts`). Over it, a
guest is told to send a wish or try the file the next day (`daily_limit`, 429). The couple's own uploads are not counted.

**Free event allowance.** A free event keeps 3 memories in total, shared by all guests and all types (photo, strip, text, voice, video,
boomerang). Pending, approved, hidden and private memories all count; comments, reactions, cover photos and custom frames do not.
Deleting a memory frees a place, and a retry with the same client ID never uses a second place. After a free event's access period ends,
the daily job removes its memories, media, comments, covers and frames; account, wedding, event and billing records stay. Server
cleanup cannot remove copies already saved on devices.

**Guest upload recovery.** A submission is saved in the browser (`kenang-outbox`, IndexedDB) before it is sent, and a reload retries
that snapshot. The server deduplicates by event and client ID, so a retry returns the original receipt. The page retries every 20
seconds and on reconnection for up to 24 hours, respects rate limits and stops on permanent refusals. Discarding a local copy cannot
undo a memory the server already accepted.

**Setup checklist.** On the dashboard's overview (`/<slug>/admin?tab=persediaan` opens it there) it checks the details, approval mode, a captioned test photo, QR preparation and an
optional venue screen. Progress is stored per event in the couple's browser (`kenang-setup-v1-<slug>`), not in the event itself.

**Settings.** Submissions and approval, camera frames, the thank-you message, the venue screen and couple photos each have their own
section. Approval saves at once; the others use Save, discard and retry. The cream paper colour is shared by all palettes.

## Documents

Working documents (decisions, hosting, email, payments, phone checklist, legal review) are kept locally in `docs/`, which is not in git. The API has its own `api/README.md`.
