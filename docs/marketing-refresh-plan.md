# Warkah marketing refresh — detailed implementation plan

Date: 14 November 2026. Status: **planning only; no application or pricing changes made by this document**.

This plan follows the inspected implementation and phone/desktop marketing captures. It covers the homepage, pricing, marketing demo entry and the buying surfaces affected by the new package decision. It does not reopen the entire guest/owner redesign. Keep all implementation local unless deployment is separately requested.

## 1. Direction and fixed decisions

- Keep Warkah's cream-white, maroon and restrained gold, existing typography, real wedding photography and Polaroid identity.
- Preserve the original marketing envelope opening and covered/no-cover guest openings. Preserve the receipt-driven postcard flip → DIHANTAR → Peti kenangan and photo/strip developing. Read `redesign-implementation/animation-contract.md` before implementation.
- Keep both real photo packs. Preserve the owner's exact requested swap: Suit + Dress in former Baju Melayu slots; Baju Melayu + Dress in former Suit slots. The hero remains Suit + Dress. Do not convert all slots to one event again.
- Present two public plans: **Percuma** and **Warkah Premium**. Premium payable price is **RM79**, with **RM99** as the separately configured standard/reference price.
- Retire Dua Majlis from new sales while preserving existing purchases, orders and events.
- Proposed unchanged entitlement defaults: one event per currently sold plan; free has three total memories and three days after the event; Premium has no package memory cap and fourteen days after the event. Both include all currently supported features. Removing a package does not imply unlimited events.
- Demo remains a separate no-registration experience with device-local submissions, reactions and comments. It is not a third plan or an entitlement granted to a free event.
- Chinese and Indian weddings remain included through the actual supported event naming/guest features. Their sample photography is pending, not their ability to use Warkah. Do not imply unbuilt cultural templates, translations or rituals are automated features.
- Preserve Vite/vanilla JavaScript, existing DOM helpers, scoped Tailwind, routing, adapters and real authentication/payment behavior. No new UI framework or animation runtime is needed.

## 2. Findings this plan addresses

| Finding | Evidence | Planned resolution |
| --- | --- | --- |
| Gallery and TV explanations repeat | `home-v2.js` mounts `marketingExperience`, another gallery and another venue illustration | One primary phone/TV showcase, with selected useful interactions absorbed from the other blocks |
| Two similar cards fail to explain two experiences | `marketing-experience.js` mounts full shared cards in equal columns | Recognisable phone versus real 16:9 screen presentation |
| Excessive mobile length | Captured section height approximately 2,327 px at 390 px width; full homepage approximately 13,836 px | Mobile tabs and one active demo stage; reduce duplicated sections, not readable text size |
| Weak reading hierarchy | Long caption, metadata and many controls visible together | Short initial memory, full text in viewer; primary controls visible, secondary controls disclosed |
| Poor venue contrast | Dark card text on dark screen background | Explicit foreground/surface pairs for every dark stage; verify all labels/captions |
| Inconsistent-looking controls | Current arrows/buttons/selects render plainly beside polished hero | Consistent scoped button/input typography, padding, focus and active states; check style collisions |
| Navigation misses the inserted section | Current section tracker still follows older gallery/TV sections | Align navigation, anchors and active section tracking with the final page structure |
| New pricing cannot be achieved by hiding a card | Public list and API offers derive from all package definitions | Central sales availability and compatible history handling |
| Current demo packs are unreliable | Seed uses `variant`, store filters `demoVariant`; Suit pack inherits nonexistent `decor/venue/reception` filenames | Explicit per-pack asset manifests and one canonical variant contract with legacy-safe loading |

These are observed code/layout findings. This plan does not claim a measured conversion uplift or customer research result.

## 3. Visual foundation

Use the existing shared tokens and font files. Retain the display serif for emotional headlines and Plus Jakarta for interface/body text. Keep Jost where original animations/canvas exports still use it; do not change guest export typography globally.

