# Competitor study: Kisandah (kisandah.my)

Studied 2026-10-27 from the public site, a free Preview account (the couple dashboard) and one test upload as a guest
(deleted afterwards). Everything below is what the product shows a signed-in couple or a guest. Nothing is private
code. Items marked **unverified** are inferences. Screenshots are in `competitors/kisandah/`.

## 1. What it is

A Malaysian wedding memory platform. One QR per wedding; guests upload photos, video and voice from the browser, no
app or account. One-time pricing, no subscription. Same job as Warkah Kenang, same market, same price anchor (RM79).

## 2. Stack (observed)

| Layer | Finding |
|---|---|
| Web | Next.js App Router on Vercel (`/_next/static`, RSC prefetches, server actions as POST to the same URL) |
| Auth | Email one-time code is the default, password optional (8-128 chars), Google OAuth. Auth.js-style callback `/api/auth/callback/google` |
| Media | Guest uploads: `POST /api/upload` (signed URL), then direct `PUT` to **Cloudflare R2** (`memories/events/{eventId}/{uuid}`), then a server action registers the memory. Photos are optimised to Full HD unless the package is "Original quality" |
| Payments | **CHIP** (`gate.chip-in.asia`), FPX and cards, promo code field, upgrade charges only the difference |
| i18n | EN / BM toggle on every page, couple's messages shown as written in both |
| Fonts | Cormorant Garamond (display) + Jost (UI). Warm cream, espresso brown, editorial |
| Email | **Unverified.** Sign-in code is sent by email. Account page says contact details are used for "sign-in, billing and gallery updates", so receipts and expiry/gallery notices are likely. I did not see any template other than that the code email exists |

Warkah already uses the same media approach (R2 + Worker), so nothing to learn architecturally except the dashboard
payment recovery below.

## 3. Product map

**Couple side**
- Dashboard: couple names/date, permanent guest link, copy link, Share & QR, Live Wall, Preview as guest, event cards
  with counts, gallery-expiry date, Replay Our Story, "Download all albums" ZIP, printing enquiries, plan-limit meter.
- Persistent **"Payment unfinished RM179 · Continue payment"** item in the nav until a started checkout is paid.
- Event workspace tabs: Share & QR · Camera frames · Memories · Settings.
- Share & QR: event link, wedding-wide link (`/w/{slug}`), Live Wall link (`/e/{slug}/wall`), **QR designer** (6 print
  templates, A1 poster or A5 card, 3 steps: design, wording, review & print, draft autosaved), plain QR download,
  Live Wall music by YouTube playlist URL.
- Camera frames: ~10 templates (Floral, Minimal, Traditional Malay, Modern filters), favourites, search, live "test as
  guest" preview with safe-area overlay, reorder and set default. Count limited by package.
- Memories: Photos / Videos / Voice blessings tabs, upload quality, multi-select, per photo **Download, Feature on
  homepage, Delete**. No approval queue seen (uploads appear live).
- Settings: event name, **wedding hashtag**, description, date, time, location, cover photo + crop, accepting-uploads
  toggle, delete event (soft delete, slot not refunded).
- Custom design (shared across events): 6 colour themes, 4 page decorations (Minimal, Botanical, Paper, Songket),
  optional welcome screen with visual (initials, cover photo, illustration), welcome greeting (280 chars), share-page
  message, live preview of welcome / share / gallery.
- Wedding details: names, shared date, venue, address.
- Account: email, phone, optional password.
- Add-ons: Live Wall + Music RM29, Camera frames RM19, Music RM10, MP4 Replay RM49, **Story credit RM29** (regenerate
  the video).
- Multiple events per wedding (ceremony, reception) on higher packages, each with its own album and link.

**Guest side** (no login, mobile web)
- Welcome screen (themed, "With love, from us", names, event, date) then Share a memory / View memories.
- Contribute: Add photos (up to 5), Take a photo (camera), **Private blessing** (voice up to 30 s or video; stays with
  the couple, never on wall or gallery).
- After choosing photos: choose layout (**Original / Polaroid / Photo booth 3-4 photos**), name or message, optional
  **voice caption**, "keep a draft on this device" (24 h), consent line, Share.
- Confirmation: "1 memory delivered", Add more.
- Memories gallery: All / Photos / Videos, sort Latest / Most loved, like, full screen. Guests appear as "A guest" unless
  they type a name.
- Live Wall for projector/TV with QR "Scan to share". Free tier shows a "Wedding preview · For testing" banner.

## 4. Packages

| | Preview | Basic RM79 | Gold RM99 | Premium RM179 |
|---|---|---|---|---|
| Events | 1 | 1 | 1 | 2 |
| Photos | 10 | 1,000 | Unlimited | Unlimited |
| Video | 5 x 5 s | no | 15 s | 30 s |
| Voice | | 10 s | yes | 30 s |
| Gallery access | 7 days | 7 days after event | 14 days | 1 month |
| Frames | 1 | | 5 | Unlimited |
| Live Wall | yes | | yes | yes |
| Replay MP4 | | | | yes |
| Branding | Kisandah | Kisandah | Kisandah | none |
| Photo quality | | | | Original |

Observed on this account: free tier gallery "available until 3 Nov 2026" for a 31 Oct wedding.

## 5. Feature-gap matrix

Legend: Y = has, P = partial, N = none, ? = unverified. Warkah column is from `docs/design/04-features-and-rules.md`
and the README.

