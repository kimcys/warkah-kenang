# Warkah Kenang policy review — 21 November 2026

Prepared from the owner’s answers in this conversation. The owner subsequently requested push and deployment on 21 November 2026. The business registration and address are owner-supplied, not independently checked against SSM. Independent legal sign-off is not recorded; publication does not certify PDPA or consumer-law compliance.

## Review pages

- Privacy Notice: `/privasi`
- Terms & Conditions: `/terma`
- Refund Policy: `/terma/bayaran-balik`
- Contact Us: `/help`

The last two routes deliberately reuse existing reserved `terma` and `help` prefixes. No new reserved event slug, schema, customer record or data migration is introduced. All four pages share the existing legal layout/header/footer and BM/EN switch. The footer layout is retained, with four policy links and the supplied Instagram/Threads/TikTok SVGs. They are ordinary new-tab links with `noopener noreferrer`, not social embeds or trackers. SVG attribution is retained in source and `public/licenses/font-awesome-brand-icons.txt`.

## Confirmed business decisions

Public identity is centralized in `shared/business.json`: MYKARYA ENTERPRISE, registration `202603296579 (CA0430576-M)`, address `12-9 CASSIA RESIDENCE @ LAMAN VIEW, PERSIARAN LAMAN VIEW, 63000 CYBERJAYA, SELANGOR, MALAYSIA`, email `hello@warkah.com.my`, WhatsApp `011-6533 5375` / `601165335375`.

Support is WhatsApp/email only, Monday–Friday 9 am–6 pm Malaysia time excluding public holidays. First response is normally 1–2 working days. Event-day WhatsApp assistance is arranged in advance; no 24-hour or immediate-response promise. The founder handles complaints, privacy, incidents and refunds. Founder/staff access is restricted to legitimate operational needs.

Payment remains manual via WhatsApp instructions and bank transfer/DuitNow, with MYKARYA ENTERPRISE as recipient and activation within 1 working day after verified payment. CHIP is future scope and not represented as active. No bank account details, payment credentials or checkout behavior changed. The public frontend and Worker `CONTACT_WHATSAPP` configuration use the new number; local test fixtures retain their deliberately fictional configured contact.

No promotional email is offered, sent or opted into by this work. Transactional sign-in/reminder/support email remains unchanged. Content marketing permission is separate and recorded in writing by the owner, with withdrawal handled manually. Social accounts supplied: Instagram `warkahmy`, Threads `warkahmy`, TikTok `warkah.my`. No analytics/Meta Pixel or social runtime was added.

Digital services only; physical products are not advertised as available. No public Dua Majlis sales/history paragraph is included, as requested. No package/entitlement, pricing amount, activation or historical billing logic is changed.

## Refund policy reconciliation

The owner explicitly confirmed that the final no-refund-for-customer-side-cancellation direction overrides earlier generic “follow suggestion” answers that proposed unused-event refunds.

- Customer cancellation/change of mind/non-use/customer mistakes: normally no refund, including unused events, subject to applicable consumer rights.
- Wrong date/postponement: request assistance; review actual event usage, status and available files. No recovery promise for purged content.
- Warkah failure: investigate and provide an appropriate remedy/refund, including potential full refund where the main paid benefit could not be supplied. No blanket disclaimer of statutory rights.
- Duplicate/excess payment: return the verified excess, no administrative deduction for this or Warkah-failure refunds.
- Connectivity/equipment faults: investigate cause before attributing fault. Forgetting a disclosed download deadline does not by itself create refund eligibility.
- Routine payment review requested within 14 days where possible; later-discovered event failures remain reviewable. This is not a contractual cutoff of statutory claim periods.
- Review target 3–5 working days after complete evidence; approved refunds processed within 7–14 working days, with bank arrival distinguished. Further review through email.

The last reporting wording clarifies the earlier 14-day suggestion so an event occurring later than payment does not lose failure-related review rights. No automated refund implementation or historical payment change is introduced.

## Product facts checked

| Fact | Source |
| --- | --- |
| Free/Premium RM0/RM79, RM99 regular price, 3 total free memories, one event, 3/14 days after event | `shared/packages.ts` |
| Expired memories deleted by daily job; failures retried | `api/src/lib/cleanup.ts`, `api/wrangler.toml` |
| Free cover/frame assets purged at expiry; paid assets have approximately 30-day grace | `purgeCovers`, `purgeArchivedFrames`, `purgeFreeObjects` |
| Soft-deleted event data may have a 30-day operational grace; no promise of restoring individual deleted memories | `DELETED_EVENT_GRACE`, memory deletion routes |
| OTP cleanup uses approximately one extra day; OTP email logs 30 days; expired sessions removed; IP rate limits approximately 2 days | `cleanup.ts` |
| Owner session cookie is HttpOnly, Secure and up to 30 days | `api/src/lib/session.ts` |
| Consent wording version/received time accompany submissions | `src/lib/consent.js`, API memory schema/routes |
| Shared links/codes do not authenticate named invited guests; pending/hidden/private excluded from public lists | public memory/access routes |
| Providers include Cloudflare, Resend and remote Google Fonts still in `index.html` | worker config, email library, `index.html` |
| Demo local storage and retry storage differ from page-session unsubmitted drafts | demo store/outbox/capture session |