| Element | Proposed treatment |
| --- | --- |
| Page | Cream-white `#FBF7F0`; whitespace defines most sections |
| Primary action | Maroon `#6B2119`, readable cream/white label |
| Gold `#B98A3E` | Small rules, selected detail, restrained emphasis; not long body text |
| Content width | Existing approximately 1,160 px desktop container; consistent phone gutters around 20 px |
| Section spacing | Usually 64–96 px desktop / 48–64 px phone; allow content and large text to expand |
| Body text | Approximately 16–18 px, comfortable line height, paragraphs kept to a readable measure |
| Device chrome | One restrained phone frame and one wide screen frame; avoid nested decorative cards |
| Controls | Consistent minimum 44 px target, visible keyboard focus, readable wrapping labels |
| Borders/shadows | Thin quiet dividers and occasional Polaroid depth; avoid a border around every paragraph |

Homepage headings should use an outcome, followed by one supporting sentence. Avoid several equally strong headlines inside one section. Keep full text available at large sizes; do not force fixed heights that crop controls or captions.

## 4. Proposed homepage, in order

| Order | Section and question answered | Content and interaction |
| --- | --- | --- |
| 1 | Envelope hero: what is Warkah? | Existing envelope opening into Suit + Dress photograph. One benefit statement; Create free event primary, Try demo secondary. A small no-app/no-guest-account reassurance. Pricing is a quiet link. |
| 2 | Three steps: how do guests use it? | Imbas → Hantar → Kenang bersama. Reuse the illustrated phone only where it helps; avoid another lengthy full-screen tutorial. |
| 3 | Main product showcase: where do memories appear? | One phone gallery + venue screen section, specified below. Absorb the useful hanging-photo/arrival concepts here. |
| 4 | Six formats: what can I send? | Compact selector for Foto, Jalur gambar, Boomerang, Video, Ucapan and Nota suara. One stable preview area. |
| 5 | Couple controls: can I manage my event? | Three concise benefits: review before display, share QR/link, download memories. One small real UI preview or illustration, with QR detail optional. |
| 6 | Real moments: does this fit my wedding? | A curated editorial photo composition from both real events. Clear event/context labels; no invented testimonial or customer count. Inclusive wedding wording, with current-photo context stated once. |
| 7 | Two plans: what will it cost? | Percuma / Warkah Premium comparison, with memory allowance and access period prominent. One-time payment. |
| 8 | FAQ and final action: what remains uncertain? | Five or six useful FAQs, then one final Create free event / Try demo action pair and the legal/support footer. |

Do not retain the current full gallery and full TV demonstrations as extra sections after the new showcase. Preserve useful behavior by moving it, and update anchor destinations. Existing `#wall` / `#tv` links should resolve to the relevant showcase state rather than becoming dead links. Native scrolling and browser Back should remain predictable; do not hijack wheel/touch scrolling.

### Proposed key copy

| Purpose | Bahasa Malaysia | English |
| --- | --- | --- |
| Hero heading | Setiap majlis, kenangan yang bermakna. | Every celebration, memories that matter. |
| Hero support | Tetamu imbas QR dan kongsi gambar, video, ucapan atau nota suara. Semua kenangan majlis anda, di satu tempat. | Guests scan a QR code and share photos, videos, wishes or voice notes. Your wedding memories, together in one place. |
| Main action | Cipta majlis percuma | Create a free event |
| Demo action | Cuba demo | Try the demo |
| Showcase eyebrow | Dari telefon tetamu ke skrin majlis | From guests' phones to your venue screen |
| Showcase heading | Hantar dari telefon. Kenang bersama. | Share from your phone. Relive it together. |
| Gallery support | Leret gambar, baca kapsyen dan kongsi reaksi. | Browse photos, read captions and share reactions. |
| Screen support | Mainkan kenangan pada TV atau projektor majlis anda. | Play memories on your venue's TV or projector. |
| Pricing heading | Mulakan percuma. Simpan lebih banyak kenangan dengan Premium. | Start free. Keep more memories with Premium. |
| Demo note | Kiriman, reaksi dan komen demo kekal dalam pelayar pada peranti ini sahaja. | Demo submissions, reactions and comments stay in this browser on this device. |