| Capability | Kisandah | Warkah | Gap |
|---|---|---|---|
| QR, no guest app | Y | Y | |
| Photo upload + camera | Y | Y | |
| Polaroid / strip layouts | Y (Original, Polaroid, booth 3-4) | Y (Polaroid, strips 1-3) | parity |
| Voice note | Y (30 s, private) | Y (60 s, public wall) | different model |
| **Private blessing (couple-only)** | Y | N | **Warkah gap** |
| Video | Y (up to 30 s) | Y (15 s, captions) | parity-ish |
| Boomerang | N | Y | Warkah ahead |
| **Moderation / approval modes** | N seen | Y (all / text / off, hide later) | **Warkah ahead, keep** |
| Reactions | Like only | Y (7 types) | Warkah ahead |
| Comments | N | Y | Warkah ahead |
| Photo challenges + leaderboard | N | Y | Warkah ahead |
| Couple quiz | N | Y | Warkah ahead |
| Slideshow ticker / photo of the hour | N | Y | Warkah ahead |
| Story (9:16) cards | N | Y | Warkah ahead |
| Large-text accessibility | N seen | Y | Warkah ahead |
| Highlight reel / Replay | Y (Replay + MP4, paid) | Y (reel in browser, Penuh) | parity; theirs is server-rendered |
| Live Wall + music | Y | Y (slideshow + playlist) | parity |
| ZIP of originals | Y | Y (Penuh) | parity |
| **Self-serve signup + free preview** | Y | ? (Studio looks operator-run) | **Big funnel gap** |
| **Online checkout (FPX/cards), upgrade-by-difference** | Y (CHIP) | N | **Big gap** |
| **Resume unpaid checkout banner** | Y | N | Cheap win |
| **Add-ons / credits** | Y (5 SKUs) | N | Revenue gap |
| **Printable QR designer** | Y (6 templates, A1/A5, wording) | P (`/standee`) | Medium gap |
| Camera frame library | Y (~10, favourites, order) | P (themed frame, artwork) | Medium gap |
| Welcome screen + themes + decorations | Y (6 x 4) | P (themes) | Medium gap |
| **Multiple events per wedding, one hub link** | Y | N | Medium gap |
| Wedding hashtag on frames and QR | Y | Y (hashtag on Story) | parity |
| Feature a photo on couple homepage | Y | P (Memory lane) | Small |
| Draft kept on device | Y | ? | Small |
| Email (sign-in code, receipts, expiry) | Y / ? | N | Medium gap |
| Couple dashboard in EN + BM | Y | P (BM only) | Small |
| Passwordless couple sign-in | Y (email code) | Y (Firebase Auth) | parity |
| Expiry handling | Y, nag to download | Y, auto delete | add the nag |

## 6. Where Kisandah is weak (our angle)

- Guests are mostly passive: upload, view, like. No challenges, quiz, comments, reactions, ticker, hourly pick.
- No approval step seen, so anything uploaded goes straight on the Live Wall. Weddings with older relatives or
  open-bar crowds care about this. Warkah's all / text / off moderation is a real differentiator.
- Free tier is very tight (10 photos, 5 s video, 7 days) and shows a "for testing" banner on guest pages.
- Video and voice are capped short (5 to 30 s). Warkah voice is 60 s.
- Gallery windows are short (1 week to 1 month). Warkah is 14 / 30 days, similar, so not an edge, but "longer
  keepsake" is a clean message if the storage cost allows.
- Couple-side tools are polished but narrow: no way I saw to bulk-approve, no stats on guest participation.

## 7. Prioritised build list for Warkah

Ranked by revenue impact over effort. Assumes Warkah currently sells through an operator (Studio), which I could not
fully confirm.

**P0, revenue funnel**
1. **Free preview + self-serve signup.** Email-code sign-in already works for Firebase Auth. A free tier (small photo
   cap, short expiry, "preview" banner) is their whole acquisition engine.
2. **Online checkout** (CHIP or Billplz, FPX + cards), promo code, upgrade charges only the difference, payment
   webhook flips the event's package. Add the "payment unfinished, continue" nav banner.
3. **Gallery-expiry notice to the couple** (email + dashboard banner) with a one-tap "download ZIP". Cheap, reduces
   "my photos are gone" complaints, and is the natural upsell moment to extend access.

**P1, differentiators and monetisation**
4. **Private blessing** (couple-only voice or video). Easy, emotionally strong, and matches a Malaysian "doa" use case.
5. **Add-ons**: extra days of access, extra Story credit, Live Wall music, more frames. Their ladder is RM10 to RM49.
6. **QR designer upgrade**: 6+ templates, A5 and A1 sizes, wording step, review and print, autosaved draft. Reuse
   `/standee`. Offer a "print for me" enquiry like their "Printing enquiries".
7. **Multi-event weddings** (akad, sanding, reception) under one hub link with per-event albums.

**P2, polish**
8. Welcome screen with decorations (add a **Songket** motif and a Malay-pattern set; they have one).
9. Bigger frame library with favourites and "test as guest".
10. "Feature on homepage" on a photo, and a draft that survives a reload.
11. EN couple dashboard.

**Do not copy:** removing moderation, or the "for testing" banner on guest pages (it undersells the couple's day).
**Lean in:** challenges, quiz, reactions, comments, ticker, Story cards, accessibility, 60 s voice. Put these on the
landing page comparison; Kisandah cannot match them quickly.

## 8. Open questions (need a second look or the user)

- The sign-in code email: sender, subject, template, headers (provider). Please forward it.
- Paid-package features I could not see on a free account (Gold/Premium frames count, Replay output, gallery review
  storage panel under "Review access").
- Whether Kisandah has a moderation setting on paid plans. It was absent on Preview.
- Real conversion: the Preview to Basic upgrade nag is on the dashboard, but I have no usage data.

## 9. Side effects of this study

- Created one free Preview event data point: one 400 x 400 test photo uploaded as a guest, then deleted from the
  dashboard (Photos back to 0).
- A saved login session exists in the scratchpad (`kis/state.json`, outside the repo). Delete it when done.
- I did not open, click or submit the pending CHIP payment link.
