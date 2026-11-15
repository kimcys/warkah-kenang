# Step 11 — Staff activation and legacy Studio

Implemented locally on 13 November 2026 against the repository-confirmed S5 activation, Studio list/editor and phone boards. Step 12 has not started. Original redesign ZIP unchanged.

## Two tools and their authority

`/app/admin` continues to use API sessions and the backend admin role. `/studio` continues to use Firebase Google sign-in and the existing Firebase admin rules/list. The new staff shell shares visual presentation only; it does not share sessions, grant roles or copy data between stores. API sign-in does not grant Studio access.

The dark staff bar, cream-white content, shared controls, BM/EN/A+, keyboard focus and responsive layout distinguish staff work from owner and guest flows. Both routes retain My events and sign-out/navigation. Studio has a real unavailable state when Firebase is not configured, and permission failures are distinguished from connection failures.

## API activation

- Search/results and the customer panel use only authorized API data. Phone layouts show the selected customer panel and return to results with focus; desktop keeps both columns. Customer and offer drafts survive language changes and customer selection.
- Availability is **offers.length**, labelled Upgrade available / No upgrades available. It is not payment-confirmed, wall-open or upload-open status. The current package is shown independently.
- The existing staff response does not provide individual event dates, expiry/upload/cleanup state or memory counts. Event names/links are shown, while the unavailable status is explicitly Unknown. No fixture metrics, deleted-file assumptions or manufactured audit history are displayed.
- Amounts come from the offers. Blank keeps the server's default; zero and different amounts remain supported. A differing amount warns without blocking. The confirmation freezes the wedding, package, actual amount and note before any request. Cancel starts focused. Repeated submissions and modal clicks cannot overlap. While the request is in flight the dialog stays present and does not claim success.
- Only the authoritative grant response updates the package/offers and confirms the received amount/order ID. Untouched amount fields refresh to new server quotes after an upgrade (for example RM149 becomes the RM70 difference); deliberately edited amounts and notes remain visible. Failure offers retry of the same reviewed snapshot. Older search responses and departed-screen callbacks are ignored.
- The backend still grants higher packages only, records the paid manual order with the actor email and note, refuses duplicate/reverse grants, and synchronizes expiry from each event's own date. No activation transaction, package price, payment behavior or audit schema changed.
- Confirmation explains that access is measured from each event date in Malaysia, not activation day. Purged files/deleted events are not restored and manually closed uploads are not reopened. The UI does not promise that an expired wall will reopen: that depends on actual new expiry and the retained records/switch.

### Small explicit backend change

Admin search now also matches `weddings.partner1` and `partner2` with the same bound, escaped LIKE pattern as existing fields. Authorization, 100-character query limit, literal `%`/`_` handling, 20-result limit and newest-first ordering remain. Focused API tests cover both names, native-script matching, literal wildcard handling and denial to ordinary couples.

Search otherwise retains email, wedding ID, wedding slug and event slug behavior. It does not parse a whole pasted WhatsApp message or introduce account-ID search. No per-event/count response fields were added; existing response compatibility is tested. No schema or data migration is required.

## Legacy Firebase Studio

- The list retains actual date/access-derived status filters and counts, with local search over the already-authorized names/slugs/owner emails. Unknown and unconfigured records remain discoverable. The note distinguishes access-date status from payment, open uploads and retained files; cleanup completion is not recorded here.
- **Open, Dashboard and Edit** remain visible. Open/guest preview uses a new tab. **More** retains Standee QR, Copy link and Delete, with arrows/Home/End, Escape and focus return through the shared menu. Copy feedback is success-only; refused clipboard access opens a selectable real URL.
- Deletion uses a named modal (couple names and stable slug), with Cancel focused, explicit permanence and existing scheduled-media-cleanup wording. The row disappears only after the existing delete operation succeeds. Failure stays in the dialog for retry. No delete undo or immediate file erasure is promised.
- The editor uses spaced sections, a desktop section index, mobile section links and a collapsed palette area. Names/full names, date, stable link, editable code, hashtag, packages/access days, themes/four colours, approval, prompts and owners all remain.
- Choosing or re-choosing a paid package does **not** replace custom access days. **Use package default** is the explicit replacement. Access days remain validated as a whole number from 1–90 and the preview uses event-date/Malaysia-time expiry. Successful saves return to the corresponding status filter.
- The package choices remain the two existing paid products. No new Firebase free product/cap is advertised. An existing unsupported/free package value is preserved until explicitly changed, with an explanation; new free creation is rejected by the form serializer.
- Existing slugs stay disabled and unchanged. New fields retain the legacy 40-character input limit, existing 2–41-character validator and short reserved-name list. Existing 41-character identifiers remain preservable. Full names remain required. Codes are still staff-entered, uppercased on save, and saved with hashtag lookups.
- Royal Gold, reference/legacy palette IDs and custom colours are available, with custom last. Untouched saved colours and unknown historical IDs are retained. Explicit palette changes alter colours/name with cream paper, preserving unrelated layout/decoration metadata. Four custom colour controls remain.
- The serialized config starts from the saved config, retaining frames/order, features, upload switch, cover/overlay fields, media limits and unrelated fields. No memories are edited, created or removed by saving this form.
- Existing approval is loaded before saving is enabled. A failed load has Retry and never defaults a stored setting to `off`/`all`. Late settings cannot replace a newer form. Canonical `off/text/all` values remain; new selection does not approve the existing queue or expose private submissions. Other main settings continue to be retained by the existing Firebase merge.
- Busy-save guards, live in-memory fields and error recovery survive language changes. A failed save retains native content and settings. Leaving Studio disposes its menus/dialogs and ignores late async results; `main.js` now registers that route's disposer.

