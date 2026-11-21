# Payment clarity and flow review

21 November 2026. Local implementation only; no commit, push or deployment.

## Study and decisions

The phone upgrade page put the payment action after the package selector and comparison. For weddings with an event, the full owner context and dashboard navigation added more scrolling above it. The account page's upgrade link was small and below the event card; unfinished payments appeared outside their event group.

A free plan is valid access, not a debt. One account can own weddings on different plans, so status must belong to each wedding rather than one account-wide “unpaid” flag. An unpaid or unsuccessful order must not override a confirmed paid entitlement. A redirect or browser state still cannot activate a package.

## Implemented

- A shared status panel on each wedding in **Majlis saya** and in the persistent owner shell: Free / Premium not active, payment not confirmed, payment unsuccessful, or paid plan active.
- Visible maroon activation action with the amount from the authorized API offer. If billing cannot be read, retain known free access and a package link without inventing a price or payment failure.
- Pending orders prioritize **Semak status bayaran** and retain the original order ID. Checkout also offers the existing hosted purchase, avoiding a fresh order.
- Paid owners see active status and a plan link, without a new payment prompt. Historical paid-package status is retained.
- Payment page puts the summary and payment action ahead of the optional comparison on phones. Event navigation remains available in **Menu majlis**; the back link still returns to the selected event.
- Separate RM79 payable price and RM99 reference price; existing manual WhatsApp fallback and test-mode notice retained. No new selling rules or activation authority.
- Clear steps: review the plan, pay through the configured channel, then Premium activates after confirmation. The first step alone is marked current; no optimistic completed-payment ticks.
- BM/EN copy, A+, keyboard-operated disclosure controls, reduced-motion readability and responsive text. No new animation or guest-flow style changes.
- Scoped owner CSS, read-only background billing checks, stale response/disposal guards, and refreshed plan badges when fresh entitlement data arrives.

## Visual iteration

Three local iterations addressed comparison-before-payment, the full owner menu pushing checkout down, and excess heading/summary height. Actual screenshots were inspected each time.

On the final **390 × 844** BM checkout, the actual payment button's viewport bounds were approximately **y=775.6–827.6**: fully visible before scrolling, including the CHIP test notice above it. This is an emulated Chromium viewport, not a guarantee for every device/browser toolbar, language or text size. Large-text users can scroll normally to all actions.

This is evidence against explicit clarity/accessibility criteria, not an independently measured 9/10 usability score. Customer usability testing remains useful.

Before:

- [Account phone](payment-flow-evidence/before-home-phone.png)
- [Upgrade phone](payment-flow-evidence/before-upgrade-phone.png)

After:

- [Account status panels](payment-flow-evidence/after-home-phone.png)
- [Payment phone](payment-flow-evidence/after-upgrade-phone.png)
- [Payment desktop](payment-flow-evidence/after-upgrade-desktop.png)
- [Pending order](payment-flow-evidence/after-pending-desktop.png)
- [Owner dashboard](payment-flow-evidence/after-dashboard-desktop.png)
- [EN large text, 320 px](payment-flow-evidence/large-text-en-320.png)
- [Actual CHIP test checkout](payment-flow-evidence/real-chip-checkout-phone.png)

## Verification

| Command/check | Final result |
| --- | --- |
| `npm --prefix api test` | **74 files / 1274 passed**, 0 failed, 0 skipped |
| `npm --prefix api run typecheck` | Passed |
| `npm run test:foundation` | **4 passed**, 0 failed/skipped |
| Four existing marketing/photo/public asset Node suites | **5 passed**, 0 failed/skipped |
| `npm run build` | Passed |
| `npm run build:edge` | Passed |
| `git diff --check` | Passed |
| Chromium flow matrix | **23 assertions passed**, no uncaught page errors |

Both builds retain the existing >500 kB chunk warning. Foundation initially detected an unscoped checkout selector; it was fixed by scoping to the owner shell and the unchanged foundation tests now pass.

Six new unit tests cover free-plan wording, server-derived prices, unavailable billing, unknown plans, pending-order identity, paid/historical entitlements, failed/cross-wedding orders and language changes.

The browser matrix uses an authenticated isolated local account with real local D1 plan/order data. It covers the account-to-checkout route, paid/failed/pending distinctions, first-screen CTA, keyboard disclosures, BM/EN, A+, 320/390/1440 widths, CSS root text at 200%, reduced motion, checkout failure recovery, same-order result retry, late responses after event switching, and no payment request for an active paid plan. Manual fallback and server-failure cases use explicitly mocked transport responses; they are not provider outages or bank tests. See [all 23 assertions](payment-flow-evidence/matrix-results.json).

A separate real CHIP test checkout opened from the new button at **7900 sen**. Two immediate clicks produced **one checkout POST**. CHIP displayed Test mode and Test Failure returned the local wedding to its failed/free state. No real money was paid. See [checkout results](payment-flow-evidence/checkout-results.json).

One earlier run encountered a transient 503 on local status refresh; a same-order retry retrieved the authoritative failed/free outcome. A dedicated browser fixture verifies the visible retry action; the final real checkout completed without retry. The cause of the isolated transient response was not established; no provider error is presented as payment success.

## Boundaries and remaining work

- Only isolated local weddings were used; two explicitly named Payment UX test events were added in the existing separate sandbox database. No customer data or production configuration was changed.
- No new receipt, payment success, activation or guest content is fabricated. Prices, quotes, pending orders, entitlements and provider checks remain server-authoritative.
- Public signed-webhook delivery and real-money settlement still require separately authorized staging/live verification. Physical iOS/Android, Safari, banking-app returns, real browser text zoom and safe-area/keyboard hardware checks were not performed.
- Existing marketing/guest envelope and receipt postcard code was not changed; their complete animation matrix was not rerun for this payment-only presentation change.
- New local OTP delivery is still blocked by the Resend domain-verification error recorded in `chip-local-verification.md`. Browser checks reused an existing valid isolated local session. This work does not claim to fix DNS or inbox delivery.
- Optional next step: review these local screens with the owner/customers, complete Resend verification, then separately authorize staging/live payment rollout. No deployment is implied.

Preview: <http://localhost:5193/app>. Select an event's activation/status action; the owner dashboard also exposes the same status panel. No URL contains a login bypass.
