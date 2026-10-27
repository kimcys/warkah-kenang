# Warkah Kenang: UI revamp audit

A complete, current record of the whole system for a redesign: **every page, every feature and every state, with a screenshot of each**, the user flows that connect them, the behaviours a still image can't show, the design system as it is, and an honest list of what is broken or weak today.

It replaces the older [`docs/design`](../design/README.md) set, which describes the first Firebase-only version (guest pages only, demo mode). Everything here is the current system: the Cloudflare backend, the couple's account, the dashboard, the QR designer, camera frames, Live Wall, public site, and laptop layouts.

**181 screenshots** across **148 screens**, on a phone (390 px) and a laptop (1360 px) where the page is used on both.

## Start here

| Read | What you get |
|---|---|
| [01 System map](01-system-map.md) | The four kinds of user, every route, the packages, the rules the screens must respect |
| [02 Design system](02-design-system.md) | Colour, type, shape, layout, components, motion, copy tone, brand assets, as they are today |
| [03 User flows](03-flows.md) | Nine journeys, each a strip of screenshots in the order a person meets them |
| [04 Behaviours](04-behaviours.md) | What happens over time, offline, on print, on a slow phone |
| [Brand spec](BRAND-SPEC.md) | The company profile's colours, type, logo rules and voice, and where the app departs from them |
| [Revamp steps](REVAMP-STEPS.md) | The redesign as 13 short prompts to paste one at a time (recommended) |
| [Revamp prompt](REVAMP-PROMPT.md) | The same brief as one single prompt |
| [05 Findings](05-findings.md) | 10 defects (all fixed, with how each was checked) and 18 design opportunities |

## The catalogues (every screen)

| Catalogue | Screens | Who |
|---|---|---|
| [Public and marketing pages](10-catalogue-public.md) | 7 | Visitors |
| [Sign-in and first run](11-catalogue-sign-in-and-first-run.md) | 8 | Couples (new) |
| [The couple's account (/app)](12-catalogue-couple-account.md) | 18 | Couples |
| [The event dashboard (/<event>/admin)](13-catalogue-event-dashboard.md) | 17 | Couples |
| [Tools: QR designer, report, album, Live Wall](14-catalogue-tools.md) | 18 | Couples |
| [Warkah staff (/app/admin)](15-catalogue-staff.md) | 3 | Warkah staff |
| [The couple's screens in English](16-catalogue-couple-english.md) | 11 | Couples (English) |
| [The guest experience](20-catalogue-guest.md) | 66 | Guests |

Each entry gives the route, who sees it, the state shown, what is on it, and the screenshot(s). The `sheets/` folder has one thumbnail grid per area ([guest](sheets/guest-mobile.jpg), [account](sheets/account-mobile.jpg), [dashboard](sheets/dashboard-mobile.jpg)...) for seeing a whole area at once.

## The brief in one paragraph

Guests scan a QR code at a Malaysian wedding, open a phone web page (no app, no account), take a framed photo or record a wish, and it lands on a shared memory wall and a TV display. The couple sets it up before the day (colours, cover photo, frames, QR sheet), barely touches it on the day, and keeps the album afterwards. It must feel like part of the couple's invitation card, work in a noisy hall on a mid-range phone, and be usable by grandparents. Warkah staff activate paid packages by hand until online payment opens.

## How these screenshots were made

Captured from the running system on a local copy, with invented sample data: three couples in different packages (free, Warkah RM79, Penuh RM149), two events for one wedding, covers, themes, frames, quiz, challenges, about thirty memories with reactions and comments, one wedding whose wall has expired, and one with uploads closed. Pictures are soft placeholder scenes drawn in code, not anyone's photos. A fake camera feed (a test pattern) stands in for the phone camera, so camera screens show a green pattern where a guest would appear. Sign-in used the real email-code flow.

**Not captured** (needs a real device or outside service): the real camera and microphone on a phone, the browser print dialog itself (the printed result is shown instead), the YouTube player playing, email messages, WhatsApp, a payment page, the older Studio screen, and states that need a second real user (a stranger opening someone else's dashboard).

## Re-running it

`scripts/ui-audit/` has the tools: a seed script, the capture script, and generators for these pages. See [`scripts/ui-audit/README.md`](../../scripts/ui-audit/README.md). After changing the interface, re-capturing takes about ten minutes and flags any page that scrolls sideways on a phone.
