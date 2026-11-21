# Email (Resend)

Status (21 November 2026): **production OTP requests are accepted by Resend again** after a secret-only configuration repair. The sender is `Warkah Kenang <warkah@warkah.com.my>` and replies go to `warkah@warkah.com.my`. Real requests through the live login endpoint returned HTTP 200; actual inbox/spam placement still needs recipient confirmation. See [the verification record](otp-live-verification.md).

The sending domain must be verified in the Resend team that owns the sending key. Merely having matching Cloudflare DNS or a Verified domain in another team does not establish access for that key. Existing root MX points to Google and was left intact. Production credentials are Cloudflare secrets, not source files.

## Real email during local onboarding

Local `EMAIL_MODE=fake` prints expiring OTPs to the terminal and does not deliver to an inbox. For actual Resend sending, store these values in ignored `api/.dev.vars` and remove `EMAIL_MODE=fake`:

```dotenv
RESEND_API_KEY=<your Resend sending key>
EMAIL_FROM="Warkah Kenang <warkah@warkah.com.my>"
EMAIL_REPLY_TO=warkah@warkah.com.my
```

Restart the local API after updating the file. A deployed Worker's secrets are not loaded by local Wrangler automatically. Never prefix the key with `VITE_` or commit it. No fixed OTP or authentication bypass is used.

## What we send

| Email | When | Code |
|---|---|---|
| Sign-in code | A couple asks to sign in (`POST /api/auth/otp/request`) | `otpEmail` in `src/lib/emails.ts` |
| Expiry reminder | Once per event, when its wall closes within 2 days and it has at least one memory; the daily cron (04:00 Malaysia time) | `src/lib/reminders.ts` |

Both are Malay with an English block. The reminder goes to the wedding's owner, links to the dashboard, and offers an upgrade only on the free
package (upgrading really does lengthen the wall: memories get a new expiry). No additional application payment receipt is sent by these templates.

## How sending behaves (`src/lib/email.ts`)

- **Fails closed.** Without `RESEND_API_KEY` and a valid `EMAIL_FROM` the Worker refuses (500 `email_not_configured`, no code stored). The
  console sender exists only for `EMAIL_MODE=fake` in local development. The daily job skips reminders without credentials; it never fakes them.
- **Idempotency.** Every send carries an `Idempotency-Key`; retries reuse it, so a slow success can never become two emails. Reminders use a
  fixed key per event.
- **Retries.** Up to 3 attempts, 300 ms then 600 ms apart, for a per-second rate limit, a concurrent request with the same key, 5xx, a dropped
  connection or an 8 s timeout. Never retried: bad or restricted key, unverified domain, testing mode, invalid fields, a reused key with a different body,
  daily or monthly quota.
- **Logging.** Server logs say what to fix (status, error name, Resend's message). They never contain the API key, a sign-in code, or the email text.
  `email_log` records that an email was sent and its Resend id (no address, no code), for tracing a missing one in the Resend dashboard. Sign-in
  rows are deleted after 30 days.
- **Reminder safety.** The `email_log` row is claimed before sending (a unique index on kind and event makes that atomic), so overlapping runs
  cannot send twice; if sending fails the claim is released and the next daily run tries again.

## Setting it up

1. Create a Resend account and **add and verify a sending domain** (Domains, then Add domain). Publish the DNS records Resend shows: SPF and DKIM
   at least; add a DMARC record too. Wait until the domain says Verified. This needs the domain's DNS, so it depends on `warkah.com.my` (or the Warkah
   domain) being on Cloudflare.
2. Create an API key with **Sending access** only (not Full access).
3. Check it works, before it goes on the Worker:

   ```bash
   cd api
   RESEND_API_KEY=re_... EMAIL_FROM="Warkah Kenang <hello@your-domain>" npm run email:test -- you@example.com
   ```

   It sends one email and, if Resend refuses, says why and what to do (testing mode, unverified domain, bad key, quota).
4. Put the secrets on the Worker (they are not stored anywhere in the repo):

   ```bash
   npx wrangler secret put RESEND_API_KEY
   npx wrangler secret put EMAIL_FROM          # Warkah Kenang <hello@your-domain>
   npx wrangler secret put EMAIL_REPLY_TO      # optional: an inbox someone reads
   ```

   Never set `EMAIL_MODE` on a deployed Worker.

**Testing mode.** Until a domain is verified, Resend only delivers to your own Resend account address (per Resend's docs; not tested here, because the account's address is not known to the code). So on staging, before the domain is
verified, sign-in works only for that one email. Resend also rejects recipients on domains like `example.com`; `delivered@resend.dev` is its address for testing: it accepts the message and delivers it nowhere.

**Keys.** Use a key with Sending access only (the one in use is: it cannot even list domains). A key pasted into a chat or a file must be replaced: delete it in Resend and set the new one with `npx wrangler secret put RESEND_API_KEY`.

## Not built yet

- **Bounces and complaints.** Resend can notify a webhook when mail bounces or is marked as spam. We do not listen, so we keep sending to an address that bounces.
  Worth adding before volume grows, to protect the sender's reputation.
- **Abuse of the sign-in email.** `POST /api/auth/otp/request` sends mail to any address. It is limited to one code per address per minute, 5 per address per hour and 20 per
  IP per hour, which stops a single abuser but not a distributed one. A CAPTCHA (Cloudflare Turnstile) on the sign-in form would.
- **Other emails:** a welcome email, an upgrade confirmation, and a reminder when a payment is left unfinished.
- **Plan limits.** Check your Resend plan's daily and monthly sending limits; hitting them makes sign-in fail until they reset.
