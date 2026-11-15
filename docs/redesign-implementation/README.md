# Warkah redesign study and implementation prompts

The requested study is complete. **Steps 01–12 are complete for local automated acceptance; physical-device and live-service checks remain open.** See [acceptance.md](acceptance.md) for the final report, evidence, deferred features and verification boundaries. See [progress.md](progress.md), [foundation.md](foundation.md) and [owner-experience.md](owner-experience.md) and [dashboard.md](dashboard.md), plus [memory-card.md](memory-card.md) and [capture.md](capture.md), plus [strip-editor.md](strip-editor.md) and [submission.md](submission.md), plus [guest-browsing.md](guest-browsing.md) and [venue-tools.md](venue-tools.md), plus [marketing-buying.md](marketing-buying.md) and [staff-studio.md](staff-studio.md), for scope, validation and previews. The original archive is unchanged. Step 4 adds migration 0014, applied only to an isolated temporary test database.

Open `index.html` directly for the offline reader and copy buttons, or use [the local planning reader](http://127.0.0.1:5185/). It can copy each step together with the shared contract. `warkah-implementation-prompts.zip` is a small planning-only pack; it does not duplicate the large original design archive.

Start with:

- `study.md`: archive assessment, source mapping, implementation decisions and verification limits.
- `animation-contract.md`: the owner's protected existing marketing/guest envelope and stamped postcard/Peti kenangan requirements.
- `compatibility-gaps.md`: prototype assumptions that must not become production behaviour.
- `board-map.md`: every one of the 87 boards mapped to the current code.
- `prompts/00-shared-contract.md`: paste once into the coding-agent conversation.
- `prompts/01-...md` through `12-...md`: run one step at a time after choosing to begin implementation.
- `all-prompts.md`: the contract and all numbered prompts together for copying.

The design's 11 stage numbers describe canvas organisation. The 12 implementation steps follow code dependencies; they are not a one-for-one renaming of those design stages.

| Step | Scope |
| --- | --- |
| 1 | Tailwind foundation, reusable components and animation baselines |
| 2 | Owner shell, final sign-in, account/create/edit |
| 3 | Dashboard, full settings, moderation and readiness |
| 4 | Media presentation/metadata contract and shared memory card |
| 5 | Persistent four-mode capture with real media lifecycle |
| 6 | Non-destructive strip editor and latest-result rendering |
| 7 | Real submission/recovery and protected postcard ceremony |
| 8 | Guest arrival/envelope, browsing/viewer and connected pages |
| 9 | Venue presentation, QR/print and downloads |
| 10 | Marketing, pricing and real buying flows, preserving original hero motion |
| 11 | Modern staff and legacy Studio |
| 12 | Full integration, regression and acceptance handoff |

For each step, read the previous progress result, inspect the specified boards/current files, implement only that step and finish its checks. Keep the archive immutable. Nothing in these prompts authorizes deploying, pushing or modifying live data.

## Study verification

- Inspected archive inventory, all board content and supplied handoff/state files.
- Rendered all 87 boards locally at their declared canvas dimensions; no script errors or canvas overflow observed.
- Examined 92 guest screen states: 23 screens × phone/desktop × BM/English; no script errors, horizontal page overflow or unloaded visible images in those snapshots.
- Exercised all four capture mode selectors and checked result markup: the four-mode UI persists; the new result board has no existing postcard animation.
- Compared prototype rules with the current route, storage, approval, privacy, frame, package, billing, Studio and animation implementations.
- External font requests were blocked for isolation, so browser renders used fallbacks. Physical cameras/devices, real uploads, screen readers, full user/browser zoom and exports were not verified.
- The bundle's own “Verified” labels refer to prototype tests. They do not prove application/backend functionality.

The original design preview is served locally from an isolated temporary extraction at port 5184. The planning documents have their own local preview; neither server is a deployment or an application implementation.

If the planning server stops, run `python3 -m http.server 5185 --bind 127.0.0.1 --directory docs/redesign-implementation` from the repository root. The original design server uses a temporary extracted copy and may need to be recreated from the unchanged ZIP after a restart.
