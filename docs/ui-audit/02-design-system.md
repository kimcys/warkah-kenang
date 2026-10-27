# Design system as it is today

Hand-written CSS in `src/style.css` (about 1,060 lines), no framework, no icon font. Colours come from the couple's colour set at runtime. [Back to the guide](README.md).

## Colour

The couple's colour set sets four variables on the page; everything else is derived or a fixed warm neutral.

| Variable | Role | Default ("Emas diraja") |
|---|---|---|
| `--ink` | Main colour: hero, primary buttons, headings, selected chips | `#6B2119` maroon |
| `--accent` | Gold lines, borders, highlights | `#B98A3E` |
| `--soft` | Tints, secondary text on the main colour | `#E0C9A0` |
| `--paper` | Page background | `#F5EDE0` |

Derived: `--card` (paper 45% mixed with white), `--tint`, `--hair` and `--hair2` (the main colour at 13% and 25% for borders). Fixed neutrals: text `#2B1B18` / `#5E4A40` / `#7A6450`, field `#FFFCF7`, cream `#FBF3E4`, gold line `#CDB88A`, success `#5E6B32`, error `#8A2A1C`, desktop backdrop `#E2D7C6`.

Six built-in colour sets plus "Warna sendiri" (own colours: two pickers, the soft tint and paper are worked out, cream text must stay readable on the main colour). See the guest hero in each set in [the guest catalogue](20-catalogue-guest.md#theme-royal-gold).

Guest wish cards have four paper tones (cream, maroon, taupe, night). Four page decorations (none, botanical leaves, paper grain with a double frame, songket woven bands) apply to the guest hero.

## Type
**Montserrat** only (400, 500, 600, 700 and italics) from Google Fonts, used for both headings and body. Sizes in rem, mostly 0.7 to 1.3; the hero names use `clamp(2rem, 10.5vw, 2.7rem)`; marketing headings reach about 3rem. Italic 600 is the signature for names and quotes. Eyebrows are 0.7rem, letter-spaced 0.24em, uppercase. Numbers use lining figures.

## Shape and depth
Radius: 12 px (fields, buttons, most cards), 16 px (panels), 999 px (chips, pills, tabs), 50% (round buttons). Shadows are rare: a large soft drop shadow on the app column on desktop and under raised cards. Borders are hairlines in the main colour at low opacity. One gold double-line motif repeats (monogram ring, sheet frames, wish cards).

## Layout
- **Guest pages:** one column, max 480 px, centred on a warm backdrop, 18 to 22 px gutters, mobile first.
- **Couple pages under 980 px:** the same phone column.
- **Couple and staff pages at 980 px and up:** the column grows to 1240 px; the dashboard gets a left sidebar of sections; editors flow into two columns; the QR designer puts the sheet beside its controls.
- **Public pages:** full width with a 1080 px content width; header sticky with a blur.
- Breakpoints in use: 480, 760, 860 and 980 px.

## Components (class families)
| Family | Examples | Notes |
|---|---|---|
| Buttons | `.btn` primary, light, cream, ghost, danger, slim, big; `.iconbtn` round; `.linkbtn` | 54 px tall by default; 40 px slim |
| Fields | `.field`, `.consent` (checkbox row), `.seg` (segmented), `.chips`, `.choices` (radio cards) | Labels above fields, error line below |
| Panels and cards | `.panel`, `.evcard`, `.plan-card`, `.feat`, `.hub-card`, `.rrow-item` | Cream cards on paper |
| Navigation | `.bar` (top bar), `.tabs`, `.atabs` (dashboard sections), `.site-head` (public) | Dashboard tabs become a sidebar on laptops |
| Media | `.mini` tiles, `.wall` masonry, `.sprint` (tilted print), `.gtile` (gallery tile), `.preview` | Photos get a Polaroid-like border |
| Sheets and overlays | bottom sheet (`openSheet`), `.crop-overlay`, `.welcome-screen`, `.wall-start`, `.scrim`, toast | Native `confirm` for destructive actions |
| Brand | seal (wax-seal monogram), wordmark, "Kad oleh warkah" credit | Image files in `public/brand` |

Icons are a small hand-drawn inline SVG set (about 25: camera, images, pen, mic, video, loop, back, forward, close, play, stop, download, share, check, chat, flip, users, timer, plus, send, quiz, grid, chart, book, trash).

## Motion
Short fades and scale-ins (0.4 to 0.9 s), a progress bar on the TV wall, tile fades in the gallery, a pulsing seal on the loading screen. All switched off under `prefers-reduced-motion`.

## Copy and tone
Warm, courteous Bahasa Malaysia first ("Tinggalkan sedikit kenangan bersama kami", "Terima kasih kerana meraikan hari bahagia kami"), plain English second. Buttons are verbs ("Hantar", "Simpan", "Cipta majlis"). Error messages say what happened and what to do next. Tagline: "Setiap jemputan, satu kenangan."

## Brand assets available
Seal (wax-seal monogram), primary logo, wordmarks in maroon / cream / ink / white, one-colour versions, footer credits for light and dark backgrounds, app icon, favicon. Source files are in `docs/Warkah Kenang UI Revamp-handoff.zip` (under `uploads/Logo/`) and the used ones in `public/brand/`.
