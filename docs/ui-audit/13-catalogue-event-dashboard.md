# The event dashboard (/<event>/admin)

The five sections a couple uses on and after the day: summary, review (moderation), quiz, downloads, settings (with Live Wall and camera-frame settings).

17 screens, 23 screenshots. Phone = 390 px wide, laptop = 1360 px wide. Test data: invented names, placeholder pictures (soft scenes) instead of real photos. [Back to the guide](README.md).

| # | Screen | Route | Shown to |
|---|---|---|---|
| 1 | [Dashboard: Summary](#summary) | `/<event>/admin` | couple |
| 2 | [Dashboard: Review (pending)](#review) | `/<event>/admin` | couple |
| 3 | [Dashboard: Quiz editor](#quiz) | `/<event>/admin` | couple |
| 4 | [Dashboard: Downloads](#downloads) | `/<event>/admin` | couple |
| 5 | [Dashboard: Settings](#settings) | `/<event>/admin` | couple |
| 6 | [Dashboard: Review (approved)](#review-approved) | `/<event>/admin` | couple |
| 7 | [Memory detail with moderation](#memory-sheet) | `/<event>/admin` | couple |
| 8 | [Settings: Approval mode](#settings-approval) | `/<event>/admin (Tetapan)` | couple |
| 9 | [Settings: Guest uploads switch](#settings-uploads) | `/<event>/admin (Tetapan)` | couple |
| 10 | [Settings: Live Wall settings](#settings-wall) | `/<event>/admin (Tetapan)` | couple |
| 11 | [Settings: Camera frames](#settings-frames) | `/<event>/admin (Tetapan)` | couple |
| 12 | [Settings: Throwback photos](#settings-throwback) | `/<event>/admin (Tetapan)` | couple |
| 13 | [Confirm dialog (close uploads)](#confirm-close-uploads) | `/<event>/admin (Tetapan)` | couple |
| 14 | [Dashboard on the free package](#summary-free) | `/<event>/admin` | couple |
| 15 | [Camera frames on the free package](#settings-frames-free) | `/<event>/admin (Tetapan)` | couple |
| 16 | [Dashboard with uploads closed](#summary-uploads-closed) | `/<event>/admin` | couple |
| 17 | [Settings: uploads closed](#settings-uploads-closed) | `/<event>/admin (Tetapan)` | couple |

## 1. Dashboard: Summary
<a id="summary"></a>

- **Route:** `/<event>/admin`
- **Shown to:** couple
- **State:** busy event, paid package
- **What it shows:** Memory counts, days left banner, four stat tiles, and shortcuts to the tools (Live Wall, QR designer, Album, Report).

| Phone | Laptop |
|---|---|
| ![Dashboard: Summary, mobile](screens/dashboard/summary--mobile.jpg) | ![Dashboard: Summary, desktop](screens/dashboard/summary--desktop.jpg) |

## 2. Dashboard: Review (pending)
<a id="review"></a>

- **Route:** `/<event>/admin`
- **Shown to:** couple
- **State:** busy event, paid package
- **What it shows:** Pending memories newest first with select-all, a thumbnail per row, and a sticky approve/reject bar for the selection.

| Phone | Laptop |
|---|---|
| ![Dashboard: Review (pending), mobile](screens/dashboard/review--mobile.jpg) | ![Dashboard: Review (pending), desktop](screens/dashboard/review--desktop.jpg) |

## 3. Dashboard: Quiz editor
<a id="quiz"></a>

- **Route:** `/<event>/admin`
- **Shown to:** couple
- **State:** busy event, paid package
- **What it shows:** Visual editor for the 'Guess the couple' quiz: questions, options, correct answer.

| Phone | Laptop |
|---|---|
| ![Dashboard: Quiz editor, mobile](screens/dashboard/quiz--mobile.jpg) | ![Dashboard: Quiz editor, desktop](screens/dashboard/quiz--desktop.jpg) |

## 4. Dashboard: Downloads
<a id="downloads"></a>

- **Route:** `/<event>/admin`
- **Shown to:** couple
- **State:** busy event, paid package
- **What it shows:** Download one photo, a ZIP of everything, the highlight video, merged voice notes, music playlist for the wall.

| Phone | Laptop |
|---|---|
| ![Dashboard: Downloads, mobile](screens/dashboard/downloads--mobile.jpg) | ![Dashboard: Downloads, desktop](screens/dashboard/downloads--desktop.jpg) |

## 5. Dashboard: Settings
<a id="settings"></a>

- **Route:** `/<event>/admin`
- **Shown to:** couple
- **State:** busy event, paid package
- **What it shows:** Approval mode, thank-you note, guest uploads switch, Live Wall settings, camera frames, throwback photos, sign-out.

| Phone | Laptop |
|---|---|
| ![Dashboard: Settings, mobile](screens/dashboard/settings--mobile.jpg) | ![Dashboard: Settings, desktop](screens/dashboard/settings--desktop.jpg) |

## 6. Dashboard: Review (approved)
<a id="review-approved"></a>

- **Route:** `/<event>/admin`
- **Shown to:** couple
- **State:** approved tab
- **What it shows:** The approved list with a 'Sembunyi' (hide) button per row.

![Dashboard: Review (approved), mobile](screens/dashboard/review-approved--mobile.jpg)

## 7. Memory detail with moderation
<a id="memory-sheet"></a>

- **Route:** `/<event>/admin`
- **Shown to:** couple
- **State:** sheet open
- **What it shows:** Bottom sheet for one memory: the picture or card, who sent it, reactions and comments, and approve / reject / delete.

![Memory detail with moderation, mobile](screens/dashboard/memory-sheet--mobile.jpg)

## 8. Settings: Approval mode
<a id="settings-approval"></a>

- **Route:** `/<event>/admin (Tetapan)`
- **Shown to:** couple
- **What it shows:** Three radio cards: everything straight to the wall, wishes only, or approve one by one.

![Settings: Approval mode, mobile](screens/dashboard/settings-approval--mobile.jpg)

## 9. Settings: Guest uploads switch
<a id="settings-uploads"></a>

- **Route:** `/<event>/admin (Tetapan)`
- **Shown to:** couple
- **What it shows:** Close or reopen uploads with one button (confirm dialog).

![Settings: Guest uploads switch, mobile](screens/dashboard/settings-uploads--mobile.jpg)

## 10. Settings: Live Wall settings
<a id="settings-wall"></a>

- **Route:** `/<event>/admin (Tetapan)`
- **Shown to:** couple
- **What it shows:** Layout (single / gallery), speed, three show/hide switches, YouTube music link with live validation, open and copy-link buttons.

![Settings: Live Wall settings, mobile](screens/dashboard/settings-wall--mobile.jpg)

## 11. Settings: Camera frames
<a id="settings-frames"></a>

- **Route:** `/<event>/admin (Tetapan)`
- **Shown to:** couple
- **What it shows:** Ten frames each drawn on a stand-in photo: on/off, order arrows, default badge, own-frame upload card with guide download.

![Settings: Camera frames, mobile](screens/dashboard/settings-frames--mobile.jpg)

## 12. Settings: Throwback photos
<a id="settings-throwback"></a>

- **Route:** `/<event>/admin (Tetapan)`
- **Shown to:** couple
- **What it shows:** Add old couple photos to the wall.

![Settings: Throwback photos, mobile](screens/dashboard/settings-throwback--mobile.jpg)

## 13. Confirm dialog (close uploads)
<a id="confirm-close-uploads"></a>

- **Route:** `/<event>/admin (Tetapan)`
- **Shown to:** couple
- **State:** dialog open
- **What it shows:** The app's own confirm box, used for every destructive action (close uploads, delete an event, delete a memory, activate a package): title, plain explanation, Cancel (focused) and a red confirm button. Escape or a tap outside cancels.

| Phone | Laptop |
|---|---|
| ![Confirm dialog (close uploads), mobile](screens/dashboard/confirm-close-uploads--mobile.jpg) | ![Confirm dialog (close uploads), desktop](screens/dashboard/confirm-close-uploads--desktop.jpg) |

## 14. Dashboard on the free package
<a id="summary-free"></a>

- **Route:** `/<event>/admin`
- **Shown to:** couple
- **State:** free package
- **What it shows:** Header badge says Kenang Percuma; the wall ends 3 days after the event.

![Dashboard on the free package, mobile](screens/dashboard/summary-free--mobile.jpg)

## 15. Camera frames on the free package
<a id="settings-frames-free"></a>

- **Route:** `/<event>/admin (Tetapan)`
- **Shown to:** couple
- **State:** frame cap 1
- **What it shows:** One frame allowed: the other cards are greyed out and a note explains the limit.

![Camera frames on the free package, mobile](screens/dashboard/settings-frames-free--mobile.jpg)

## 16. Dashboard with uploads closed
<a id="summary-uploads-closed"></a>

- **Route:** `/<event>/admin`
- **Shown to:** couple
- **State:** uploads closed
- **What it shows:** A warning banner 'Muat naik ditutup' with a link to reopen.

![Dashboard with uploads closed, mobile](screens/dashboard/summary-uploads-closed--mobile.jpg)

## 17. Settings: uploads closed
<a id="settings-uploads-closed"></a>

- **Route:** `/<event>/admin (Tetapan)`
- **Shown to:** couple
- **State:** uploads closed
- **What it shows:** The switch now offers 'Buka semula muat naik'.

![Settings: uploads closed, mobile](screens/dashboard/settings-uploads-closed--mobile.jpg)