Marketing sample names/captions are illustrative; do not imply they are real guest testimonials. Do not translate a real guest's native caption when the interface language changes.

## 5. Replace the criticised section with one phone-and-screen showcase

### Desktop

- Use an editorial composition: smaller phone at the left and a larger 16:9 venue screen at the right. Do not give both devices identical portrait boxes.
- Keep the heading and explanation above the stage, aligned consistently with the rest of the page.
- Phone preview: photo with its frame, sender and one readable short caption. Manual previous/next, position counter and an Open memory action.
- Screen preview: a photo or compact arrangement with a caption designed for the dark surface. Label it a venue preview. Play/Pause remains visible.
- One discreet sample label and one full-demo link. Device-only wording belongs next to that link, not repeated above every card.
- A clearly labelled local action, if included, should be BM/EN as `Lihat pada skrin` / `Show on screen`. It can demonstrate the same selected sample reaching the screen. It must not claim a network submission or real guest publication.

### Phone

- Show two keyboard-accessible tabs: **Telefon tetamu / Skrin majlis** and **Guest phone / Venue screen**.
- Display one active panel at a time. Retain each panel's selection, reading position, playback choice and settings when switching.
- Keep approximate stage dimensions stable for ordinary short captions to prevent abrupt page movement. Allow height to grow for large text and open full captions; do not clip to a marketing height target.
- Stop venue playback while its panel is hidden, and require an intentional resume when appropriate. Gallery remains manual.
- Controls stay in the panel they affect. Do not put the screen's timing controls below a phone card.

### Interaction and content rules

1. Use shared memory presentation/metadata and viewer logic, with a marketing-specific compact composition. Do not change the real guest wall to make marketing fit.
2. Show a short, complete caption initially. For long sample content, use an explicitly labelled excerpt and Open full memory; the viewer retains the full text. No nested tiny caption scroll box on the landing page.
3. Sender and caption appear once in each active surface. Image alt text describes the photo briefly instead of repeating an entire caption.
4. Keep the full viewer's arrows, counter, swipe, keyboard, Escape and focus return.
5. Venue settings live under **Pilihan paparan / Display options**, with the three real layout IDs and 5/7/10/15-second options. Changing them affects only the local illustration.
6. Make switching layouts visibly meaningful: one image, photo-table arrangement, gallery grid. If using an illustrative simplification, label it accurately and do not claim pixel parity with the actual venue screen.
7. Autoplay starts only after Play. Pause/Resume, out-of-view and hidden-tab behavior are explicit. No automatic audio.
8. No fake active-event totals, participant counters or incoming customer activity. Sample arrivals must be recognisably illustrative.

## 6. Compact six-format explorer

Use a single selector, not six large repeated sections. On phones, allow two rows of readable controls rather than hiding essential format names in horizontal overflow. Preserve selection while changing language.

| Format | Canonical ID | Initial content | Honest fallback |
| --- | --- | --- | --- |
| Foto / Photo | `photo` | Supplied photo, selected frame, caption | None needed; real stills are available |
| Jalur gambar / Photo strip | `strip` | Real supplied shots composed with existing strip geometry | Do not use a drawn strip that contradicts real layouts |
| Boomerang | `boomerang` | Approved real boomerang if supplied | Explain the format and link to record in the demo; no false Play button |
| Video | `video` | Approved playable clip with a real poster | Still illustration clearly labelled as such, plus Try in demo |
| Ucapan / Written wish | `message` | Authored, labelled wish postcard | Keep real message limits and manual reading |
| Nota suara / Voice note | `voice` | Approved real voice file | No animated waveform pretending to be a recording |

