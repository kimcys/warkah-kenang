# Step 4 — Shared MemoryCard and frame history

Implemented locally on 10 November 2026, using the S9 card/flow boards and S11 component/history handoff. This step does not implement the later capture lifecycle, strip editor, guest arrival, venue or marketing redesigns. No commit, push, merge or deployment.

## Implemented scope

`memoryCard()` in `src/lib/memory-card.js` renders photos, strips, boomerangs, video, written wishes and voice. It exposes `el`, `media`, `update`, `pause`, `dispose` and the generated `posterUrl`. Its consumers must dispose it when replacing or unmounting a card. It is now used by the guest manual viewer, moderation details, setup viewer and the clip compose preview. The existing viewer's arrows, swipe, Escape, counter and focus restoration remain. Reactions, comments and original-file downloads remain outside the card and retain their existing services.

The card keeps native content unchanged, fully wraps captions and sender text, and separates the photo/video message from approximate subtitles or a voice transcript. A subtitle toggle and expandable transcript accompany playable clips. Posters are taken from the actual clip; no sample image substitutes for missing media. Video and voice require playback actions. Explicit focused boomerang playback is muted and suppressed under reduced motion; thumbnails stay paused. Playing one card pauses another. Custom-PNG clips have controls outside the overlay, including seek, play/pause and sound, so an overlay cannot obscure the only controls.

Receipt-only/private device copies do not request unavailable full media. Available receipt thumbnails are labelled as limited copies; a receipt never masquerades as a playable clip. This component does not decide publication or trigger the sent ceremony.

### Presentation contract

The existing `frame` remains the chosen canonical ID. Prototype aliases map to production IDs: `boom` → `boomerang`, `botanical` → `botani`, `maroon` → `marun`, `paper` → `kertas`, `theme` → `themed`. The photo-frame alias mapping is restricted to visual media; a written wish's existing `maroon` paper tone remains `maroon`.

The only added memory field is optional `presentation`, serialized as nullable `presentation_json` in D1:

```js
{
  v: 1,
  baked: false,
  style: { ink: "#6B2119", accent: "#B98A3E", soft: "#E0C9A0", paper: "#FBF7F0" },
  identity: { names: "…", event: "…", date: "…" },
  // Only for an uncomposited custom frame:
  overlayVersion: "<timestamp>-<uuid>"
}
```

`shared/presentation.ts` validates bounded fields, exact keys, render version and colours. The server validates canonical visual frame IDs and checks that an overlay version belongs to this event's R2 prefix. A raw custom frame requires an existing version. No arbitrary asset URL is persisted. The API adapter, Firebase write adapter and browser demo preserve the snapshot. The existing whole-payload outbox already retains it through reload/retry; the client submission ID remains unchanged. Duplicate lookup still precedes snapshot validation and capacity checks, so a retry cannot replace the original snapshot or consume another free slot.

| Record | Explicit default |
| --- | --- |
| Old uploaded photo/strip without metadata | Already composited; do not apply another frame |
| Known raw sample photo (`sample: true`) | Render its declared canonical frame |
| Old clip without a frame | Unframed, never silently assign the current event default |
| New composed still | `baked: true`; no second frame |
| New raw clip | Chosen frame plus immutable style/identity snapshot |
| Historical custom frame without a retained version | Show original media and an honest unavailable-frame message |

Changing today's theme, frame list or names does not restyle new memories with snapshots. No existing memory is mass-rewritten. All enabled single frames remain available in their event order; the prototype's one-frame selector is not a product restriction. Clip compose now persists the selected frame and updates its caption/name/subtitles without re-encoding the original blob. Later capture/editor stages can use the same card and contract.

### Immutable custom PNGs and access

New API overlays use timestamp-plus-UUID keys. Replacement/removal retains earlier objects, including old numeric-version objects. A memory's `overlayVersion` resolves through `/media/:slug/:memoryId/frame`, which checks the exact event, ownership, public approval, privacy and guest expiry before serving the immutable object. The current public frame URL still stops resolving after replacement/removal. There is no public historical-version browsing endpoint.

Archived PNGs are removed by existing event retention boundaries: free events after access closes; paid events after the existing 30-day asset grace; deleted events after their existing grace. Cleanup handles archives even when the current frame pointer was removed. Memory deletion removes access through that memory immediately; shared immutable PNG objects remain until event cleanup because other memories/retries can reference them.

Demo PNGs use immutable versioned blobs in the existing device-local IndexedDB asset database, plus a current pointer. An old unversioned demo PNG is lazily archived without rewriting any memory or setting. Replacement/removal preserves historical blobs across reloads. Demo writes never use API overlay endpoints. Browser storage remains device-local and subject to browser/user clearing; this is not cross-device backup.

