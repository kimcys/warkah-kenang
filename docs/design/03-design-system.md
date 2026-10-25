# 3. Design system (as it is today)

Hand-written CSS in `src/style.css` (about 335 lines), no framework, no icon font. Everything below is taken from the code.

## Colour
The couple's theme sets four CSS variables at runtime (`applyTheme`); everything else is neutral.

| Variable | Role | Demo value |
|---|---|---|
| `--ink` | Headings, selected chips/tabs, QR code, borders on print pages | `#2f4a2a` |
| `--accent` | Primary buttons, shutter, badges, peak bar, themed camera frame | `#e11d48` |
| `--soft` | Tints: tile icon circles, tag pills (mixed 30% with white) | `#9dc0a4` |
| `--paper` | App background | `#f4f1ec` |

Built-in themes (Studio picks one, then colours can be tweaked):

| Theme | ink | accent | soft | paper |
|---|---|---|---|---|
| royal-gold | `#6B2119` | `#B98A3E` | `#d9b878` | `#F5EDE0` |
| lover | `#9c3b66` | `#e0568f` | `#f4b6cf` | `#fff3f7` |
| glasshouse | `#3c5a45` | `#c9667a` | `#a9c9b4` | `#eef4ec` |
| enchanted-garden | `#2f4a2a` | `#e11d48` | `#9dc0a4` | `#f4f1ec` |

Neutrals: page behind the column `#dfe5dd`; cards `#fff`; body text `#222`; muted text `#6d6d6d`; hairlines
`rgba(0,0,0,.08 to .12)`; slideshow `#14110f`.
Status: right `#2e7d32` on `#e3f4e4`, wrong `#c62828` on `#fde7e7`, warning note `#8a2a1c` on `#fff0ee`, gold badge
`#6b4b00` on `#fbefc6`.

**Guestbook card tones** (a wish is drawn on one; used in CSS and on canvas):

| Tone | background | text | line/ornament |
|---|---|---|---|
| cream | `#fbf6ea` | `#4a3b22` | `#cdb88a` (canvas) / `#cdb88a` |
| sage | `#e6efe4` | `#2f4a2a` | `#7ea787` (CSS) / `#9dc0a4` (canvas) |
| rose | `#fbe9ee` | `#7a2e48` | `#e08aa5` (CSS) / `#e5a3b8` (canvas) |
| night | `#26302a` | `#f2ead8` | `#b98a3e` |

The CSS and canvas line colours for sage and rose differ slightly: a revamp should unify them.

## Type
Google Fonts: **Playfair Display** 500/600/700 (`--serif`, headings, quotes, scores), **Great Vibes** (`--script`,
couple names on print pages, canvas frames, story and reel title), **Lora** 400/500 italic (captions, canvas quotes),
**Poppins** 400/500/600 (`--body`, UI).
Sizes in rem: body 0.92 (buttons), muted 0.85, chips 0.78, tiny labels 0.62 to 0.74, page title 1.25, hero names
`clamp(2rem, 9vw, 2.6rem)`, countdown 7rem. **Large text mode** (A+) sets the root to 125% and raises small print to at least 1rem.

## Layout and spacing
- App is one column: `max-width: 480px`, centred, `--paper` background, soft shadow on a grey page. Slideshow
  removes the cap on screens 900 px and wider.
- Page gutters 18 to 20 px. Cards and panels: radius **22 px** (`--radius`), shadow `0 6px 18px rgba(0,0,0,.06)`;
  memory cards radius 12; hero card radius 26 with frosted blur.
- Wall: CSS columns, 2 across, 12 px gap, cards never split.
- Tiles: 2-column grid, 14 px gap, min height 140 px.
- Safe-area and viewport: `100dvh`, `viewport-fit=cover` in the meta tag.

