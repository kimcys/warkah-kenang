# Step 2 — Owner navigation, account and editor

Implementation record, 10 November 2026. All work is local. The supplied ZIP remains a reference; its runtime, simulated OTPs and fixture rules were not imported into the application.

## Implemented scope

- A shared owner header, selected-event selector, six-section navigation and event-tool links. Desktop uses a rail; phones use a scrollable section row and collapsible tools. The account menu keeps the actual email accessible without taking a full phone row. Preview links open a new tab.
- The shell is added to authenticated API-owned dashboards and tools only after ownership is confirmed. Their existing bodies and actions remain for their later redesign steps. Existing demo/Firebase management remains available; no synthetic ownership is inferred for those events.
- My events is a readable list with prominent Dashboard and Edit details actions. Empty accounts have a clear free-event action, and incomplete weddings retain their first-event recovery action. Existing package offers, unfinished-payment notices and wedding limits are preserved.
- The Stage 4 sign-in design uses the existing OTP request/verify handlers and legacy Google handler. Verification is serialized, resend uses the existing 60-second cooldown, locked codes require a new code, and page disposal stops timers. Language changes retain email/code state. No code is accepted by frontend logic.
- Four creation steps: Couple; Event; Date, venue and link; Review. Required/optional fields, validators, full-name support, custom slug, API limits and partial-failure recovery remain. Optional ceremony examples fill only the editable event name. They do not set language, theme, privacy, approval or package metadata.
- Review reads the free package from the shared definition and calculates closing dates with the shared Malaysia-time access helper. Successful creation opens the new event's dashboard with a Setup action.
- Details, Appearance and Events use the shared typography and controls. All palette IDs remain: six visible presets, seven expandable presets, then custom colours last. Existing unknown saved palettes are preserved until the owner deliberately selects another.
- The real guest iframe remains on wide editors; phone/desktop preview actions open a new tab. Preview reloads follow confirmed saves. Event links and codes remain read-only. Cover crop retains drag, pinch, wheel and keyboard behaviour, with modal focus/Escape handling and cancellation on leaving the editor.
- All existing editor fields, cover remove/upload, upload switch, undo and explicit event deletion remain. Appearance links lead to the existing frame, PNG, venue, thank-you and QR controls for the selected event. Dashboard body/settings redesign is still Step 3.

## Saving and navigation

`editor-saves.js` serializes requested writes. Failures are tracked by resource: a successful theme change cannot hide a failed names change. Retry uses the retained attempt; newer attempts supersede old failures. No setting is written on mount. Invalid values remain marked, and changing language preserves text and the upload-switch draft with an explicit retry action.

Owner paths still come from `dashboard-navigation.js`; `owner-navigation.js` preserves the current section when switching between owned events. Editor sub-tabs use a validated `editTab` query. Native content remains exactly as entered. Changing the wedding date is described as the fallback for events without their own date, matching the backend.

Drafts remain in the mounted flow. This does not add server draft storage, cross-device draft sync, or guarantees that an unsaved draft survives a full reload. The backend remains authoritative for ownership, available event slots (including previously consumed slots), validation and package limits. No schema or backend behaviour was changed.

The preserved marketing/covered guest/uncovered guest/postcard implementations and legacy stylesheet were not edited. See [animation-contract.md](animation-contract.md).

## Validation

- Relevant API/frontend-helper regression suites: **142 passed in eight files** (auth, account form, edit, dashboard navigation, translations, owner flow, router store and settings editor).
- Foundation compilation/isolation/font tests: **4 passed**.
- API typecheck and both production build modes passed. The existing Firebase vendor-chunk warning remains.
- Owner browser checks cover **60 layouts** across 390/1440 px, BM/EN, normal/A+/200% text, plus event switching, save failure/retry, language recovery, OTP overlap/resend, creation overlap and legacy Google-handler checks. Final detailed results are in `evidence/step-02/`.
- Foundation browser checks: **16 component/preference combinations and five mocked/local submission scenarios** passed.
- Protected animation comparison: four phone/desktop/motion cases, **36 measured groups matched**. As in Step 1, only non-painted zero-width border colours are normalized; legacy external fonts were blocked and use matching fallbacks. Raw measurements are retained.
- A separate running local Worker, fresh D1 database and local R2 binding verified real server-generated OTP rejection/success, reserved-slug partial recovery without creating another wedding, wedding/event editing, cover crop/upload, upload-switch persistence after reload and separate-tab guest preview. Console email was used; no inbox email was sent. No memories were created/deleted and no customer database was used.

The browser layout/failure matrix uses synthetic HTTP fixtures; it is separate from the running-backend checks. Legacy Google sign-in was tested with an injected handler, not live OAuth. Physical iOS/Android, screen readers and inbox-provider delivery were not tested.

## Local preview and reproduction

- Normal local app: http://127.0.0.1:5186/app
- Sign-in entry: http://127.0.0.1:5186/app?intent=signin
- Screenshot gallery: `evidence/step-02/index.html` (synthetic review accounts; no login required).

The ordinary preview uses the existing local backend configuration. The temporary backend test used a separate configuration under `/private/tmp/warkah-step02-backend`, with local persistence, fake console email, no deployment routes and no Resend credentials. It did not use the existing local customer database.

```sh
npm run test:foundation
npm --prefix api test -- test/auth.test.ts test/account-form.test.ts test/edit.test.ts test/dashboard-navigation.test.ts test/couple-i18n.test.ts test/owner-flow.test.ts test/router-store.test.ts test/settings-editor.test.ts
npm --prefix api run typecheck
npm run build
npm run build:edge
```

The optional browser scripts use the same Playwright/Chromium environment variables described in `foundation.md`:

```sh
node scripts/check-owner.mjs
# Separately: requires the isolated temporary Worker and frontend proxy from the integration setup.
OWNER_TEST_BASE=http://127.0.0.1:5187 OWNER_TEST_OTP_LOG=/private/tmp/warkah-step02-backend/worker.log node scripts/check-owner-backend.mjs
```

Next: **Step 3**, dashboard body/settings/moderation/readiness. It has not started. No commit, push, merge or deployment was performed.
