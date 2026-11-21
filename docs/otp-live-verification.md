# Live OTP configuration repair

21 November 2026, Malaysia time.

The production login endpoint initially returned HTTP 502 `email_failed`. A Worker log stream filtered to the diagnostic request confirmed Resend HTTP 403 `validation_error`: the sending domain was not verified for the configured production key.

After the owner supplied verified-domain screenshots, a new check using the intended Resend key was accepted (HTTP 200), while production still failed. Only these production secrets were then updated:

- `RESEND_API_KEY`: the tested sending key, kept out of source control.
- `EMAIL_FROM`: `Warkah Kenang <warkah@warkah.com.my>`.
- `EMAIL_REPLY_TO`: `warkah@warkah.com.my`.

The secret-only update created Worker version `0a0c2750-4101-4101-8958-f61bb9a34bcc` at 22:13. It replaced version `83a878ad-64f3-426a-91e1-f4eb26f2e0e5` without uploading application code. `OTP_PEPPER`, payment configuration, customer entitlements and DNS were unchanged. No payment test credentials or fake transport were enabled on production.

## Verification

- Public `/api/health`: HTTP 200.
- Actual live OTP requests to the owner-provided domain inbox and Gmail address: HTTP 200 `{ok:true}` after repair.
- No login bypass, diagnostic account, session or entitlement was created. Requests used the normal expiring OTP flow and its unchanged resend/rate limits.
- Provider acceptance is verified. Actual inbox/spam placement and entering the received code must be confirmed by the recipient; acceptance alone does not prove inbox delivery.
- Production secret inventory still contains only the three email settings and `OTP_PEPPER`.

## If delivery fails again

1. Confirm that the domain is Verified with sending enabled in the Resend team owning the configured sending key. DNS verification in another team does not establish that this key can send.
2. Check the Resend email event for the relevant request. Use a filtered, short-lived Worker log stream for server refusals; never log codes, keys or unrelated user traffic.
3. Preserve existing root MX records for incoming email. Sending configuration does not require moving a Google mailbox to Resend.
4. Check Inbox/Spam. After a real OTP request, wait at least one minute before resending and use the newest code.
5. Store local credentials in ignored `api/.dev.vars`; production secrets are not available to local Wrangler automatically.

The original onboarding and login implementation was already on main. At the owner's explicit direction, this release also includes the newly reviewed Free/Premium status panels and upgrade-page presentation. Payment-channel integration, CHIP sandbox code and test settings remain on the separate local payment branch. Production continues to use its existing manual channel.