### Backend compatibility and migration

`api/migrations/0014_memory_presentation.sql` adds one nullable column with no row rewrites. It was applied **only to the isolated temporary test database**. The normal local database and customer databases were not migrated or modified. Apply this migration to a deliberately selected local database before testing new API submissions there; new writes reference the column. Existing records and omitted metadata remain supported after migration.

Firebase guest creates accept the bounded optional style/identity snapshot under their existing pending/text/all rules. No private-media extension or historical custom-PNG service was added to legacy Firebase: that adapter does not implement the API's overlay version service. The updated rules were not deployed and were not exercised against a Firebase emulator/live project. Do not infer that changing local rules updates the deployed service.

Original files, Story/reel generation and download formats are unchanged. CSS-framed clip playback is **not** framed-clip export. Both protected animation helpers remain active; marketing/guest envelope and postmark implementation files are unchanged. The postcard ceremony still follows a confirmed receipt, with no successful-send ceremony for queued/failed work.

## Validation

- **208 tests passed in 13 relevant suites**, including ten presentation/history tests: legacy defaults, aliases, enabled order, round trips, outbox reload/identity, changed duplicate payloads, private/owner/event ACL, public approval/hide/delete access, malformed snapshots/capacity, and archive cleanup/grace.
- **4 foundation compilation/font/isolation tests**, API typecheck, normal production build and API-enabled production build passed. The existing Firebase vendor-chunk size warning remains.
- **160 browser card states**: ten cards × 390/1440 px × BM/EN × normal/200% with A+ × normal/reduced motion. Checks cover wrapping, no material page overflow, original-language content, real posters and video/audio playback, baked stills, raw frames and unavailable historic frames.
- Shared manual viewer arrows/Escape/focus restoration and explicit boomerang playback versus reduced motion passed browser checks.
- Actual clip capture UI with Chromium's synthetic camera/microphone verified enabled frame order, caption/subtitle separation, selected frame, stable ID and outbox reload. Receipt-only private cards made no full-media request. An isolated browser demo verified old PNG migration, replacement/removal and historical bytes after reload, with no API writes.
- **Three journeys against a running isolated local Worker/D1/R2** verified real private clip acceptance followed by a deliberately simulated lost client response, reload/retry without duplicate capacity, retained PNG bytes after replacement/removal, owner/guest access and real clip streaming/playback. The successful run created one new synthetic memory in temporary storage, never customer data. Real console OTP was used, not a frontend bypass.
- **16 foundation browser states and five mocked/local receipt scenarios** passed. Protected marketing, covered/uncovered guest and postcard measurements matched all **36 groups** across four viewport/motion cases. As in the original baseline, non-painted zero-width border colours are normalized; legacy external fonts were blocked consistently.

The card matrix and capture receipt checks use isolated fixtures. The separate backend run exercises real local server/database/object-storage operations, with the lost response explicitly injected after server acceptance. The recorded WebM clips and audio contain a generated test pattern/tone, not guest content. These checks do not prove physical iOS/Android playback/recording, screen-reader behaviour, live Firebase rules, framed clip export or real production network-loss behaviour. No physical-device testing was performed.

## Local review and reproduction

- Current demo cards, using this browser's real demo data: http://127.0.0.1:5186/papan?memory-cards
- Guest wall/manual viewer: http://127.0.0.1:5186/demo/wall
- Screenshots, test recordings and results: http://127.0.0.1:5185/evidence/step-04/

The development-only card route adds no synthetic playable memories to production/demo data. It shows available approved demo content; the evidence gallery separately supplies all media-type fixtures. The normal preview still uses the existing backend on 8787. Integration used a separate proxy on 5187 and temporary Worker/D1/R2 on 8791 under `/private/tmp/warkah-step02-backend`.

```sh
npm --prefix api test -- test/memory-presentation.test.ts test/memories.test.ts test/overlay.test.ts test/frames.test.ts test/duplicates.test.ts test/api-store.test.ts test/outbox.test.ts test/free-plan.test.ts test/schema.test.ts test/couple-i18n.test.ts test/setup-progress.test.ts test/router-store.test.ts test/consent-record.test.ts
npm --prefix api run typecheck
npm run test:foundation
npm run build
npm run build:edge
```

With the Playwright/Chromium environment variables in `foundation.md`:

```sh
node scripts/check-memory-card.mjs
node scripts/check-memory-card-flows.mjs
npm run check:foundation
# Requires the separately configured temporary backend, never a customer backend:
node scripts/check-memory-card-backend.mjs
```

Next: **Step 5 — persistent four-mode capture**, using `prompts/05-capture.md`. It has not started. Reuse this card/snapshot contract while preserving enabled frame choice, immutable retry payloads and the existing receipt-driven ceremony.
