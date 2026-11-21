# CHIP local integration — 21 November 2026

Implemented a real hosted CHIP **test** checkout in place of the primary WhatsApp action for the isolated local sandbox. Production configuration, public payment policies and manual activation remain unchanged; nothing was pushed or deployed.

## Implementation

- Server-held CHIP credentials remain in ignored `api/.dev.vars` with file mode 0600. No secret or Brand ID is bundled in frontend assets.
- Local runner: `npm run dev:chip`; frontend <http://localhost:5193/app>, API 8793, separate D1/R2 state in `api/.wrangler/chip-local`.
- Real RM79 checkout, RM99 separate reference price, visible BM/EN sandbox notice and authoritative provider confirmation before activation.
- Local owner-only status retrieval compensates for localhost being unreachable by CHIP callbacks. It validates the recorded purchase, reference, `is_test`, amount and currency, then uses existing idempotent fulfilment. It is unavailable outside explicit loopback test configuration.
- Same-provider pending-order reuse; old fake-provider checkout links cannot be reused as CHIP links. Checkout request races retain existing order protections.
- Production RSA-signed webhook verification is preserved. No success-query, client amount or browser status can grant Premium.
- Pending wording no longer asserts that a customer has not been charged before payment has been confirmed.
- Replaced the outdated documentation that suggested using the production domain/database as test staging. See [setup](CHIP.md).

## Exact validation

| Check | Result |
| --- | --- |
| `npm --prefix api test` | 73 files, **1268 passed**, 0 failed, 0 skipped |
| `npm --prefix api run typecheck` | Passed |
| `npm run test:foundation` | **4 passed**, 0 failed/skipped |
| Marketing/photo/public-asset Node tests (four files) | **5 passed**, 0 failed/skipped |
| `npm run build` | Passed |
| `npm run build:edge` | Passed |
| `npm --prefix api run chip:check` | **12 passed**, 0 failed; real test API, public key import, create/read, MYR/sen/reference/test flag and omitted local callback |
| `node scripts/dev-chip.mjs --check` | Passed, no credential values printed |
| `git diff --check` | Passed |

Builds retain the existing >500 kB chunk-size warning. Both actual outputs were checked for CHIP credential values and private source/archive/evidence publication; none found.

### Browser: real local backend and real CHIP test service

Chromium with isolated storage, real expiring console OTP/session, local D1 test weddings, no payment transport mocking. Three deliberately labelled test weddings were created only in the separate local database.

- Desktop 1440 px / phone 390 px payment layouts and BM/EN CTA checked.
- RM79 hosted checkout showed CHIP **Test mode**, merchant MYKARYA ENTERPRISE, and Test Success/Test Failure controls.
- **Test Success:** redirected to localhost; actual server purchase retrieval produced `paid`, 7900 sen, entitlement `foto` (Premium). Reload retained the paid outcome.
- **Test Failure:** redirected to failure result; actual server purchase retrieval produced `failed`; entitlement stayed `preview` (Percuma).
- **Unpaid checkout:** a second request reused the same order. A refresh body claiming `paid`/1 sen was ignored; authoritative status remained pending and entitlement stayed free.
- **Forged success return URL:** remained in confirmation state and did not display success or grant Premium.
- Navigating away stopped result-view work from updating the new screen.

Screenshots:

- [BM desktop checkout](chip-local-evidence/upgrade-desktop.png)
- [EN desktop checkout](chip-local-evidence/upgrade-en-desktop.png)
- [Real hosted CHIP test page](chip-local-evidence/chip-hosted.png)
- [Paid result on phone](chip-local-evidence/success-phone.png)
- [Failed result on phone](chip-local-evidence/failed-phone.png)
- [Unpaid result despite success URL](chip-local-evidence/pending-en.png)

### Automated regression boundaries

New focused cases cover local-mode/loopback configuration, missing secrets, real response test flag enforcement, server price/redirect construction, ownership/authentication, purchase/reference/test mismatch, wrong amount/currency, concurrent refresh idempotency, missing configuration and fake-to-CHIP pending-order replacement. Existing billing/signature/admin/pricing/legal tests passed with injected transports and isolated Cloudflare test storage. They do not demonstrate real public webhook delivery.

## Remaining verification / rollout work

- Localhost cannot receive a public CHIP webhook. Actual signed callback delivery, delayed payments after closing the browser and unattended fulfilment require separately authorized HTTPS staging. No public tunnel or production test flags were installed.
- No real money, card, bank transfer, settlement or refund was exercised. Test simulation is not a bank payment test.
- No physical phone, Safari or mobile banking-app return was tested.
- Hosted checkout contact details come from the CHIP merchant profile. It currently displays a different phone/email from the Warkah site's contact details; confirm the merchant profile in CHIP before live rollout. No remote profile was changed.
- These payment changes do not modify guest capture, envelopes, postcards, privacy or media handling; a new physical-device animation matrix was not run for this payment-only task.
- Console-delivered OTP is local only. Production email and payment configuration were not changed. Start/restart instructions are in [CHIP.md](CHIP.md).

