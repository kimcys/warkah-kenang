# Warkah brand rules, as they apply to the interface

Taken from `docs/Company Profile.pdf` (section 02, Identiti jenama, pages 3 to 5) and `docs/Logo.zip`. These are the company's rules; where the current app breaks them, that is listed at the end. [Back to the guide](README.md).

## The idea
"Warkah" means letter. The brand is built around **the moment of opening a letter: a maroon wax seal, cream paper, handwriting.** Tagline: **"Setiap jemputan, satu kenangan."** (alternative for campaigns: "Jemput dengan hormat, simpan dengan kenangan"). Audience: couples in Malaysia aged 25 to 35 who live on Instagram, Threads and TikTok, and their families (engagements, aqiqah, birthdays, doa selamat, open houses).

## Colour (exact)
| Name | Hex | Use |
|---|---|---|
| **Marun lilin** (wax maroon) | `#6B2119` | The main colour: logo, headings, buttons |
| **Emas** (gold) | `#B98A3E` | **Thin lines and accents only, never large areas** |
| **Krim** (cream) | `#F5EDE0` | Main background |
| **Taupe** | `#A88D72` | Tagline, small text, the cream seal |
| **Dakwat** (ink) | `#2B1B18` | Body text, one-colour logo |

## Type
- The **"warkah" wordmark is hand-drawn lettering, not a font.** Use the logo files only; never retype it.
- **Cormorant Garamond**, weight 500 and italic: headings and names.
- **Jost**, 400 and 500: body text, buttons, prices; letter-spaced uppercase for labels.
- Both are free Google Fonts for commercial use. (The app currently uses Montserrat for everything.)

## Logo set (`Logo.zip`: `svg/` and `png/`)
| File | Use |
|---|---|
| `warkah-primary` (seal, wordmark, tagline) | Website header, catalogue covers, launch posts |
| `warkah-stacked`, `warkah-reversed-maroon` ("Kad jemputan digital") | Posters, square posts, dark backgrounds |
| `warkah-seal`, `warkah-seal-cream` (3D wax seal) | Profile picture, website hero, packaging, **screens and images** |
| `warkah-seal-w`, `warkah-app-icon` (the "W" seal) | App icon, Instagram highlights, small sizes |
| `warkah-seal-flat`, `warkah-mark-onecolour-*` | Stamps, embossing, one-colour and cheap printing, photo strips |
| `warkah-wordmark` (maroon, ink, cream, white) | Letterheads, titles, on top of pictures |
| `warkah-mark-small-*`, `favicon` | Favicon, browser tab, icons 16 to 64 px |
| `warkah-footer-credit` (light, dark) | "Kad oleh warkah · warkah.web.app" on client cards |

## Rules of use
1. **Maroon is Warkah's main colour. Gold only for thin lines, not areas.**
2. **On a client's card, only the footer credit carries the Warkah brand; the card follows the couple's own theme.** (So the guest pages are the couple's, not Warkah's.)
3. **Below 64 px use the small mark or the "W" seal**; the word inside the seal is unreadable at small sizes.
4. **3D seal for screens and images; flat or one-colour seal for stamps, embossing and cheap printing** (the QR sheet and photo strips are print products).
5. Always use the original logo files.

## Voice
Warm, courteous Bahasa Malaysia, like a letter, with a little natural English. Avoid heavy slang and pushy sales lines. Model line: "Tuan/Puan, warkah anda sedia untuk dikongsi."

## Where the current app departs from the brand
- **Fonts:** Montserrat throughout instead of Cormorant Garamond (headings, names) and Jost (body, buttons, prices).
- **Gold** is used as fills and borders in several places (cream cards with gold borders, tabs); the brand allows thin lines only.
- **Extra neutrals** that are not in the palette: backdrop `#E2D7C6`, grey-browns `#5E4A40`, `#7A6450`, `#6B5744`, field `#FFFCF7`, cream `#FBF3E4`, gold line `#CDB88A`. They should derive from the five brand colours.
- **Taupe** (`#A88D72`) exists only as a wish-card tone; it should be the small-text and tagline colour.
- **The seal and the "opening a letter" idea** appear only on the loading screen, the thank-you and the status pages; the interface is otherwise a conventional app.
- **Couples' colour sets override the brand on guest pages by design** (rule 2). The default set "Emas diraja" is the brand palette; the other five and "Warna sendiri" are the couple's choice.
