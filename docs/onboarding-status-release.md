# Onboarding status and OTP release

21 November 2026. Scope explicitly approved by the owner: publish the Free/Premium status and upgrade presentation, while retaining CHIP integration on a local branch.

## Included

- Wedding-scoped Free, pending, failed and active-plan panels in My events and the owner shell, with a prominent upgrade/status action.
- API-offer-derived amounts; a valid free plan is not described as a debt. Paid entitlements are not overridden by old orders.
- Phone-first upgrade summary, optional comparison and compact event menu, with BM/EN, A+, keyboard and large-text support.
- Presentation uses the existing payment channel. Production still uses WhatsApp/manual activation. Online wording is provider-neutral and no new payment endpoint or authentication bypass is introduced.
- Local real-email setup instructions and the record of the production Resend secret-only repair. Actual secrets remain outside Git.

## Excluded

No new CHIP provider logic, local test-mode switch, purchase refresh endpoint, payment schema, API store method, sandbox runner, payment credentials or sandbox fixtures are included. Those remain in `feature/chip-payment-local`, which must not be pushed or merged for this release.

## Verification

- Full API suite: **73 files / 1259 tests passed**, 0 failed/skipped.
- API typecheck: passed.
- Foundation: **4 passed**, 0 failed/skipped.
- Standard and edge production builds: passed; existing >500 kB chunk warning remains.
- The release browser check uses isolated local plan/order data and a transport fixture matching the existing production manual-payment configuration. It verifies the original WhatsApp URL/channel, visible phone activation action, status navigation, EN copy, large text at 320/1440 px, no new CHIP refresh request and no uncaught page errors. It is not a real banking or physical-device test.
- Production OTP acceptance after the earlier secret update is documented in `otp-live-verification.md`. This Git release does not upload secrets or promise inbox placement.

The UI is ready to merge independently of payment integration. A Git push/merge does not itself claim a new application deployment.
