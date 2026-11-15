# Owner editor phone preview — 15 November 2026

Fixed the uneven white right/bottom edges in the supplied screenshot. The old iframe was fixed at 390×791 with scale .7385, independently of the phone's actual available width/border sizing. The new inner screen has an explicit 390:800 aspect, no padding/border and a matching 390×800 iframe; a ResizeObserver scales the real guest viewport to its measured fractional width. Hidden-tab/open/resize/load fitting and a resize fallback are included. Cleanup disconnects observation and aborts listeners before blanking the iframe.

Added a restrained dark bezel, rounded clipped screen, cream preview stage, aligned three-view selector, clear new-tab link and Reload button. Removed redundant outer panel padding so the phone uses the available mobile width. No fake status bar/notch or guest UI replacement. Selected preview view survives editor language remounts; clicking the current view does not unnecessarily reload/replay it. View changes retain focus on the selected control. Real saved-change reload and selected-event guest links remain.

Evidence: [desktop](1440-ms.png), [phone](390-en.png), [browser geometry results](results.json). The before reference is the user's supplied screenshot and the replaced fixed-scale rules in `src/style.css`; the overrides are scoped to the owner editor in `src/styles/owner.css`.

Validation:

- Actual local owner/guest UI with isolated owner transport fixtures: **24 states** (320/390/1100/1440 × BM/EN × Welcome/Page/Wall), iframe/screen dimensions within 0.6 CSS px, aligned origins, no page overflow, real decoded guest pages, correct new-tab event link, selected controls/focus, Reload, resizing and selected Wall retention across language remount. Zero fixture mutations/page errors.
- Existing editor/API/navigation/translation selection: **78 passed, 2 failed, 80 total across 3 matched files**. Failures are the previously documented report/standee translation gaps, not editor preview regressions. A named `editor-saves.test.ts` path matched no file; no nonexistent suite is counted.
- Protected current marketing/covered/uncovered envelopes: **6/6** normal/reduced cases passed.
- API typecheck passed; foundation **4/4**; standard and edge builds passed (existing chunk-size advisory); diff check passed.

Browser validation uses Chromium phone emulation, not physical Safari/iOS/Android testing. Changes are editor-only and do not inject styles into guest documents, alter envelopes/postmarks or write settings/customer data. No commit, push or deployment.

Local app: <http://127.0.0.1:5190/app> → Ubah butiran → Pratonton (or the adjacent desktop panel).
