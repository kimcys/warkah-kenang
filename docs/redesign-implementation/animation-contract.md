# Protected Warkah animations

These requirements come directly from the owner and take precedence over missing or simplified animation in the redesign ZIP. A visual migration is incomplete if any normal-motion path below is removed or reduced to a generic fade, spinner, static card or success toast.

## Marketing landing

Preserve the current opening in `src/screens/home-v2.js`, including its live DOM/CSS sequence in `src/style.css`: tap/drag or keyboard activation of the seal, seal splitting, flap opening, card rising and photo expanding into the hero. The existing marketing sequence steps are at approximately 0, 420, 950, 1500 and 2300ms; current code can auto-start after 2600ms. Retain the current experience rather than replacing it with the prototype's shorter flap/card interaction. New page geometry may require target-rectangle adaptation; sequence identity, tactile character and skip behaviour must survive.

## Guest landing

Preserve both existing paths:

- With a cover: `src/lib/hero-open.js` and `.ho*` styles, called from `src/screens/landing.js`. Seal breaks → flap opens → photo card rises → photo expands into the actual hero rectangle. `OPEN_STEPS` ends at 2420ms. Keep skip, keyboard seal activation, sound preference and once-per-visit behaviour.
- Without a cover: `src/lib/envelope.js` and `.env*` styles. The text letter opens from the envelope through the existing `open` sequence. Do not make a cover image mandatory to keep the animation.

The guest prototype has an envelope but it is not a replacement specification for the existing sequence. Preserve the original implementation, adapting the new header/body around it. Complete cleanup must cancel abandoned timers/listeners so leaving or switching events cannot finish an old animation over the new page.

## Submission: all memory types

Preserve `src/lib/postmark-send.js`, its `SEND_STEPS`, `SEND_MS`, and `.ps*` styles, integrated with receipt handling in `src/screens/create.js`.

The existing sequence is:

1. A framed photo/strip front turns edge-on and the memory-box slot rises.
2. At 260ms, the postcard back appears, with recipient/sender and appropriate content.
3. At 700ms, the dated **DIHANTAR** postmark lands, with the optional stamp sound.
4. At 1350ms, the card starts dropping into **Peti kenangan**.
5. The sequence completes at 1900ms; its overlay fades away.

Photos and strips subsequently have the existing 2800ms developing effect (`.ty-print.developing`, `.dev`, `.warm`). Wishes use a postcard with a short excerpt; voice, video and boomerang use their type-appropriate card. It is acceptable to improve a type label or make the moving preview match the shared memory card, while preserving the ceremony itself.

The redesign's Stage 9/10 result screens omit this sequence. It must be restored, even if it means adding an interaction not drawn on the new board.

## Truthful trigger

Uploading and rendering are not receipts. Keep the receipt-driven integration:

- Show preparing/uploading status while work is in progress.
- Run the sent ceremony once after a confirmed received outcome. For demo, this is a local persistence receipt, with explicit device-only messaging.
- Pending, published and private receipts retain their actual visibility descriptions; the stamp means received, not public.
- A rejected/closed receipt must retain its precise state; receipt handling must not turn it into a publication claim.
- Queued, failed, expired-retry and storage-failure outcomes must not receive a successful-send ceremony.
- Duplicate receipt/retry callbacks must not cause repeated ceremonies for the same completed attempt.
- A queued owner setup test does not complete readiness.

## Accessibility and performance

Normal-motion users keep these animations. Reduced-motion preferences keep the current instant/quiet alternative. Preserve tap-to-skip, sound preference, readable/focused result status and usable next actions. Scope Tailwind resets, fonts and component CSS so they do not alter the envelope's geometry or disable `.hv*`, `.ho*`, `.env*`, `.ps*`, `.ty-print*` animations accidentally.

Record or capture baseline normal-motion and reduced-motion cases before changing styles. Verify marketing, guest with cover, guest without cover, photo, strip, wish, voice, video, boomerang, pending/private/published, demo, skipped and failed/queued outcomes. Browser fixtures establish UI integration only; separately test real uploads and mobile browsers.
