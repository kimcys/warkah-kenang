# Editor palette references

The colour picker uses Original (the Warkah maroon and gold, id `royal-gold`, unchanged), custom colours, and the twelve nine-colour references supplied in `Archive.zip` (`IMG_5831.JPG`–`IMG_5842.JPG`). The archive is a design reference; its JPEGs are not shipped as app assets.

`shared/themes.ts` is the source of truth for selectable presets and reference swatches, reused by the browser and API validation. Swatches approximate the JPEG colours; they are not official Pantone conversions. Each guest theme uses a dark ink, an accent, a soft colour and the same cream paper (`#F5EDE0`). This shared paper applies to all presets and custom colours, and is also used when rendering older saved themes without rewriting their stored values. Ink is darkened where necessary for readable cream button text, and soft colours are lightened where needed for text on dark screens. Contrast checks cover all thirteen presets in light and dark modes.

| Reference | Palette |
| --- | --- |
| IMG_5831 | Evermore |
| IMG_5832 | Lover |
| IMG_5833 | Midnights |
| IMG_5834 | Speak Now |
| IMG_5835 | Debut |
| IMG_5836 | Rep |
| IMG_5837 | Fearless |
| IMG_5838 | 1989 |
| IMG_5839 | Red |
| IMG_5840 | Folklore |
| IMG_5841 | TLOAS |
| IMG_5842 | TTPD |

The names shown in the picker are short (Debut, Rep, TLOAS, TTPD); the stored ids (`palette-taylor-swift`, `palette-reputation`, `palette-showgirl`, `palette-poets-department`) are unchanged, so saved weddings keep their colours.

New palette IDs use `palette-` so the reference Lover palette cannot accidentally replace the old saved `lover` theme. Old names remain valid on the API for saved weddings and undo, but are absent from the couple’s picker. Opening the editor does not save or migrate a theme. Existing legacy colours are shown as saved colours until the couple explicitly selects a replacement.

The editor keeps essential details visible and places full names/address, cover/greeting and secondary event options in native disclosures. All palettes appear in one grid: Royal Gold first, the twelve reference palettes next, and custom colours last. Other events start collapsed; the selected event is expanded. Native radio inputs support keyboard palette selection, and editor tabs support arrow keys and Home/End. All changes are confined to the editing pane; the existing phone preview layout and its welcome/page/wall controls are retained.
