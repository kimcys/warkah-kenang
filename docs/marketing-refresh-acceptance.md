# Warkah marketing refresh — final local acceptance

14 November 2026. Scope: the four requested steps in [the marketing refresh plan](marketing-refresh-plan.md). No commit, push, merge, deployment, customer-data mutation or production-role change.

## Before and after

- Repeated gallery/venue explanations became one phone-and-screen showcase, preceded by three guest steps and followed by six format choices, couple controls/QR, real photography, two-plan pricing, FAQ and a final action.
- The original envelope remains the hero. Manual browsing, full captions, sender, arrows, swipe, keyboard and focus return work. Venue playback requires Play and stops offscreen, when hidden, during viewer use and on cleanup. Sample names/captions and illustrative screen changes do not claim actual publication.
- Step 4 adds restrained 280 ms, once-per-session section reveals and 180 ms user-triggered preview transitions using native browser animation. Nothing is initially hidden; unsupported animation/observer and reduced-motion paths retain usable content. Superseded work, observers, timers and animations are cancelled. No framework, animation runtime or new preference key was introduced.
- Preview space grows for long captions and is retained when switching to a smaller phone panel; resizing/text changes release the reservation. Format previews reserve space. Language changes restore the semantic reading section rather than a stale absolute scroll offset. Pricing CTAs align and badges remain in normal flow.
- Both real wedding packs retain their exact swapped manifest roles. The hero is Suit + Dress; the opposite editorial positions retain Baju Melayu + Dress. No source image or archive was deleted or regenerated in this step.
- Two populated local-demo collections preserve native submissions, comments/reactions, pack selection, originating retry identity and legacy data. Chinese/Indian contexts remain supported with explicit photography-pending notices and no Malay fallback. Demo preferences shared by `/demo` are described as shared.
- Current public sales are Percuma/RM0 and Warkah Premium/RM79, with RM99 as separately labelled reference metadata. New `penuh` sales/grants are rejected; trusted recorded orders, existing two-event entitlements, closed uploads, authentication/audit and per-file restrictions remain intact.
- The build excludes 34 obsolete marketing derivatives and six reference READMEs from output only. Approved photos, brand assets, fonts and licence files remain. Source/reference copies remain available locally.

## Validation

Final machine-readable results, representative reviewed screenshots and reproduction notes are in [Step 4 evidence](marketing-refresh/step-04/README.md). Full temporary outputs: `/private/tmp/warkah-marketing-refresh-04`.

| Required check | Final result |
| --- | --- |
| `npm --prefix api test` | 748 passed, 57 files |
| `npm --prefix api run typecheck` | Passed |
| `npm run test:foundation` | 4 passed |
| Photo manifest/hash and output-cleanup Node tests | 2 passed |
| `npm run build` | Passed |
| `npm run build:edge` | Passed; final `dist` is the API-target build |

Both builds retain Vite's existing large-chunk advisory, mainly for Firebase. It is not a failed build or a new performance guarantee.

Browser acceptance includes the complete 24-script existing fixture regression suite; 16 homepage configurations plus a 320 px smoke check; 32 demo layouts; 16 current pricing layouts; manual viewer/swipe/keyboard/Escape/focus; long captions; BM/EN; A+/200% CSS text; explicit playback; normal/reduced motion; teardown and language reading-position checks. Auth, owner/staff, historical package, camera/recorder and transport cases in that suite use isolated fixtures as identified by their reports.

The production-browser checks exercise actual built homepage/viewer, pricing, full legal pages and exclusion of development review routes. All 62 declared marketing/demo WebPs return image MIME types, contain WebP bytes and decode in Chromium. An intentionally missing `.webp` returns the SPA HTML fallback and is correctly rejected as an image: status 200 alone never passes the asset test.

The final output scan finds 119 files, no review archive, prototype runtime, test fixture, source-photo format, undeclared wedding derivative, README or EXIF/XMP photo metadata. Source asset policy is tested separately from output inspection. The exact byte count and file list are in the evidence; no ZIP/reference extraction was published.

### Protected animations