Use canonical frame/paper IDs and `stripGeometry`, including current count/layout support. A photo strip is one memory. Do not auto-request camera/microphone permissions from the marketing page. Real capture remains in the existing demo route.

## 7. Couple controls, QR and genuine photography

- Show **Semak sebelum dipaparkan / Review before display**, **Kongsi QR / Share your QR**, and **Muat turun kenangan / Download memories** as three concise, actionable benefits.
- Reuse a real generated QR pointing to the actual demo URL. A scan should open the populated selected demo; changing the display styling cannot change the destination silently.
- Keep the full QR designer and approval controls in their actual screens. The homepage should explain their value, not reproduce an admin settings panel.
- Choose approximately four to six photos for the editorial story, while other approved photos remain available in the demo. Keep clear focal points and deliberate phone crops.
- Preserve the exact swapped pack mapping recorded in `scripts/marketing-photos.py` and `test/marketing-photos.test.mjs`. If a slot is replaced by a new component, document its corresponding pack before removing the old slot.
- Keep responsive WebPs, explicit dimensions, concise translated alt text and local serving. Hero imagery is eager/high priority; below-fold samples are lazy. Do not load all 24 original-sized images on initial arrival.
- A truthful single statement can explain that the current photographs show two celebrations from the same Malay couple. Chinese/Indian wedding examples can be text-only until approved images exist.

## 8. Two-plan pricing and buying contract

### Public comparison

| Fact | Percuma | Warkah Premium |
| --- | --- | --- |
| Payable amount | RM0 | RM79 once |
| Standard/reference price | Not applicable | RM99, struck through and clearly separate from payable price |
| Event allowance | 1 | 1 |
| Supported features | All current features | All current features |
| Total memories per event | 3 across all memory types | No package memory cap |
| Access after event date | 3 days | 14 days |
| Typical next action | Cipta majlis percuma | Mula percuma, naik taraf kemudian |

The homepage can use two spacious cards. Lead with the allowance/access differences; list shared features once. Detailed comparison can expand on the pricing page. State one-time payment and the actual manual activation process. All prices, labels and limits must come from the shared definitions/API offers.

Keep current per-file/media validation, 15-second video and 60-second voice limits. “No package memory cap” must not imply unlimited individual file sizes, unlimited events or permanent storage.

### Central model and compatibility

1. Retain internal IDs `preview`, `foto`, `penuh`. Rename current public labels to Percuma and Warkah Premium while preserving historical identification where needed.
2. Add explicit currently-sold/available-for-new-purchase metadata or a centralized sellable-package list. Keep `penuh` recognised for stored events, orders, SKUs and entitlements.
3. Keep Premium's payable `priceSen` at `7900`. Introduce separate `compareAtPriceSen` / `regularPriceSen` at `9900`. Never repurpose the existing API `listPriceSen`, which currently means the actual package price used in upgrade calculations.
4. Display RM99 → RM79 and optionally “Jimat RM20 / Save RM20”. Do not invent a promotion deadline, countdown or claim that previous customers paid RM99. RM99 is the owner's new standard-price direction.
5. Remove Dua Majlis from new public sales, owner offers and staff new-activation targets. Enforce the same rule on direct API requests; hiding the card is insufficient.
6. Existing `penuh` purchases retain their actual two-event entitlement, dates and memories. Do not downgrade, delete a second event or invite them to repurchase a lower plan.
7. Previously issued orders need an explicit compatibility branch: preserve valid recorded package/amount and existing expiry behavior; allow trusted historical fulfillment without permitting arbitrary new retired-package purchases. Do not silently cancel a still-valid pending order because sales availability changed.
8. Preserve existing refund/payment status, idempotency, audit, ownership and higher-package validation. An activation does not restore deleted/purged files or reopen a manually closed upload switch.
9. Apply the change to API-backed buying first. Review legacy Firebase Studio separately: retain real old packages/custom access days, avoid an unenforced free Firebase product, and validate any change to new Studio package choices against actual legacy entitlement behavior.

