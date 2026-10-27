# Legal pages: what they rest on, and what the owner must decide

`/privasi` (Notis Privasi) and `/terma` (Terma Perkhidmatan) are drafted from what the service actually does. They are **not legal advice**. Have a Malaysian lawyer (or at least the PDPA guidance from the Personal Data Protection Department, JPDP) read them before you advertise. The text is in `src/lib/legal-content.js` (BM and English; BM prevails); `api/test/legal.test.ts` keeps the two in step and checks the prices and wall days against `shared/packages.ts`.

## Facts the text states, and where they live in the code
| Statement | Source |
|---|---|
| Wall periods: 3 days free, 14 days after each event paid | `shared/packages.ts` (`accessDays`, per event) |
| Memories deleted after the period, run daily (can take up to a day) | `api/src/lib/cleanup.ts`, cron in `api/wrangler.toml` |
| Deleted events' data kept 30 days, then deleted | `DELETED_EVENT_GRACE` in `cleanup.ts` |
| Cover photo removed about 30 days after the wall closes | `purgeCovers` in `cleanup.ts` |
| Sign-in codes removed after expiry; sign-in email logs 30 days; sessions 30 days | `cleanup.ts`, `SESSION_DAYS` in `session.ts` |
| IP addresses kept up to 2 days (rate limiting only) | `rate_limits` pruning in `cleanup.ts`; keys in `routes/*.ts` |
| Session cookie `__Host-session`, HttpOnly, 30 days | `api/src/lib/session.ts` |
| Browser storage: language, text size, name, device id for reactions | `kenang-lang`, `kenang-text`, `kenang-name`, `kenang-device` |
| Providers: Cloudflare (hosting, D1, R2), Resend (email), Google Fonts | `api/wrangler.toml`, `index.html` |
| Up to 3 weddings per account | `api/src/routes/weddings.ts` |

If you change any of these, change the text (and the date `LEGAL_UPDATED`) too.

## Decisions I made that you should confirm
1. **Who the operator is.** The text says "Warkah (pengasas: Aiman Hakim)". The company profile lists SSM registration as TBC. Once registered, put the company name and registration number in section 1 of the privacy notice and section 1 of the terms.
2. **Contact is WhatsApp only (017-265 5375).** Add an email address for data requests if you want one (PDPA notices usually give a contact point; an email is more traceable than a chat).
3. **Refunds (terms, section 6)** are written as "we consider each request fairly". That is a placeholder, not a policy. Decide the real rule (for example, refundable before the wall is used) and say it.
4. **Liability cap** equals the amount paid for the event. A lawyer may want a different wording.
5. **Account deletion and data requests are handled by hand** (message us). There is no self-service button yet. The notice says so in section 9.
6. **Legacy Firebase events** (old `warkah-kad` site) are not covered; these pages describe the Cloudflare service only.
7. **Data kept**: couple accounts, weddings and payment records are kept until deletion is requested; the text does not state a fixed number of years for accounting records. Add one if your accountant tells you the period.
8. **PDPA registration**: depending on your business type and size you may need to register as a data user with JPDP. Check with them.
