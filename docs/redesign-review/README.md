# Warkah UI redesign review pack: owner/public/staff baseline

Open `index.html` directly, or serve this directory on localhost. No sign-in is needed for this **review pack**. The real app’s authentication and roles are unchanged.

- **Current UI:** editable HTML snapshots in `pages/`, shared CSS in `assets/current.css`, full-page JPEGs in `screens/`.
- **Navigation:** the index links every captured screen; owner/dashboard/editor/QR tabs in snapshots route to other captures. `navigation.html` maps the existing route hierarchy. Native disclosures remain usable.
- **Coverage:** public marketing/legal, sign-in, first-event setup, account/editor, event dashboard, expanded settings, review states, billing, QR/album/report tools, staff activation and legacy Studio. **83 page states, 332 screenshots and 332 HTML previews.** The manifest records the exact page/state/device/language combinations and any capture limitations.
- **Languages/devices:** Bahasa Malaysia and English; phone 390px and desktop 1360px. The index switches between variants.
- **Multicultural scope:** `multicultural-event-plan.html` explains broader wedding support, optional ceremony presets, event-versus-moment structure, wording, multilingual names, package compatibility and a phased general-event model. This is a plan, not implemented functionality.
- **Expanded guest scope:** guest views now belong to the redesign. `guest-experience-plan.html` contains the source/browser audit and continuous capture, strip, framed clip and caption requirements. The separate `warkah-guest-review.zip` contains 44 guest screenshots across 22 states, keeping each upload below 30 MB. The 332 captures in this baseline remain owner/public/staff references.
- **Proposal:** `proposal.html` shows an optional management-layout and typography direction with a font switch. It is a concept, not a product change.
- **Notes:** each index card has a redesign-notes field saved only on this device. Browser-storage restrictions can prevent notes from persisting when opened as `file://`; localhost is more reliable.
- **Preserve features:** read `feature-inventory.md` before changing the UI. It explicitly includes Polaroid, custom PNG frames and every venue-screen setting, even where the current demo omits them.
- **Upload size:** the ZIP stays below 30 MB by sharing repeated embedded images between HTML previews. All 332 screenshots, all 332 HTML previews and the planning documents are retained. Image pixels and screenshot quality are unchanged. Keep the extracted folder together so its shared assets remain available.

## What these HTML files do

They preserve the rendered DOM, input values, selected states, SVG/canvas visuals, local images and current CSS. They are designed for copying, editing and comparing layouts. They are **static references**, not a runnable copy of the backend. Payments, uploads, moderation and saving are not connected; use the review selector for their captured states. Guest preview iframes are replaced with a scope note in HTML; screenshots keep the contextual owner preview.

Every authenticated/staff screen was rendered with **invented, isolated browser fixtures**, not a privileged live session. No account role, live event or payment was changed. No session cookies or access tokens are included. Legacy Studio uses a local browser-only store stand-in.

## Recommended direction

Use **Tailwind CSS + shared Warkah components** for the redesign, keeping the existing Vite/vanilla-JS behaviour. Tailwind has an official Vite integration. Share tokens and basic components across guest and management screens, with deliberate layout roots and a Preflight audit to prevent unintended regressions during migration.

Ionic is an option when native-style iOS/Android UI, app navigation and device integration are product goals. It supports web components, but introduces another component/theming/navigation system to reconcile with the existing app. For this browser-based wedding dashboard, I recommend defining the information architecture and component set first. Tailwind does not supply accessible behaviour by itself: preserve native controls and implement/test focus, keyboard and dialog semantics in shared components.

**Fonts:** Plus Jakarta Sans for forms, labels, guest instructions, navigation and tables; Cormorant Garamond for selected public/event display headings. Keep the real Warkah wordmark artwork. Use 16px body, 14px supporting text, 28–32px management page titles, line-height around 1.5–1.7. Inter is a possible denser staff-table alternative; compare it before introducing a third family. Test native-script fallbacks and canvas/export typography as part of the guest work.

**Layout:** a consistent event-management shell, persistent selected-event context, visible six-section navigation, breadcrumbs to My events, one primary action, 24–32px section spacing, 600–720px form columns, lightweight lists instead of nested boxes. Public marketing can remain more editorial. Guests use a dedicated continuous capture workspace and shared memory cards, without the management sidebar. Keep cream/maroon, warm white surfaces and gold as restrained rules/accents.

Official references: [Tailwind + Vite](https://tailwindcss.com/docs/installation/using-vite), [Ionic](https://ionicframework.com/docs), [Plus Jakarta Sans](https://github.com/google/fonts/tree/main/ofl/plusjakartasans), [Cormorant Garamond](https://github.com/google/fonts/tree/main/ofl/cormorantgaramond).

## Rebuild

The capture scripts are in `scripts/design-review/`. Run against a local Vite frontend only. `fixture.mjs` blocks real API access and creates sample owner/staff responses; the capture refuses non-loopback origins. `capture.mjs` currently uses the installed Playwright/Chrome paths on this workstation; `REVIEW_CHROME` can override Chrome and `REVIEW_PLAYWRIGHT` can point to another installed playwright-core module. Generated assets/screenshots are reference artifacts and are not imported by the production build. Nothing in this pack is deployed.


```bash
# With the frontend running locally at port 5180:
node scripts/design-review/capture.mjs
node scripts/design-review/finalize.mjs
node scripts/design-review/build.mjs
node scripts/design-review/render-plan.mjs
node scripts/design-review/render-plan.mjs guest-experience-plan
python3 scripts/design-review/package.py
python3 -m http.server 5182 --bind 127.0.0.1 --directory docs/redesign-review
```

Run one capture process at a time; it already uses three isolated browser workers internally.