### Copy and navigation changes across the product

- Homepage and `/harga`: remove “Satu majlis atau dua majlis?”, event-count selectors, RM149 sales card and repeated paid-feature lists.
- FAQs: remove RM70 upgrade examples and replace with free → Premium at the actual offer amount.
- Account/upgrade: show one eligible paid offer, or honest current Premium/legacy ownership. Preserve safe sign-in return and selected event.
- WhatsApp: preserve the exact helper-generated event/wedding identity and actual offer amount; update the display name. Continue showing/copying the same text encoded in the real link.
- Staff: offer only currently sold targets for new grants, keep actual amount/note confirmation, authoritative response and actor audit.
- Payment result: status remains authoritative; no automatic activation or synthetic successful checkout.
- Terms and all BM/EN package copy: reflect new sales accurately and distinguish historical purchases. Preserve full privacy/legal content rather than replacing it with a short marketing summary.

## 9. Demo readiness and cultural examples

Fix the existing demo issues before using it as the primary marketing proof:

- Replace the reused filename array with two explicit photo manifests. Suit + Dress has `details`, `outdoor-1`, `outdoor-2` and additional couple photos; it does not contain the Baju pack's `decor`, `venue-*`, `reception-*` files.
- Use one canonical variant property for seeding, reads and new submissions. Currently seeds use `variant` while filtering expects `demoVariant`.
- Define compatibility for already stored version-2 samples without deleting reactions/comments or resetting IndexedDB. Stable sample IDs and idempotent initialization are required. Avoid blindly adding a second duplicate sample set under new IDs.
- Preserve existing user submissions. New submissions must keep their selected variant through confirmation/retry; unassigned legacy records should use an explicit default/legacy grouping rather than appearing as another culture's event.
- Snapshot the selected variant for submission/retry; do not read a later changed selector value into an earlier in-flight submission. Keep setup-test identity and stable retry IDs.
- Preserve variant across landing → gallery → create → result → venue preview, direct links, language changes and refresh. The selector must not mix media, receipts or unfinished drafts between packs.
- These remain local demo contexts, not newly created real server events. State accurately which preferences are shared across `/demo`; do not claim independent server accounts or audience visibility.
- Chinese/Indian selectors should say **sample photos pending** and offer the real supported capture experience, or a clearly described text example. Do not show Malay cover fallback under their label. A missing customer-photo collection does not mean the product itself is unavailable.
- No demo adapter calls a real event's API or writes to Firebase. No seeds count as the couple's readiness test.

## 10. Motion and interaction specification

| Motion / interaction | Trigger | Scope and acceptance |
| --- | --- | --- |
| Signature envelope | Existing tap/drag/keyboard/auto-start behavior | Preserve original seal/flap/card/photo choreography, skip and reduced-motion path; no geometry reset |
| Guest postcard / stamp / drop | Confirmed real backend or successful local-demo persistence receipt | Preserve existing helper, once-only completion and developing. Queued/failed/unpersisted work gets no success ceremony |
| Section reveal | First meaningful viewport entry | Restrained opacity/short movement, approximately 180–350 ms; no repeated bouncing or text-by-text waiting |
| Format switch | Explicit selector action | Keep dimensions and controls predictable; brief transition; cancel late media/render callbacks |
| Gallery → screen illustration | Explicit Show on screen action, if included | Clearly a local sample; no receipt, storage write or claim that a real guest submission was published |
| Venue playback | Explicit Play/Resume | Visible Pause; stop while hidden/offscreen; readable timing; no automatic sound |
| Photo hover | Pointer hover/focus where useful | Small lift only; equivalent click action and no hover-only information on touch |
| Background activity/ticker | Optional, subordinate | Prefer static reassurance; remove fake customer feed. Any retained looping illustration has Pause and stops offscreen |

