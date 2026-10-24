# Decisions

| Topic | Decision | Why |
|---|---|---|
| Separate repo | `warkah-kenang`, not a folder in warkah-engine | Different runtime (camera, uploads, approvals), different risk (guest media incl. children), different release pace. The card must stay light and static. |
| Shared | Event slug + Firebase project `warkah-kad` | One key per couple; separate Hosting sites so deploys never overwrite each other. |
| One app, many couples | `/<slug>` routes, one deploy | Kenang is dynamic anyway; a build per client is waste. |
| Stack | Vite + vanilla JS, Firebase SDK | No framework needed for ~6 screens; small bundle on guests' phones. |
| Language | Malay UI | Profile is BM. (The reference product is English.) |
| Approval | Guests can only add "pending"; the wall shows "approved"; the couple decides | Profile §08: guests record other people, so the couple moderates; one consent line before upload. |
| Frames | Drawn on a canvas in code (polaroid, strip cream / sage) | No licensed art; names/date come from the event. |
| Demo store | IndexedDB on the guest's own phone | Lets the whole flow run with no account; swapped for Firebase through `src/lib/store.js`. |
| Foto scope | Per Company Profile: uploads, selfie + timer, polaroid, 1-2 strips, messages, voice, wall, 14 days | Video, boomerang, 3-strips, ZIP, 30 days are Kenang Penuh. |

## Open

- Storage: Cloudflare R2 + Worker (profile's choice) vs Firebase Storage (needs Blaze). `docs/STORAGE.md`.
- `warkah-kad` Firebase project does not exist on the account yet (create, add web app, enable Firestore + Auth).
- Who sees the wall: guests (approved only) as built, or the couple only.
