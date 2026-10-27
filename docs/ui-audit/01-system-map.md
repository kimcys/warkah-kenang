# System map: who uses what

Warkah Kenang is a Malaysian wedding memory wall. Guests scan a QR code, send photos, videos, voice notes and written wishes from their phone (no app, no account), and the couple approves, displays, prints and downloads them. This page lists every kind of user, every route, and the product rules a redesign must keep. [Back to the guide](README.md).

## The four kinds of user

| Who | Device | Account | What they do | Layout |
|---|---|---|---|---|
| **Visitor** | Phone or laptop | None | Reads the home page, pricing, privacy and terms; decides to sign up | Full-width web pages |
| **Guest** | Phone (always) | None, ever | Scans the QR, sends a memory, browses the wall, plays the quiz | **One phone-width column (max 480 px)**, even on a laptop |
| **Couple** | Phone for the day, laptop for setup | Email one-time code (no password) | Creates weddings and events, designs the guest pages, moderates, prints the QR sheet, runs the TV wall, downloads, upgrades | Phone column up to 980 px wide, laptop layout above |
| **Warkah staff** | Laptop | Same email code, role "admin" | Activates a paid package after a manual payment (bank transfer or DuitNow, arranged on WhatsApp) | Laptop layout |

## Every route

| Route | Who | Screen | Catalogue |
|---|---|---|---|
| `/` | Visitor | Marketing home | [public](10-catalogue-public.md) |
| `/harga` | Visitor | Pricing and comparison | [public](10-catalogue-public.md) |
| `/privasi`, `/terma` | Visitor | Privacy notice, terms | [public](10-catalogue-public.md) |
| `/demo` | Visitor | A bundled demo event (the older guest demo) | [guest](20-catalogue-guest.md) |
| `/app` | Couple | Sign-in, then "My weddings"; a new couple lands on the create form | [sign-in](11-catalogue-sign-in-and-first-run.md), [account](12-catalogue-couple-account.md) |
| `/app/edit/<wedding>` | Couple | Edit couple details, colours, decorations, live preview, each event | [account](12-catalogue-couple-account.md) |
| `/app/upgrade/<wedding>` | Couple | Upgrade package (manual payment through WhatsApp) | [account](12-catalogue-couple-account.md) |
| `/app/billing/success`, `/failed` | Couple | Where an online payment provider returns to (online payment is built but not open) | [account](12-catalogue-couple-account.md) |
| `/app/admin` | Staff | Find a wedding, activate a package | [staff](15-catalogue-staff.md) |
| `/<event>/admin` | Couple | The event dashboard: Ringkasan, Semakan, Kuiz, Muat turun, Tetapan | [dashboard](13-catalogue-event-dashboard.md) |
| `/<event>/standee` | Couple | QR designer (3 steps, 6 looks, 4 paper sizes) | [tools](14-catalogue-tools.md) |
| `/<event>/report` | Couple (shareable link) | Memory report | [tools](14-catalogue-tools.md) |
| `/<event>/keepsake` | Couple | Printable album | [tools](14-catalogue-tools.md) |
| `/<event>/slideshow` | Couple, on a TV | Live Wall (full screen) | [tools](14-catalogue-tools.md) |
| `/<event>` | Guest | Landing page (and optional welcome screen) | [guest](20-catalogue-guest.md) |
| `/<event>/create` | Guest | Choose how to share, camera, upload, frames, send, thank-you | [guest](20-catalogue-guest.md) |
| `/<event>/wall` | Guest | The memory wall | [guest](20-catalogue-guest.md) |
| `/<event>/quiz` | Guest | "Teka Pengantin" couple quiz | [guest](20-catalogue-guest.md) |
| `/join` | Guest | Type an event code or hashtag | [guest](20-catalogue-guest.md) |
| `/w/<wedding>` | Guest | One link for all of a wedding's events | [guest](20-catalogue-guest.md) |
| `/studio` | Staff | Older admin for the earlier Firebase backend (not used by the new system) | not captured |

`<event>` is the event's link, chosen at creation, never changed afterwards (it is printed on QR codes). Reserved words that can never be a link: `api, media, app, studio, w, join, assets, brand, admin, login, upgrade, help, terms, privacy, harga, pricing, demo, privasi, terma`.

## Packages (what the UI must show or hide)

| | Kenang Percuma (free) | Kenang Warkah (RM79) | Kenang Warkah Penuh (RM149) |
|---|---|---|---|
| Events per wedding | 1 | 1 | 2 |
| Photos | 10 | no limit | no limit |
| Voice note | 15 s | 60 s | 60 s |
| Video | none | 15 s | 15 s |
| Camera frames the couple may enable | 1 | all | all |
| Photo strips of 1 to 6 photos in 12 layouts | 2 photos | yes | yes |
| Boomerang, ZIP of everything, highlight video | none | none | yes |
| Wall stays open | 3 days after the event | 14 days | 14 days **per event** |

Paid once, no subscription. An upgrade pays the difference (Warkah to Penuh is RM70). Payment today is manual: the couple messages Warkah on WhatsApp, pays by transfer, and staff press an activation button. Online payment (CHIP) is built but waiting for a business bank account.

## Guest limits and rules the screens enforce

- A guest needs no login. One reaction per device per memory. Names are optional (appear as "Tetamu").
- Photos: an image file up to 3 MB; video 10 MB; voice note 3 MB. Files are checked by content, not by the name the phone gives them.
- The package caps photos (free: 10) and the event caps 5,000 memories. When a cap is reached the choose screen says so *before* the guest takes a picture.
- The couple decides what goes live straight away: **everything**, **written wishes only**, or **approve one by one**. Anything else waits in Semakan.
- The couple can close uploads with one switch at any time; the wall stays viewable.
- After the wall period ends everything is deleted and cannot be recovered; the couple is reminded by email 2 days before.
- Two languages for guests (Bahasa Malaysia and English) and a large-text switch (A+). The couple's own screens are in Bahasa Malaysia only.

## Data that screens are built from

A **wedding** (couple names, full names, date, venue, address, colour set, decoration) has one or two **events** (name, date, time, own place, hashtag, event code, cover photo, welcome greeting, welcome-screen switch, approval mode, thank-you note, challenge prompts, quiz, Live Wall settings, enabled camera frames, own frame overlay, uploads open/closed). An event has **memories** (photo, strip, wish, voice, video, boomerang) each with a name, message, frame, optional challenge prompt, status (waiting, live, hidden), reactions and comments.