Reduced motion keeps all information/actions accessible without travel/rotation sequences. Use the current motion and sound preferences, not new competing storage keys. A prerecorded clip of an actual demo submission can show the ceremony; do not call the real successful-send helper from a marketing-only illustrative button.

## 11. Asset checklist and fallback plan

The 24 supplied photos are sufficient. Do not block implementation on new photography or generate substitute people.

| Priority | Asset | Suggested source/format | Use / fallback |
| --- | --- | --- | --- |
| Available | Both real wedding photo packs | Existing WebPs plus responsive marketing crops | Hero, gallery, Polaroids, QR and editorial section |
| Available | Strip preview | Compose real supplied photos using existing geometry | Interactive format explorer; no new source asset required |
| High-value optional | Guest-flow recording | 10–15 s portrait screen recording, ideally 1080×1920, after a confirmed demo receipt | Shows capture/caption/stamp/drop. Without it use the real interactive demo entry |
| High-value optional | Venue recording | 8–12 s landscape, ideally 1920×1080, real screen preview with readable captions | Explicit-play venue proof; existing local illustration works without it |
| Optional | Real boomerang | Short approved clip in a supported format | Playable format example; otherwise record in demo |
| Optional | Voice wish | Approved 10–20 s M4A/MP3/WebM with permission and optional transcript | Real voice preview; otherwise a truthful record-in-demo entry |
| Optional | Strip editing recording | 5–8 s showing count/layout/paper changes | Explains customization; can be captured from isolated demo data |
| Later | Customer quote | Genuine short quote with permission/attribution | Proof section; omit until available |
| Later | Chinese/Indian wedding media | Suitable approved customer packs | Add to sample catalog later without changing product availability |

Recordings should avoid visible OTPs/account information. Voice/video never autoplay with sound. Posters must come from the actual clip. Caption/transcript text is separate from the photo's optional caption.

## 12. Implementation sequence and review gates

| Phase | Concrete deliverable | Primary files / dependencies | Completion gate |
| --- | --- | --- | --- |
| A — baseline and contract | Save current image mapping, protected-animation references, sales/legacy behavior and final BM/EN facts | `home-v2.js`, `marketing-experience.js`, `shared/packages.ts`, existing browser/API tests | Final scope fixed; no accidental package/data migration; asset list and old routes recorded |
| B — demo and asset readiness | Correct both pack manifests, variant handling, local samples, culture empty states and reliable demo links | `demo-samples.js`, `store.js`, `events.js`, demo entry/navigation; `site-photos.js/json`, `marketing-photos.py` | All referenced images decode; no cross-pack leakage; existing submissions/interactions survive reload; no duplicate seeding |
| C — homepage composition | Hero/three steps/single showcase/six formats/couple controls/editorial proof/FAQ/CTA | `home-v2.js`, `marketing-experience.js`, `marketing.css`, shared viewer/card adapters and BM/EN marketing copy | Phone + desktop review; duplicate blocks removed; manual versus automatic behavior unmistakable; full captions accessible |
| D — two-plan domain and selling rules | Percuma + Premium, RM79 payable/RM99 reference, retired new `penuh` sales with historical compatibility | `shared/packages.ts`, API `billing.ts`, `manual.ts`, admin routes; pricing/billing/staff adapters | Direct/API/UI sales agree; legacy customers/orders still work; exact payable amount correct |
| E — pricing and buying presentation | Two-card `/harga`, shared facts, FAQ/terms, upgrade/WhatsApp/staff consistency | `marketing.js`, `pricing.js`, `billing-view.js`, `billing.js`, `staff.js`, `legal-content.js`, translations | No new-sale Dua Majlis/RM149/RM70 claims; actual sessions/offers/results retained; historical labels remain accurate |
| F — motion polish and final acceptance | Polished transitions, optional real media, accessible controls and evidence report | Motion helpers/marketing styles, relevant regression scripts | All required checks below pass; remaining hardware/service limits documented |