- Normal/reduced marketing, covered guest and uncovered guest references were captured before and after Step 4 at 390/1440 px. The 88 selector/case comparisons preserve envelope/Polaroid sizes, transforms, clipping, centre-relative positions, state sequences and helper timings. The outer marketing panel and its four children are translated upward by 1 px in each capture; those 20 absolute-origin differences are explicitly recorded, not represented as identical page geometry. Container dimensions and internal geometry remain unchanged. Guest/postcard measurements have no such differences.
- The real protected helpers remain active. The fixture submission regression passes 12 ceremony cases across photo, strip, wish, voice, video and boomerang, seven recovery/result journeys and 16 review layouts. Developing, Skip/reduced motion, stable identity and no successful ceremony for queued/failed/unpersisted outcomes remain covered. The sound check exercises real WebAudio scheduling with preference off/on/off; it does not prove audible speaker output.
- A separate **running isolated local Worker/D1/R2** check verifies an anonymous wish receives HTTP 201 before its single normal-motion stamp/drop, remains pending and excluded from public listing, and does not repeat completion after BM remount. It also verifies actual OTP/session, admin authorization, manual TEST ONLY RM0 activation/audit and rejection after the synthetic role is restored. This uses a guarded temporary database and fake email provider; no normal customer database, real funds or production roles are involved.

### Local profile

One 390 px, reduced-motion built-site Chromium run recorded a non-recent-input layout-shift sum of approximately **0.0452**, and **17–66 ms** from automation click start to the format panel's selected state. This measures local control response, not completed strip encoding, field Core Web Vitals or a Lighthouse score. External requests/fonts were blocked and local files were warm. Raw entries and conditions are retained; no conversion/performance score is claimed.

## Boundaries and deferred work

- No approved voice, video or boomerang sample recordings are available. Honest explanatory panels and real demo capture links remain; no fake playable samples or microphone/camera prompt on marketing.
- Chinese/Indian sample photography awaits future supplied customer images. Supported product contexts remain available; no cultural portrait substitutions or invented testimonials/counts/activity.
- Desktop Chromium fixture/synthetic-camera checks do not certify physical iOS/Android camera, microphone, audio routing, encoding or download behaviour. Venue/projector, printer/QR physical scan, audible sound and screen-reader certification remain manual checks. CSS 200% text is not full browser zoom testing.
- Live Firebase/Google sign-in, real email inbox delivery, WhatsApp sending, bank/payment-provider settlement and production cleanup jobs were not exercised. Firebase Studio browser checks use adapter/permission fixtures; API regressions use isolated SQL/Worker state. Backend acceptance uses the separately guarded local instance on 8791 via 5187; the normal local 8787 database's previously missing migration was not silently applied.
- The planned general-event host/programme schema, durable cross-device drafts and matching framed MP4/WebM export remain outside this refresh. Existing Story/reel, originals, media limits, privacy, recovery, QR and download controls remain.
- API `penuh` new-sales guards are enforced server-side. Legacy Studio availability checks retain existing trusted Firebase administrator boundaries; this local refresh does not deploy new Firestore rules or constrain out-of-app administrators.

All four requested marketing steps are complete locally within those verification boundaries. There is no automatic next implementation step. Optional recordings, future cultural photography and physical/live-service acceptance are explicit follow-up work.

## Local previews

- [Homepage](http://127.0.0.1:5180/) · [Guest-phone showcase](http://127.0.0.1:5180/#wall) · [Venue showcase](http://127.0.0.1:5180/#tv) · [Six formats](http://127.0.0.1:5180/#formats).
- [Pricing](http://127.0.0.1:5180/harga) · [Built production preview](http://127.0.0.1:5188/).
- [Suit demo](http://127.0.0.1:5180/demo?event=suit-dress&welcome) · [Baju Melayu demo](http://127.0.0.1:5180/demo?event=baju-melayu-dress&welcome).
- [Chinese context](http://127.0.0.1:5180/demo?event=chinese&welcome) · [Indian context](http://127.0.0.1:5180/demo?event=indian&welcome).
- [Account](http://127.0.0.1:5180/app) · [Staff](http://127.0.0.1:5180/app/admin) · [Studio](http://127.0.0.1:5180/studio) preserve real authorization; links do not inject fixture access.