The previous blanket claim that covers are removed 30 days after expiry was corrected for free events. The policy does not promise all external hosting logs share the app’s 2-day rate-limit cleanup. Firebase legacy is not presented as an active sales/service path; its adapter is untouched.

## Founder operational tasks — not automatic app features

1. Track support case closure dates and review/delete WhatsApp/email support records 12 months after closure, except justified legal/dispute retention. Provider backups and retention need their own handling.
2. Confirm accounting/payment-record retention with the accountant; no invented fixed tax-record duration is published.
3. Keep written marketing permissions specifying content/channels; record withdrawals and stop new use. No customer marketing-use toggle was introduced.
4. Process data access/correction/deletion/withdrawal/portability requests under applicable rights and time limits. Verify identities proportionately. The founder is a privacy contact here, not claimed to be a formally appointed DPO.
5. Confirm incident response and any applicable DPO/registration duties separately with appropriate advice. A privacy page does not implement the full compliance program.
6. Verify manual activation/support promises are operationally achievable, the business account name is correct and email/WhatsApp channels are monitored.
7. Review draft fairness, refund remedies, international data transfers and retention with Malaysian counsel before publication. No PIDM or “PDPA certified” badge was added.

## Primary references reviewed

- PDPA 2010 reprint as at 15 September 2026: https://pdp.gov.my/wp-content/uploads/2026/10/Akta-709-cetakan-semula-2026-BI.pdf
- JPDP privacy-notice guidance: https://www.pdp.gov.my/en/akta/guidance-on-the-preparation-of-personal-data-protection-notices/
- Consumer Protection Act 1999, KPDN source, including statutory rights/no contracting out: https://www.kpdn.gov.my/images/2024/awam/akta/ttpm/Act%20599.pdf
- Font Awesome Free icon license: https://fontawesome.com/license/free ; https://creativecommons.org/licenses/by/4.0/

## Validation and boundaries

- Full API/presentation suite: **72 files, 1,253 passed**, no failures/skips. Includes paired sections for all four BM/EN documents and nine new business/refund/routing/identity/asset checks.
- API typecheck passed. Foundation **4 passed**. Both production builds passed; existing large-JavaScript-chunk advisory remains.
- `scripts/check-public-policies.mjs`: **24 profiles passed**, four pages × BM/EN × 320/390/1440; correct social/WhatsApp destinations, no horizontal overflow, language remount, local client navigation/Back and a 390px A+/200% case. Local SVG rendering and page screenshots visually inspected.
- Browser evidence: `/private/tmp/warkah-public-policies/`, exposed locally for review under `docs/ui-review/public-policies-2026-11-21/`.
- Tests use local read-only UI and isolated browser storage; Worker tests use configured fixtures. No contact message was sent, payment made, customer record edited or production setting updated. Actual inbox availability, SSM verification, manual workflows, legal sign-off and physical phones remain outside this verification.

Local review starts at http://127.0.0.1:5191/help . The owner has authorized deployment of these contact and policy changes.

## Contact widget follow-up

Added the owner-requested floating contact button to public homepage, pricing and policy pages using the existing `/brand/seal-w.webp` W seal. Opening it uses the existing `uiDialog` component; WhatsApp and email are native links using the shared business identity. Escape, close/outside click and focus return are supported. All three public page lifecycles dispose the modal on route/language changes. Guest capture/owner controls are not covered by a floating button.

The footer keeps its original seal + wordmark and `by MYKARYA ENTERPRISE` below. Email now has the supplied envelope SVG; the phone number is preceded by the supplied WhatsApp SVG instead of visible “WhatsApp” text. Accessible link names still identify both channels. Attribution includes both contact SVGs, with no external icon runtime.

Validation for this follow-up: 60 relevant legal/business/translation tests passed; API typecheck passed; foundation 4 passed; both builds passed (existing chunk-size advisory). `scripts/check-floating-contact.mjs` passed six width/language profiles (320/390/1440, BM/EN), representative normal/reduced motion, 320px/200% text, keyboard trap, Escape/focus return, outside click, route/language disposal, homepage/pricing mounting and absence on guest capture. Screenshots visually reviewed under `/private/tmp/warkah-floating-contact/`; local copy under `docs/ui-review/floating-contact-2026-11-21/`. No messages sent or production changes made.

Contact visual refinement: panel narrowed to 300px with 16px padding; phone/email use .8125rem (13px at normal text size), while rows retain at least 48px touch targets. The seal image floats vertically by 6px over a 5.6-second ease-in-out cycle without moving the button hit target; hover, keyboard focus, open state and hidden document pause it. The panel rises/fades 12px over 380ms. OS and stored reduced motion disable both animations. Hidden-document visibility listeners are disposed with the widget. The six browser profiles were rerun with compact text and normal/OS/app motion assertions; both builds and four foundation checks passed.

Final contact control: the owner requested an X-only close icon. The existing accessible Tutup/Close label, Escape handling and focus return remain. A local browser click check confirmed it closes the panel and restores focus.