No Firebase adapter/rules, code-collision policy, alias cleanup, reserved-name expansion or slug-rename operation was changed. These legacy inconsistencies remain documented rather than silently migrated. Studio save/delete still lack the activation endpoint's actor-email payment audit; the interface says so.

## Validation

- **165 tests across nine suites passed:** `admin`, `staff-model`, `router-store`, `billing`, `billing-view`, `slugs`, `couple-i18n`, `owner-flow`, `auth`. New cases cover authorized partner-name search, native text and wildcards; closed/deleted/purged-record preservation after grant; immutable amount/default/zero/note snapshots; legacy field/config/ID preservation; full-name/access/approval validation; no new free product; date-based expiry; and render-time failure translation. Existing tests cover manual actor/payment audit, exact quote differences, authorization, no reverse grants and three concurrent same-package attempts recording only one payment.
- Both `npm run build` and `npm run build:edge`, API `typecheck` and **four foundation/CSS tests** passed. The existing approximately 552 KB Firebase vendor chunk warning remains.
- `scripts/check-staff-studio.mjs`: **32 layout states** (activation results/detail, Studio list/editor × phone/desktop × BM/EN × ordinary/large/200% text conditions) and three interaction groups. No script errors/horizontal overflow; explicit checks prevent the legacy narrow desktop shell. Covers default quote refresh, confirmation/failure/retry, no access, search empty/error, all menu actions, keyboard/focus, failed approval load, custom days/default, unchanged native fields, save retry, frame/switch/custom setting/theme preservation and named deletion/error/retry.
- `scripts/check-staff-races.mjs`: **four supplemental groups** covering stale search, overlapping submit/click/Escape during a grant, server denial, late approval into a new form, language changes during failed save, duplicate-save prevention and late list results after leaving Studio.
- Existing owner regression: **60 layouts and five interaction groups**, including OTP errors/resend/return destinations and the retained Studio Google sign-in callback. No script errors or horizontal overflow.
- Existing submission regression: **12 ceremony cases, seven result/recovery journeys and 16 review layouts**, covering six types × normal/reduced motion, receipt-only ceremony once, developing, skip and no success for queued/failed work.
- Before/final animation comparison: **88 selector/case measurements**, all normal/reduced state sequences and helper timings match. No geometry changes; irrelevant color on zero-width borders is ignored. No marketing/guest envelope, postcard/developing helper or original animation stylesheet was edited by Step 11.

### What these checks prove

API tests exercise the actual Worker/D1 routes and activation transaction in an isolated test harness. Test-only admin accounts/roles are confined to that harness. Browser API responses and Firebase methods are isolated fixtures/stand-ins using production UI and adapters; no real Firebase account, role update, customer activation, save, deletion or bank operation was performed. This step did not add a new running-backend browser integration check.

Physical iOS/Android/Safari, Google popup handoff, real Firebase permissions/writes, screen readers and WhatsApp/bank payment remain unverified. Some retained external fonts can use fallbacks in the network-isolated browser. Do not interpret fixture success as proof of live Firebase operation.

## Preview and evidence

- [API staff activation](http://127.0.0.1:5186/app/admin) — requires your real API admin session; otherwise sign-in or no-access is expected.
- [Legacy Studio](http://127.0.0.1:5186/studio) — requires configured Firebase and its own authorized Google account.
- [Compact screenshots and results](http://127.0.0.1:5185/evidence/step-11/)
- [Protected guest demo](http://127.0.0.1:5186/demo) · [Homepage](http://127.0.0.1:5186/)

Full fixture captures remain in `/private/tmp/warkah-step11/browser`; race and owner results are in `/private/tmp/warkah-step11/races` and `owner`. Animation captures are under `/private/tmp/warkah-foundation/step11-before` and `step11-final`. The compact planning pack includes selected viewport screenshots, not every full-height matrix image, to stay under the previous 30 MB upload limit.

Run the two new browser scripts with `WARKAH_PLAYWRIGHT_MODULE` pointing to the installed Playwright module and `WARKAH_CHROME` to Chromium. They target loopback only, block unrelated network traffic and inject isolated fixtures. Use `OWNER_OUT=/private/tmp/warkah-step11/owner` for the existing owner script. The existing submission script writes its Step 7 directory; its latest results are copied into Step 11 evidence.

The ordinary local API database still needs Step 4 migration 0014 before new API uploads; this step applied no migration and changed no customer data.

Next: **Step 12, not started**, `prompts/12-final-verification.md`. Review these verification boundaries and all earlier handoffs before final integration/acceptance. No commit, push, merge, deployment or archive publication occurred.