## Local Resend follow-up — 21 November 2026

At the owner’s request, local email now uses `Warkah Kenang <warkah@warkah.com.my>` with reply-to `warkah@warkah.com.my`. Console mode is disabled; the sending key is stored only in ignored `api/.dev.vars` (0600). CHIP remains test-only. The local runner reports the configured email transport without revealing credentials. Production secrets and public contact copy were not changed.

A real requested test send to `warkah@warkah.com.my` was **rejected: HTTP 403 validation_error**, because Resend says `warkah.com.my` is not verified for this key. No delivery is claimed. The key has sending-only access; a read-only domain-list request was rejected with `restricted_api_key`, so domain/team status cannot be inspected with it.

Public DNS currently reports root MX `10 smtp.google.com.` and a Resend DKIM TXT record. Existing DNS records alone do not prove verification in the key’s Resend account/team. No DNS records were edited. The owner must add/verify the domain in the corresponding Resend team and compare its exact sending records with Cloudflare. Preserve the current root MX for incoming mail; do not enable/replace receiving records merely to enable sending. Confirm that `warkah@warkah.com.my` is an actual receiving mailbox/alias in the current mail service.

Once that domain is Verified, rerun the requested send and confirm actual inbox receipt; provider acceptance alone is not inbox confirmation. Changing a Resend account login address from Gmail is a separate account setting and was not performed.

## Payment clarity follow-up

The owner account/dashboard and payment page were refined after a phone-layout study. Latest results: 74 API test files / 1274 tests passed, typecheck, 4 foundation tests, 5 asset tests and both builds passed; 23 browser assertions and real CHIP repeated-click checkout checked. See [payment flow review and before/after evidence](payment-flow-review.md). Resend verification remains outstanding; no production deployment was performed.

## Live OTP diagnostic — 21 November 2026

At the owner’s request, checked the public API and one live OTP request addressed to the owner-provided `warkah@warkah.com.my`. Health returned HTTP 200. Production has the expected email secret names; values were not retrieved or printed. A short Worker tail filtered to a unique diagnostic request header excluded unrelated requests.

The live OTP endpoint returned **HTTP 502 `email_failed`**. Its matching server log confirms **Resend HTTP 403 `validation_error`: `warkah.com.my` is not verified**. This proves a sender-domain rejection before delivery, not an inbox/spam diagnosis. No OTP delivery is claimed.

No production secrets, DNS records, application deployment or customer entitlements were changed. The diagnostic made one requested OTP attempt to the provided address; the normal failed-send handler removes its unusable OTP record. The next required action is to verify the sending domain in the Resend team owning the production sending key, or deliberately configure a working verified team/key after checking it. Do not replace production credentials with another unverified key. Cloudflare root MX currently points to Google and was left intact.

## Production OTP repaired after verified-domain evidence — 21 November 2026

The owner supplied screenshots showing `warkah.com.my` Verified with sending enabled. A fresh test with the local Resend key was accepted (HTTP 200), while production OTP still returned 502. To repair the requested live login issue, updated only `RESEND_API_KEY`, `EMAIL_FROM` and `EMAIL_REPLY_TO` on the existing production Worker using a secret-only update. Sender is now `Warkah Kenang <warkah@warkah.com.my>`; replies go to `warkah@warkah.com.my`. Values were passed over stdin and not printed or committed. No app source/build was uploaded, and no payment configuration, OTP pepper, DNS, role or entitlement was changed.

Previous active version: `83a878ad-64f3-426a-91e1-f4eb26f2e0e5`. New secret-change version: `0a0c2750-4101-4101-8958-f61bb9a34bcc`, created 21 November 2026 at 22:13 Malaysia time. Production secret names still contain only the three email settings and `OTP_PEPPER`; no CHIP/fake/test-mode secret was added.

After the update: live API health HTTP 200; live OTP requests to the owner-provided Warkah inbox and the address shown in the login screenshot each returned **HTTP 200 `{ok:true}`**. Resend acceptance is confirmed by the real login flow, but inbox/spam placement and entry of the received code must be confirmed by the owner. Only the requested OTP records/email logs were created through normal routes; no diagnostic user/session/entitlement was planted.

Because diagnostic sending requests a real expiring code and invokes resend cooldown, wait at least one minute before requesting another code from the login UI and use the newest code. Public OTP rate limits remain unchanged. All prior notes about production not being changed describe the earlier local-only steps; this section records the subsequent narrowly scoped live email repair.