## Components
| Component | Spec |
|---|---|
| **Primary button** | Full width pill, min height 50, accent fill, white 500 text 0.92 rem, shadow `0 10px 24px rgba(0,0,0,.18)`, press scale .97 |
| **Light button** | White pill with 1 px hairline; `slim` variant is auto width, 40 px high |
| **Icon button** | 42 px white circle with shadow (back, flip, fullscreen) |
| **Chips** | 34 px pills, hairline border, selected = ink fill with white text; used for timers, frames, looks, card tones, tabs |
| **Tabs** | Horizontal-scrolling pills, selected = ink fill |
| **Tile** | White card, 44 px tinted icon circle, bold title, 0.74 rem grey sub-line |
| **Memory card** | White card radius 12; media on top, caption in italic 0.68 rem, tag pills, reaction row, comment thread, action row. Wish cards are full-colour with a double inset border and a ❝ ornament |
| **Reaction row** | 30 px pill buttons: open-picker (shows your emoji or ☺), one count pill per emoji used, comment, Story, download; the picker is a floating pill with 5 emoji |
| **Panel** | White card radius 22 with a serif 1.05 rem title; holds forms and tools on couple pages |
| **Stat tile** | 4-up grid, bold number, tiny label |
| **Field** | Label 0.78 rem grey above a 14 px radius white input |
| **Consent row** | Checkbox + 0.74 rem text |
| **Toast** | Dark pill, bottom centre, 2.8 s |
| **Badge** | Gold pill for challenge champion; red pill top-right on the slideshow |
| **Language switch** | Segmented pill BM / EN plus "A+" toggle |
| **Camera overlay** | Absolute layer over the video: polaroid matte, accent border, strip matte; hint bar; countdown number |
| **Bar chart** | Flex columns, soft fill, accent for the peak, value above each bar |

Icons are a small inline SVG set (stroke 1.8, 24 px grid, round caps): camera, images, mic, chat, flip, back, close,
play, stop, check, download, video, loop. Emoji carry the rest (reactions, 🏅 🎯 ⭐ 📲 💬 ✨ ❝).

## Canvas artwork (images the app generates)
These are drawn in code, not CSS, and ship as JPEGs. They are part of the visual identity and need redesigning too.
- **Polaroid:** white card, photo, couple's full names in Poppins 600, date (and "dari name"), caption in Lora italic.
- **Strip (cream or sage):** vertical strip of 1 to 3 photos, names in Great Vibes, leaf sprigs.
- **Themed frame:** per theme art: royal-gold (double gold border, corner flourishes), lover (heart garland, dotted border), glasshouse (arched photo window), enchanted-garden (diamond border, leaf sprigs).
- **Looks:** original, warm, black and white, film (grain and vignette). **Stickers:** pills with initials, date, hashtag, ♥.
- **Wish card image** 1000 x 1250 and **Story card** 1080 x 1920 (dark ink gradient, names in Great Vibes, picture with a drop shadow, hashtag at the foot).
- **Highlight reel** 720 x 1280 video: paper-coloured title and end cards with an accent frame, black letterbox, a dark caption bar with the guest's name.
- **QR codes** are drawn in the theme ink colour.

## Motion
Minimal: button press scale, slideshow fade and scale (0.8 s), emoji pop on press, countdown number. Respects
`prefers-reduced-motion` (transitions off).

## Accessibility today
- Real buttons, labels on icon buttons, `aria-live` on toast, feedback and ticker, `aria-pressed` on toggles, `role=alert` on errors.
- Large text mode and BM/EN switch.
- Gaps: small text (0.62 to 0.74 rem) is below comfortable size, several grey-on-white pairs are low contrast, the
  camera view has no non-visual alternative, emoji reactions have only emoji as labels, tab order inside the comment
  popover is untested, no focus ring design.

## Voice and copy
Malay is the source language; English is a translation of every guest string (`src/lib/i18n-en.js`). Sentences are
short and polite, second person ("anda"), first names only, no jargon. Couples are called "pengantin". Errors say
what to do ("Sila benarkan akses kamera, atau guna Muat naik").
