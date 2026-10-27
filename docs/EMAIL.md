# Email (Resend)

Status: **working against the live Resend service, from a verified domain (2026-10-27).** The domain `aimanhakimcy.com` is verified in Resend (DKIM at `resend._domainkey`,
return-path at `send.`, both published in Cloudflare DNS) and staging sends sign-in codes from `Warkah Kenang <hello@aimanhakimcy.com>` with replies going to the admin's Gmail
(`EMAIL_FROM` and `EMAIL_REPLY_TO` are secrets on the staging Worker). Resend accepted a sign-in code to a real address. It first went out from Resend's shared test sender
(`onboarding@resend.dev`) and landed in spam, which is why the domain was verified. Not yet checked: where mail from the verified domain lands for other people's mailboxes, a DMARC
record (none is published yet), and the daily reminder against live Resend.

## What we send

| Email | When | Code |
|---|---|---|
| Sign-in code | A couple asks to sign in (`POST /api/auth/otp/request`) | `otpEmail` in `src/lib/emails.ts` |
| Expiry reminder | Once per event, when its wall closes within 2 days and it has at least one memory; the daily cron (04:00 Malaysia time) | `src/lib/reminders.ts` |

Both are Malay with an English block. The reminder goes to the wedding's owner, links to the dashboard, and offers an upgrade only on the free
package (upgrading really does lengthen the wall: memories get a new expiry). CHIP sends its own payment receipt, so we send none.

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
   at least; add a DMARC record too. Wait until the domain says Verified. This needs the domain's DNS, so it depends on `aimanhakimcy.com` (or the Warkah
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
