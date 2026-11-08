# Couple settings

`/<event>/admin?tab=tetapan` uses one reading order on phone and desktop. Five expandable sections explain their purpose and show the last confirmed settings before exposing controls:

- Submissions and approval: upload access, publication choices, visibility example and privacy guidance. Existing approval values (`off`, `text`, `all`) and immediate saving are preserved. Closing uploads still requires confirmation; it does not extend access or hide published memories.
- Camera frames: selected frames first, the unused library on demand, reorder controls and the existing single-photo/entitlement rules. New choices require Save changes. Existing photos remain unchanged. PNG uploads/removal keep their existing immediate persistence.
- Thank-you message: optional message, character count and live text preview. Save changes confirms it; submission visibility remains governed by the normal receipt and moderation rules.
- Venue screen: optional automatic playback, static layout sketches, timing, explained display switches and optional YouTube music. Manual guest browsing is independent. Save changes before reloading an already open venue screen; previews open in a new tab.
- Couple photos: an upload action rather than a publication setting. Photos are immediately approved, count towards package capacity, and can be reviewed/removed through moderation. A failed upload retains the caption.

Sections start collapsed. `#approval-settings` opens the approval area for the setup checklist; `#settings-screen`, `#settings-frames` and `#settings-thanks` open their respective sections. Unsaved changes remain indicated in collapsed summaries. Drafts and expanded sections survive dashboard tab changes and moderation refreshes within the current page; refreshing or leaving the event returns to confirmed persisted values.

`src/lib/settings-editor.js` manages drafts for explicit saves, failures, retry, discard and undo, with overlapping writes blocked within each editor. API writes still use the existing per-event settings queue. A failed response is described as unconfirmed; it does not prove the server rejected the write. Retrying the same settings patch is safe. Changing approval never approves existing pending memories or makes private memories public.

Demo changes stay in browser storage. Its upload switch is read back into the bundled demo config on navigation/reload; it never writes to a real event. Legacy event capabilities still determine which controls are available.

Validation: unit tests cover saved/draft isolation, explicit persistence, failure/retry, overlap prevention and undo failure. Existing API tests cover moderation, settings merging, frame rules and venue-screen validation. Browser checks use mocked saves for editing/failure scenarios on 320px, 390px, desktop and large text. The running local couple account is verified read-only; no real settings or memories are created or modified for verification.
