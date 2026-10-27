> **Superseded.** This set describes the first, Firebase-only version of the app (guest pages in demo mode). For the current system, with the couple's account, dashboard, QR designer, camera frames, Live Wall, public site and laptop layouts, and a screenshot of every screen, see [`docs/ui-audit`](../ui-audit/README.md).

# Warkah Kenang: design handoff

Everything a designer (or Claude Design) needs to revamp the app: what it is, every screen with a screenshot, the
current design system, the rules that constrain the UI, and the known weak spots.

| File | What it covers |
|---|---|
| [01-product-overview.md](01-product-overview.md) | What Kenang is, who uses it, the packages, the day-of timeline |
| [02-screens.md](02-screens.md) | Every route and state, with screenshot, content, actions and edge cases |
| [03-design-system.md](03-design-system.md) | Colours, themes, type, spacing, components, motion, accessibility, copy tone |
| [04-features-and-rules.md](04-features-and-rules.md) | Behaviour that the design must respect: approval, limits, packages, languages |
| [05-data-and-architecture.md](05-data-and-architecture.md) | Stack, data model, storage, what is computed where (for feasibility) |
| [06-design-issues-and-opportunities.md](06-design-issues-and-opportunities.md) | Problems seen in the screenshots and ideas for the revamp |
| [screens/](screens/) | 73 screenshots: every route and state, phone-width unless noted, BM unless noted (numbered as in 02-screens.md) |

## How the screenshots were made
Captured from the running app in demo mode (data stays in the browser, nothing is real) with seeded sample content:
gradient placeholders stand in for guest photos, names are invented, the event is the bundled demo "Alya & Akmal"
with the `enchanted-garden` theme (green ink `#2f4a2a`, red accent `#e11d48`). The app is a centred 462 to 480 px
column, so screens are cropped to that column (the slideshow is full width). Other themes, the expired event and the
Studio were rendered with stand-in event data and a stand-in login so the real layouts show. The camera feed is a
synthetic picture, so camera, video and boomerang previews are black or grey where a guest would appear.

Not captured: the app on a real phone (touch targets, safe areas, real camera), a real Google sign-in popup, the
browser print dialog for the standee, album and report (the on-screen versions are shown), and a slideshow slide with a
video clip (it looks like the photo slide with a clip in the middle).

## The one-paragraph brief
Guests scan a QR code at a Malaysian wedding, open a phone web app (no install, no account), take a photo or record a
wish, and it lands on a shared memory wall, a TV slideshow and a keepsake album for the couple. It must feel like part
of the couple's invitation card (same theme colours, names, date), work in a noisy hall on a mid-range phone, and be
usable by grandparents. The couple barely touches it on the day; Warkah staff set events up.
