# Step 08 — Guest landing, gallery, manual viewer and connected tools

Read and follow `docs/redesign-implementation/prompts/00-shared-contract.md`, `study.md` and `animation-contract.md` first. Use the supplied ZIP as reference; inspect the current implementation before editing.

Visual references: S10 guest journey; S11 corrections; S9 shared viewer.

Apply the new guest layout to arrival, event-code entry, event selection, home/create entry, gallery/viewer, comments/reactions, wish/voice and quiz. Preserve the original guest envelope opening for both covered and no-cover events, including its photo handoff, skip and visit behaviour. Reuse current go/store/navigation rather than canvas deep links.

Open the exact recent memory tapped on the home page. Retain gallery filter/scroll/opened item through viewer, comments, explicit slideshow and quiz. Keep manual browsing default with visible arrows/count, swipe, keyboard, Escape and focus return. Reuse shared card/subtitles/transcript and keep comments in context. Public lists exclude private/hidden/pending; device-local own receipts have honest status/retention and no unverified full-media fetch.

Keep challenges, couple memories, hashtag copy, sound control, notices, empty/closed/expired states and recovery entry. Respect real code lookup differences: API-generated code is not universal hashtag search. Do not bypass sealed guest access because the prototype shows an ended-access gallery. Retain local recovery without reopening server access.

Language/A+ changes must retain drafts and reading position. Keep all existing reactions/comments/quiz behaviour and separate autoplay. New navigation may not mix events or retries. Leave package/general-host schema unchanged. Check that arrival and successful submission animations from the shared contract remain intact after layout changes.

Primary code to inspect: src/screens/landing.js; hub.js; join.js; wall.js; quiz.js; status.js; src/lib/memory-viewer.js; wall-player.js; mine.js; challenges.js; demo-samples.js; hero-open.js; envelope.js.

Validation: Landing with/without cover, code lookup, event isolation, own pending/private receipts, selected-memory open/return, reactions/comments/keyboard/focus/long captions/subtitles, explicit autoplay, sealed states and local recovery; browser BM/EN phone/desktop/large text/reduced motion.

Mandatory preservation: the existing marketing/guest envelope openings and every guest receipt-driven postcard stamp/drop into **Peti kenangan** survive this step, even where the new design omits them. Keep all work local; complete only this step and do not commit, push, merge or deploy.

Finish with implemented scope, test/build/browser results, limitations, preview links and the progress entry for the next step.
