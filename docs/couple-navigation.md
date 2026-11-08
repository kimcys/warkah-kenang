# Couple navigation

The couple’s account and event dashboard are one management flow. Warkah staff administration
is a separate role and is labelled “Admin Warkah”; event management is “Dashboard majlis”.

## Problems found

- Links & QR replaced the account shelf while the URL stayed `/app`. Reloading, signing in,
  language changes and browser Back could therefore appear to lead to different pages.
- The dashboard’s generic Back arrow went to the public guest page.
- Account tiles switched between guest/TV links according to date; they replaced the owner page.
- Editing from the account omitted the selected event and return location.
- The mobile dashboard hid some of its six sections in a horizontal strip.
- A transparent envelope layer on Links & QR could intercept preview clicks after the animation finished.
- QR, album, report and screen returns did not retain their management context.
- Weddings whose first event creation failed had no obvious resume action on the account page.

## Intended flow

| Location | Purpose and destination |
| --- | --- |
| `/app` | Default after normal sign-in: Majlis saya, selected event, prominent dashboard and edit actions. |
| `/app?event=<slug>` | The same account shelf with that owned event selected. |
| `/<slug>/admin?tab=ringkasan` | Selected event overview; My events always returns to the account shelf. |
| `/<slug>/admin?tab=persediaan/semakan/kuiz/muat/tetapan` | The same dashboard’s setup, review, quiz, downloads or settings. |
| `/app/links/<slug>` | Explicit, reloadable owned-event Links & QR page. It is never the default after sign-in. |
| `/app/edit/<wedding>?event=<slug>&returnTab=...&returnTo=...` | Existing editor for the selected event; Back returns to the actual management origin. |
| `/<slug>/standee`, `/keepsake`, `/report` | Management tools return to their dashboard section, or Links & QR when opened from there. |
| Guest page, guest wall, venue screen, shared wedding hub | Native links open in a new tab with `rel=noopener`; the source management page stays put. |

New event creation returns to Majlis saya with the new event selected and a setup callout.
The account shelf opens the dashboard through one main action; its six sections stay inside the dashboard. Editing is the other prominent account action. Existing weddings with
no events expose the normal first-event form; no wedding or memory is created automatically.
Only owned event data resolves account Links & QR and editing destinations; missing events
never fall back to another wedding. Demo links remain demo links and do not select a real event.

Setup guest-page, venue-screen and test-submission actions open separately. QR editing and
moderation remain in management. The setup tab refreshes its owner memory list when its window
regains focus so a test submitted in another tab can be reviewed. Other settings and quiz drafts
are not refreshed just because a preview tab closes.