Phases B/C and D/E can be developed in isolated work areas in parallel after A; final integration follows both. Keep each phase reviewable. Do not hide old pricing in public UI while the API still exposes retired offers, or expose a new advertised benefit before its underlying behavior works.

## 13. Acceptance checklist

### Layout and interactions

- Test 390 px and 1440 px, plus a narrow 320 px smoke check. Test BM/EN, A+, 200% text, long names/captions and reduced motion. Avoid horizontal page overflow.
- One primary gallery/venue explanation. Navigation anchors reach the correct surface; no legacy links point to removed elements.
- Phone tabs, format selectors, arrows, explicit playback, disclosure and full viewer work by keyboard and touch. Escape returns focus. Visible focus is never obscured by sticky header/CTA.
- Dark-screen captions, controls and sample labels remain readable. Buttons do not look like unstyled browser defaults.
- Render short and long captions once per active surface, with a reliable full-text route and no tiny nested text scroll box.
- Actual WebPs load without a backend photo proxy; both real photo packs remain in their requested swapped roles.
- New demo initialization is repeatable and preserves old submissions/comments/reactions. Both populated contexts have correct media and identity; Chinese/Indian contexts do not borrow Malay imagery.

### Pricing and entitlement tests

- New free → Premium offer is RM79. RM99 is display metadata only; exact payment/WhatsApp amount remains RM79.
- Both public plans keep the stated supported features and 1-event allowance. Free capacity includes all three total memories, including pending/private/hidden states according to current rules.
- Retired new purchases/grants fail through direct API requests as well as the UI. Existing `penuh` entitlements and two events remain usable.
- Recorded old order amounts/SKUs decode and fulfill through trusted historical flows; ordinary expiry/refund/retry rules continue. No migration silently changes purchased entitlements.
- Existing Premium/legacy accounts see correct current status and eligible offers; no duplicate payment or repurchase prompt for a lower plan.
- Staff auth/audit, manual amount/note confirmation, idempotency, safe OTP return, actual payment status and closed/purged-event behavior remain intact.

### Motion, performance and verification boundaries

- Compare normal/reduced marketing, covered/uncovered guest envelopes and six-type postcard ceremonies against the protected contract. Include Skip, sound preference, language remount and queued/failed outcomes.
- Marketing starts with no camera/microphone permission request, no auto audio, no seeded real events and no fabricated activity or successful-send receipt.
- Images have dimensions/responsive delivery; avoid loading hidden videos, all photo packs or both inactive mobile stages eagerly. Profile actual layout shift and interaction performance rather than claiming a score before measurement.
- Run meaningful affected package/pricing/billing/admin/legal/demo/marketing tests, API typecheck and `npm run build:edge`; run standard build too when shared adapters/legacy support change. Relevant current scripts include `check-marketing`, `check-marketing-states`, `check-marketing-photos` and the protected-animation/submission regression cases.
- Browser checks must distinguish real local assets, mocked API responses and actual isolated-backend behavior. Use isolated test events for buying/activation. Do not touch customer data.
- Physical iOS/Android camera/audio/export, real Google/Firebase/mail/WhatsApp/payment and venue/printer hardware remain separate checks unless actually exercised. Do not label desktop synthetic media tests as device certification.

## 14. Deliverables at implementation completion

1. Revised responsive homepage and `/harga`, with coherent sign-in/upgrade/staff/legal messaging where affected.
2. One polished phone/venue showcase and compact six-format explorer.
3. Reliable two-pack local demo, with honest cultural/media fallbacks.
4. Central two-plan selling contract and tested historical package/order compatibility.
5. Preserved signature animations, consistent motion controls and current swapped real photography.
6. Updated focused tests, before/after screenshots, exact validation results, limitations and working local links.

Do not treat implementation as complete because a build passes or because the new pricing cards look correct. Complete the underlying selling rules and demo behavior, and retain the documented real-device/service limitations. This planning document authorizes no commit, push, merge or deployment.
