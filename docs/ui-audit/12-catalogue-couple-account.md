# The couple's account (/app)

Everything a couple does outside a single event: their weddings, creating and editing, the one-link page, colours and decorations, live preview, upgrading.

18 screens, 27 screenshots. Phone = 390 px wide, laptop = 1360 px wide. Test data: invented names, placeholder pictures (soft scenes) instead of real photos. [Back to the guide](README.md).

| # | Screen | Route | Shown to |
|---|---|---|---|
| 1 | [My weddings (/app)](#my-weddings) | `/app` | couple |
| 2 | [Create another wedding](#new-wedding-form) | `/app (form)` | couple |
| 3 | [Wedding limit reached](#new-wedding-limit) | `/app (form)` | couple |
| 4 | [Link and QR for an event](#link-and-qr) | `/app (Pautan & QR)` | couple |
| 5 | [Ubah butiran: couple, colours, preview and events](#edit-details) | `/app/edit/<wedding>` | couple |
| 6 | [One link for all events](#edit-hub-link) | `/app/edit/<wedding>` | couple |
| 7 | [Couple details form](#edit-couple) | `/app/edit/<wedding>` | couple |
| 8 | [Colour sets and decorations](#edit-colours) | `/app/edit/<wedding>` | couple |
| 9 | [Own colours picker](#edit-custom-colours) | `/app/edit/<wedding>` | couple |
| 10 | [Live preview: Sambutan](#edit-preview-welcome) | `/app/edit/<wedding>` | couple |
| 11 | [Live preview: Halaman](#edit-preview-page) | `/app/edit/<wedding>` | couple |
| 12 | [Live preview: Dinding](#edit-preview-wall) | `/app/edit/<wedding>` | couple |
| 13 | [Event card in the editor](#edit-event-card) | `/app/edit/<wedding>` | couple |
| 14 | [Cover photo crop](#edit-cover-crop) | `/app/edit/<wedding>` | couple |
| 15 | [Upgrade package (manual payment)](#upgrade) | `/app/upgrade/<wedding>` | couple |
| 16 | [Payment result page](#billing-result) | `/app/billing/success|failed?order=<id>` | couple |
| 17 | [My weddings as a Warkah admin](#my-weddings-admin) | `/app` | staff |
| 18 | [Add an event](#add-event-form) | `/app (Tambah majlis)` | couple |

## 1. My weddings (/app)
<a id="my-weddings"></a>

- **Route:** `/app`
- **Shown to:** couple
- **State:** 3 weddings in different packages
- **What it shows:** One card per wedding: names, date, package, each event with Pautan & QR / Dashboard / Halaman tetamu, then Ubah butiran and Tambah majlis (only when a slot is free). A large create button below.

| Phone | Laptop |
|---|---|
| ![My weddings (/app), mobile](screens/account/my-weddings--mobile.jpg) | ![My weddings (/app), desktop](screens/account/my-weddings--desktop.jpg) |

## 2. Create another wedding
<a id="new-wedding-form"></a>

- **Route:** `/app (form)`
- **Shown to:** couple
- **State:** empty form
- **What it shows:** The create form: names, full names, date, venue, first event, link.

| Phone | Laptop |
|---|---|
| ![Create another wedding, mobile](screens/account/new-wedding-form--mobile.jpg) | ![Create another wedding, desktop](screens/account/new-wedding-form--desktop.jpg) |

## 3. Wedding limit reached
<a id="new-wedding-limit"></a>

- **Route:** `/app (form)`
- **Shown to:** couple
- **State:** error: limit
- **What it shows:** After three weddings the server refuses a fourth; the message appears above the button.

| Phone | Laptop |
|---|---|
| ![Wedding limit reached, mobile](screens/account/new-wedding-limit--mobile.jpg) | ![Wedding limit reached, desktop](screens/account/new-wedding-limit--desktop.jpg) |

## 4. Link and QR for an event
<a id="link-and-qr"></a>

- **Route:** `/app (Pautan & QR)`
- **Shown to:** couple
- **State:** paid package
- **What it shows:** QR code, guest link with copy button, event code, hashtag, wall end date, package summary, and shortcuts.

| Phone | Laptop |
|---|---|
| ![Link and QR for an event, mobile](screens/account/link-and-qr--mobile.jpg) | ![Link and QR for an event, desktop](screens/account/link-and-qr--desktop.jpg) |

## 5. Ubah butiran: couple, colours, preview and events
<a id="edit-details"></a>

- **Route:** `/app/edit/<wedding>`
- **Shown to:** couple
- **State:** two events, paid package
- **What it shows:** Everything about a wedding in one page: one-link-for-all-events panel, couple details, colour sets and your own colours, page decorations, a live preview of the real guest pages, then one card per event (cover photo, name, date, time, place, hashtag, greeting, welcome-screen switch, save, view, delete).

| Phone | Laptop |
|---|---|
| ![Ubah butiran: couple, colours, preview and events, mobile](screens/account/edit-details--mobile.jpg) | ![Ubah butiran: couple, colours, preview and events, desktop](screens/account/edit-details--desktop.jpg) |

## 6. One link for all events
<a id="edit-hub-link"></a>

- **Route:** `/app/edit/<wedding>`
- **Shown to:** couple
- **What it shows:** The wedding-wide link with copy and open buttons.

![One link for all events, mobile](screens/account/edit-hub-link--mobile.jpg)

## 7. Couple details form
<a id="edit-couple"></a>

- **Route:** `/app/edit/<wedding>`
- **Shown to:** couple
- **What it shows:** Names, full names, wedding date (with a note that changing it moves the wall's end), venue, address.

![Couple details form, mobile](screens/account/edit-couple--mobile.jpg)

## 8. Colour sets and decorations
<a id="edit-colours"></a>

- **Route:** `/app/edit/<wedding>`
- **Shown to:** couple
- **What it shows:** Six built-in colour sets, 'Warna sendiri' (own colours), four page decorations, save button.

![Colour sets and decorations, mobile](screens/account/edit-colours--mobile.jpg)

## 9. Own colours picker
<a id="edit-custom-colours"></a>

- **Route:** `/app/edit/<wedding>`
- **Shown to:** couple
- **State:** 'Warna sendiri' selected
- **What it shows:** Two colour inputs appear; a main colour too pale for cream text shows a warning.

![Own colours picker, mobile](screens/account/edit-custom-colours--mobile.jpg)

## 10. Live preview: Sambutan
<a id="edit-preview-welcome"></a>

- **Route:** `/app/edit/<wedding>`
- **Shown to:** couple
- **What it shows:** The real guest welcome screen inside a phone frame.

![Live preview: Sambutan, mobile](screens/account/edit-preview-welcome--mobile.jpg)

## 11. Live preview: Halaman
<a id="edit-preview-page"></a>

- **Route:** `/app/edit/<wedding>`
- **Shown to:** couple
- **What it shows:** The real guest landing page inside a phone frame.

![Live preview: Halaman, mobile](screens/account/edit-preview-page--mobile.jpg)

## 12. Live preview: Dinding
<a id="edit-preview-wall"></a>

- **Route:** `/app/edit/<wedding>`
- **Shown to:** couple
- **What it shows:** The real guest memory wall inside a phone frame.

![Live preview: Dinding, mobile](screens/account/edit-preview-wall--mobile.jpg)

## 13. Event card in the editor
<a id="edit-event-card"></a>

- **Route:** `/app/edit/<wedding>`
- **Shown to:** couple
- **What it shows:** Cover photo area, name, date, time, place, hashtag, greeting, welcome-screen checkbox, save / view as guest / delete.

![Event card in the editor, mobile](screens/account/edit-event-card--mobile.jpg)

## 14. Cover photo crop
<a id="edit-cover-crop"></a>

- **Route:** `/app/edit/<wedding>`
- **Shown to:** couple
- **State:** modal open
- **What it shows:** Modal: the picture in the cover's shape; drag to move, slider to zoom, use or cancel.

![Cover photo crop, mobile](screens/account/edit-cover-crop--mobile.jpg)

## 15. Upgrade package (manual payment)
<a id="upgrade"></a>

- **Route:** `/app/upgrade/<wedding>`
- **Shown to:** couple
- **State:** free package
- **What it shows:** Current package, then one card per package that can be bought with price (difference when upgrading) and a WhatsApp button that opens a pre-written message. A note says online payment is not open yet.

| Phone | Laptop |
|---|---|
| ![Upgrade package (manual payment), mobile](screens/account/upgrade--mobile.jpg) | ![Upgrade package (manual payment), desktop](screens/account/upgrade--desktop.jpg) |

## 16. Payment result page
<a id="billing-result"></a>

- **Route:** `/app/billing/success|failed?order=<id>`
- **Shown to:** couple
- **State:** order not found
- **What it shows:** Where an online payment provider sends the couple back; polls the order. Shown here for an unknown order (not found). Other states: confirming, paid, unfinished, failed, refunded.

| Phone | Laptop |
|---|---|
| ![Payment result page, mobile](screens/account/billing-result--mobile.jpg) | ![Payment result page, desktop](screens/account/billing-result--desktop.jpg) |

## 17. My weddings as a Warkah admin
<a id="my-weddings-admin"></a>

- **Route:** `/app`
- **Shown to:** staff
- **State:** admin
- **What it shows:** Same page; an Admin link appears next to Log keluar for staff.

| Phone | Laptop |
|---|---|
| ![My weddings as a Warkah admin, mobile](screens/account/my-weddings-admin--mobile.jpg) | ![My weddings as a Warkah admin, desktop](screens/account/my-weddings-admin--desktop.jpg) |

## 18. Add an event
<a id="add-event-form"></a>

- **Route:** `/app (Tambah majlis)`
- **Shown to:** couple
- **State:** empty form
- **What it shows:** Event name, date (each event gets its own wall period), custom link.

| Phone | Laptop |
|---|---|
| ![Add an event, mobile](screens/account/add-event-form--mobile.jpg) | ![Add an event, desktop](screens/account/add-event-form--desktop.jpg) |
