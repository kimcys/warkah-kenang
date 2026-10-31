# Revamp v2: opening prompt for Claude Design

Start a **new** conversation. Attach: `docs/ui-audit/GAP-ANALYSIS.md`, the 18 images in `docs/ui-audit/gap/`, the real wedding photos (portrait and landscape), `Company Profile.pdf` and `Logo.zip` (and the seal files in `public/brand/`).

```
Redesign Warkah Kenang end to end (a Malaysian wedding memory wall: guests scan a QR and send photos, voice, video and wishes with no app or account; couples set up, approve and print; a TV shows a Live Wall; staff activate packages).

Read the attached GAP-ANALYSIS.md first. The previous design was faithful but too quiet and too boxed: plain cards, identical tall inputs, outline buttons everywhere, and motion limited to short fades. We want a full revamp that feels impressive and physical, like opening a real letter.

Keep: the brand (wax maroon #6B2119, gold only as thin lines, cream #F5EDE0, taupe #A88D72 as decoration, ink #2B1B18; Cormorant Garamond for headings and names, Jost for body; the warkah wordmark and wax seal files only, never retyped), the letter concept, Bahasa first with English second, no app and no account for guests, accessibility (44 px targets, 4.5:1 contrast, reduced motion).

Change everything else as needed, including these pages that I find boring and over-boxed:
1. Create-event form (first run): make it a guided conversation, not one long form. Large serif prompts, one or two questions at a time, a live preview of the guest page building itself, smart defaults, optional fields hidden until asked.
2. The "your event is ready" page that shows the QR: a celebration moment (the envelope opens, the seal presses), the QR on a real-looking printed card or standee, one clear next step, quiet secondary actions. Not five equal buttons.
3. The guest page (halaman tetamu): a full redesign for phone and for laptop or TV browsers (not a phone column in an empty field). Real photos, depth, a memorable opening.
4. The couple dashboard and all admin pages: lead with what needs me now and what is happening now (live arrivals, latest photos large, countdown), tools as a quiet row. Include the review queue and the day-of "room" view.
5. Ubah butiran (editor): fewer boxes, hierarchy between essential and rare fields, a persistent live preview, direct manipulation (crop the cover on the photo, drag to reorder frames, swatches for colours).
6. The couple home at /app: a shelf of invitations with cover photo, status and one primary action per wedding.
7. The staff page: search first, one result, one confirm.
8. Also the camera (full-bleed viewfinder, swipeable frames, mode tabs, strips), the wall, the send moment, the TV Live Wall start and arrivals, and the public site.

Motion: raise the ceiling. Three hero moments get big, skippable ceremonies up to 2.5 s: opening the letter (guest), sealing and sending (guest), a memory arriving on the TV (hall). Add page transitions, spring physics on gestures, depth and parallax, optional sound and haptics, animated paper, wax and ink. Everything else stays calm. Design the nine flows as continuous journeys and storyboard every transition.

Rules for forms and layout: group with whitespace, large headings and hairlines instead of a card around every group; at most one card per screen for what matters; vary the type scale and rhythm; use real photography (attached), never grey placeholders.

Deliver: a clickable prototype that runs smoothly in a phone browser (60 fps on a 3 GB phone), a design system, and per-element motion specs for a developer (trigger, property, duration, easing, reduced-motion fallback). First reply with a 10-line plan and at most five blocking questions.
```

Work through it in steps: directions, design system, guest loop, wall, couple setup, couple workspace, TV, public and staff, motion spec, handoff.
