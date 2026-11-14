# Website wedding photos

Responsive, metadata-free crops of the owner's supplied Malay wedding packs in
`public/demo-media/malay/`. Both event packs appear in marketing, with their
original placements swapped: Suit + Dress fills the former Baju Melayu positions,
and Baju Melayu + Dress fills the former Suit positions. Both original event packs
also remain available to the demo. These files ship as local public assets;
no R2 photo proxy is required.

Regenerate with `python3 scripts/marketing-photos.py`. The generated manifest is
`src/lib/site-photos.json`, consumed by `sitePhoto()` throughout the marketing page.
Legacy slot names remain stable; alt text describes the current supplied photograph.

Verify with `node --test test/marketing-photos.test.mjs` and
`node scripts/check-marketing-photos.mjs` (a running API-mode frontend is required).
No Chinese or Indian photo examples are included in this pack.
