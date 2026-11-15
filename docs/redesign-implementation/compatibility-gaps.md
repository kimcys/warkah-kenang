# Compatibility and precedence checklist

Use these resolutions during implementation. They are findings from the current repository and archive, not changes already made to the app.

| Priority | Gap | Required treatment |
| --- | --- | --- |
| Mandatory | Guest redesign omits stamped postcard/Peti kenangan | Reuse existing receipt-driven helper and developing effect for all memory types |
| Mandatory | New envelope differs from the user's preferred original | Preserve original marketing, cover guest and no-cover guest sequences; adapt surrounding layout |
| P0 | Guest prototype reverses `all`/`off` approval meaning and omits `text` | Map real `off`/`text`/`all` and existing backend semantics; never copy fixture values |
| P0 | Prototype announces local saving or “not sent” without real persistence/receipt knowledge | Branch on actual outbox persistence, receipt and uncertainty; preserve retry identity |
| P0 | Private checkbox shown as universal existing functionality | API voice/video supported; Firebase does not persist/enforce private. Gate by proven capability; no privacy-by-CSS |
| P0 | Old framed image receives new wrapper | Legacy composited/raw-source adapter; no double frame or duplicate identity text |
| P0 | Historical custom PNG URL can disappear on replacement | Retain immutable versions or equivalent strategy before promising history parity |
| P0 | New design's strings/IDs differ from persisted IDs | `boom`→`boomerang`, `botanical`→`botani`, `maroon`→`marun`, plus canonical style/layout tables |
| P1 | Handoff CommonJS `.js` in an ESM app | Adapt config/export syntax; validate Tailwind 3.4 compilation |
| P1 | Global reset/typography affects existing motion/prints | Scoped/prefixed styles and intentional reset migration, with normal-motion animation comparison |
| P1 | Old management-only scope and guest exclusion remain in early boards | Latest user request and Stages 7–11 supersede those notes |
| P1 | Stage 2 and Stage 4 sign-in differ | Use Stage 4 visual with existing real OTP/session handlers |
| P1 | Prototype page routes do not match real routes | Use `dashboard-navigation.js` and current router; resolve placeholders, no invented aliases |
| P1 | Five-photo vertical strip and smaller timer list are examples | Keep exact `STRIP_LAYOUTS` and current timer/Group choices |
| P1 | Prototype full-frame single setting can hide guest frame options | Retain all owner-enabled frames/order and per-memory selection |
| P1 | Settings autosave differs from current explicit editors | Deliberate change with serialized event-scoped writes, saved/attempted status and retry |
| P1 | Setup “ticks” bypass actual proof | Keep fingerprint/receipt/QR saved-and-scanned/TV-started checks and device-only persistence |
| P1 | “Yours” prototype can replay private sample assets after receipt | Use real local metadata/blob availability; never use public media access to bypass private/pending restrictions |
| P1 | Studio edit link is enabled in prototype | Existing link is disabled after creation; preserve it |
| P1 | Studio free package and optional full names exceed current form | Keep current validators/options; Firebase cap enforcement would need separate implementation |
| P1 | Staff name/pasted-message search and event status/count fields are illustrative | Query authorized real data or implement a narrow tested read-only extension; show unknown where unavailable |
| P1 | “All staff actions audited” is overstated for Studio | Distinguish signed-in identity from actual actor history; activation records are not universal Studio audit |
| P1 | API code and legacy hashtag lookup differ | Use API code lookup correctly; do not promise universal hashtag lookup |
| P1 | QR specimen is decorative; PNG wording ambiguous | Real QR; existing PNG is QR-only, full sheet through print/PDF |
| P1 | Sample OTP/payment/receipt logic simulates success | Real handlers only; receipt/order response is authority |
| P2 | Caption paging alters venue dwell time | Preserve saved settings, test paging/duration explicitly; retain muted clips and all layouts |
| P2 | Framed-clip download absent/unimplemented | Keep originals/Story/reel; frame on page does not imply matching downloaded clip |
| P2 | Empty-video claim predates included synthetic media | Review and label approved playable samples honestly; test tone is not guest speech |
| P2 | Some BM strings are literal, e.g. timer “Mati” | Use the app's plain BM phrasing and translation catalogue; review native-script samples |
| Later | Programme moments, generic host schema, durable draft sync | Keep annotated as future scope; do not invent persistence/entitlements during redesign |

Protected animations are acceptance criteria, not optional polish. A stage is incomplete if they are lost by a CSS reset, a replacement landing hero or a redesigned result panel.
