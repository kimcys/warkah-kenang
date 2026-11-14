# Wedding photo quality correction

14 November 2026. Local implementation; no deployment, customer-data changes or AI enhancement.

## Findings and changes

- Portrait marketing crops were limited to 480/800 px and compressed to fit a 150 KB thumbnail budget. The shared marketing viewer advertised a 320 px image even when its actual displayed width was approximately 538 px. Retina displays therefore had insufficient source pixels.
- Three exact approved suit-photo frames were identified in the existing photographer JPEG archive: `AAP-569.jpg`, `AAP-580.jpg`, `AAP-531.jpg`. Sources are 6240×4160 / 4160×6240. They match the existing selected photographs; no different frame was substituted.
- `scripts/marketing-photo-originals.json` pins those three archive members by SHA-256. Regeneration verifies the original identity and a visual thumbnail comparison against the approved demo frame. The archive is read-only; its other photographs are not published.
- Marketing crops now come directly from those JPEG originals where matched, with 92-quality WebP candidates up to 1920×2880. Baju Melayu photographs retain their best available supplied WebPs: landscape-based portraits reach 1066×1599 and portrait sources 1600×2400. No upscaling, sharpening invention or face alteration is used.
- The generator keeps existing crop shapes, centering, photo identity and swapped pack roles. It adds useful density candidates, strips metadata and uses content-hashed filenames. There are 66 responsive derivatives for the same 17 slots.
- Full marketing viewers now advertise their larger actual surface instead of the compact 320 px size. Compact previews retain responsive thumbnail sizing. The cultural section, main sample and format explorer all use the corrected viewer option.

The `source` manifest URL continues to identify the approved demo photograph. `sourceWidth`/`sourceHeight` describe the actual generation input; `fromPhotographerOriginal` distinguishes matched JPEG input from the supplied WebP input. Raw JPEGs and metadata are not copied into public assets. Unreferenced prior derivatives are excluded from build output by the existing asset policy.

## Validation

| Check | Result |
| --- | --- |
| Photo/state/artwork/output Node tests | 5 passed |
| Latest foundation tests | 4 passed |
| Standard and API-target builds | Both passed; existing Vite chunk advisory remains |
| Actual compiled photo selection | 36 passed: six photographs × phone/desktop × 1×/2×/3× density; sufficient delivered pixels up to each source's native limit |
| Built image MIME/bytes/decode | 94 actual WebPs passed, no script errors; SPA HTML rejected as an image |
| Existing homepage browser | 6 groups / 16 configurations passed |
| Output scan | 259 files / 26,990,720 bytes; zero forbidden review/source-photo/metadata artifacts |
| `git diff --check` | Passed |

For the main suit photograph, the measured full viewer remains about 538 CSS px wide. It previously loaded the 800 px file at every tested density; it now loads the 1920 px file. Results: `/private/tmp/warkah-photo-resolution/results.json`; previous measurements: `/private/tmp/warkah-photo-resolution-before.json`. A 2× screenshot was inspected at `/private/tmp/warkah-photo-resolution/desktop-2x-couple.png`.

The foundation suite initially encountered a stylesheet being added by separate demo work; the latest rerun passes all four checks. That unrelated stylesheet/test work was not changed as part of the photo correction.

## Reproduction and limits

```sh
python3 scripts/marketing-photos.py --original-archive '/Users/hakimchica/Downloads/Aiman & Alyana-1-001.zip'
node --test test/marketing-photos.test.mjs test/cultural-showcase.test.mjs test/public-assets.test.mjs
```

With the existing Playwright/Chromium variables configured:

```sh
MARKETING_BASE=http://127.0.0.1:5188 node scripts/check-photo-resolution.mjs
ACCEPTANCE_OUT=/private/tmp/warkah-photo-resolution/built-media node scripts/check-marketing-built-media.mjs
```

This corrects encoding and delivery; it cannot recover detail absent from the supplied source. No matching photographer JPEG for the Baju Melayu collection was found in the inspected archive, so those sources remain at their honest native limit. Physical-device display quality is not certified by desktop Chromium density emulation.

Review screenshots saved before this change are historical static images and remain unchanged. Open the running application for the corrected assets:

[Live showcase](http://127.0.0.1:5180/#weddings) · [Built preview](http://127.0.0.1:5188/#weddings).
