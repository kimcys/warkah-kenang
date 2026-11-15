# Step 1 foundation

Implemented locally on 9 November 2026. This step added the build/style foundation and reusable primitives without replacing existing screens. Subsequent owner-screen changes are recorded in [owner-experience.md](owner-experience.md); see [progress.md](progress.md) for current implementation status.

## Build and scope

- Tailwind **3.4.17**, PostCSS and Autoprefixer are development dependencies. `tailwind.config.js` and `postcss.config.js` use ESM.
- Utilities use `tw-` and require an ancestor `.wk-ui`. Component selectors are also scoped to `.wk-ui`.
- Preflight is disabled. The small PostCSS adapter scopes Tailwind's transform/ring variable initializers, including backdrop defaults. It never edits legacy animation selectors.
- Content scanning includes `index.html` and `src/**/*.{js,html}` only. A finite list retains the 55 handoff component classes while screens migrate. ZIPs, docs and exported review HTML are not scanned.
- `src/styles/guest-components.css` is the adapted Stage 11 presentation layer. Its global motion/focus rules were removed, canonical `botani`/`marun` attributes replace prototype aliases, captions can wrap, and frame footers can grow with text. It supplies styles, not a new memory viewer or media implementation.
- `src/styles/redesign.css` provides shared tokens, component additions and the review layout. Only a screen that opts into `.wk-ui` receives the redesign typography/reset.

This adapts the handoff to the existing app using Tailwind's documented [prefix/selector configuration](https://v3.tailwindcss.com/docs/configuration) and [disabled Preflight](https://v3.tailwindcss.com/docs/preflight).

## Fonts and themes

New components use self-hosted Plus Jakarta Sans (400–700) and Cormorant Garamond (normal 500–600, italic 500). Cormorant uses the CSS alias `Warkah Display`, so new faces cannot change existing `Cormorant Garamond`/Jost artwork, canvas exports or ceremonies. The six WOFF2 subsets total about 165 KB. Licences and provenance are in `public/fonts/`.

The scoped stacks include Noto and platform Chinese/Tamil fallbacks. Chinese and Tamil text was visually inspected in the desktop Chrome review; fallback availability depends on the operating system. This is not native-speaker or cross-platform typography approval.

The page/sheet remain cream-white. Brand action tokens are maroon/gold by default. Set `data-event-theme` on a `.wk-ui` root to derive action/accent tokens from the existing `--ink`/`--accent` variables. Stored theme IDs, Royal Gold, custom-colour ordering and the old `--body`/`--serif` variables are unchanged.

## Components

Import from `src/lib/ui.js`. Render within a `.wk-ui` root; `uiDialog` supplies its own root because it is mounted on `document.body`.

| Helper | Contract |
| --- | --- |
| `uiButton(options)` | Returns a native button with `.update({label, disabled, busy, busyLabel})`. Native disabled and ARIA busy/disabled states agree. Caller owns async work. |
| `uiField(options)` | Returns `{el, input, setError, setDisabled}` for input/textarea/select. Label, hint and error IDs remain connected; clearing an error preserves the value. |
| `uiStatus(options)` | Returns `{el, update}` with factual, text-only live status and a semantic tone. |
| `uiSaveIndicator(options)` | Returns `{el, update}` for idle/saving/saved/error, with optional retry. It never claims saved on a timer; the persistence controller must update it. |
| `uiDialog(options)` | Returns `{el, open, close, destroy}`. Uses native modal/inert behaviour plus Tab containment, Escape, safe initial focus and opener focus restoration. |
| `uiMenu(options)` | Returns `{el, trigger, open, close, destroy}`. Arrows/Home/End skip disabled items; Escape/Tab/outside interaction close it. It fits the viewport and removes global listeners on close/disposal. |

Call dialog/menu `destroy()` from the owning screen's existing cleanup. Do not replace `ctx.mount` with a second disposer accidentally; compose cleanup when adopting components in later steps.

BM/EN component strings use the existing `t()` registry. The review uses the existing BM/EN and A+ controls and motion preference. No new preference keys or `.rm` class were introduced. Only the review page writes its existing device preference keys; it does not save event settings.

## Local review and commands

The isolated development server currently runs at **http://127.0.0.1:5186/papan?foundation**. The component review is development-only; the existing `/papan` board still works, and production routes do not expose the new review screen.

To restart from the repository root:

```sh
VITE_API=1 npm run dev -- --host 127.0.0.1 --port 5186 --strictPort
```

Restart an already-running Vite process after adding the new PostCSS configuration. The review page needs no running backend. Account/API operations still need the usual local backend; the browser regression test intercepts its own requests.

```sh
npm run test:foundation
npm --prefix api test -- test/sampul-foundation.test.ts test/frames.test.ts test/couple-i18n.test.ts test/settings-editor.test.ts test/approval-setting.test.ts test/router-store.test.ts test/outbox.test.ts test/setup-progress.test.ts
npm --prefix api run typecheck
npm run build
npm run build:edge
```

The optional browser check uses an available Playwright installation and Chromium; no browser framework was added as an application dependency:

```sh
WARKAH_PLAYWRIGHT_MODULE=/absolute/path/to/playwright-core/index.mjs \
WARKAH_CHROME=/absolute/path/to/chromium \
FOUNDATION_BASE=http://127.0.0.1:5186 \
npm run check:foundation
```

When `playwright` and its browser are already resolvable, omit the first two variables. `FOUNDATION_OUT` optionally changes the output directory. The script accepts loopback URLs only and uses isolated browser contexts; it does not send writes to a backend.

## Validation and limits

- **4/4** foundation compiler/isolation/font tests passed.
- **138/138**, eight existing regression suites passed.
- API typecheck, normal production build and API-enabled production build passed. Vite retains the existing large Firebase chunk warning.
- **16** browser component states passed: 390/1440 px × BM/EN × normal/A+ text × normal/reduced motion. Checks cover validation, draft retention, busy/disabled controls, safe text insertion, modal focus, menu keyboard/edge positioning, save retry, event colours, local fonts, transforms and horizontal overflow.
- **5** submission checks passed using real UI handlers with mocked HTTP receipts or isolated local demo storage: pending, published, reduced-motion pending, queued failure and device-only demo. No postcard before receipt; none for queued/reduced outcomes. These are not real-backend upload checks.
- Original captures were made before adding styles. A controlled comparison disabled only the new stylesheet for the reference, decoded eager images and settled unrelated entry transitions. Four phone/desktop/motion cases matched across 36 measured groups: animation geometry, fonts, colours, state sequences and exported timings. Comparison ignores only the colour component of a non-painted `0px none` border; raw measurements and that normalization are retained in `evidence/step-01/`.
- The old marketing, hero-open, no-cover envelope, postcard helper, create receipt integration and legacy stylesheet were not edited.

External legacy font requests were blocked during isolated animation comparisons, so those images use matching fallback fonts. New locally hosted fonts loaded successfully in component checks. Real cameras/microphones, physical iOS/Android, screen readers, a real backend and media exports were not tested. Those checks remain necessary when their flows migrate.
