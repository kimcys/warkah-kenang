# Warkah for different weddings and other celebrations

Status: research and redesign plan only. No application, package, database, guest layout or deployment changes are made by this plan. The latest design scope includes guest views; see `guest-experience-plan.html` for the guest audit and requirements.

## 1. Recommendation

Warkah can support Malay Muslim, Chinese, Indian, mixed-tradition and other weddings using the same memory platform. Start by broadening wedding/engagement setup and copy. Build a genuinely general-event product as a second phase, rather than claiming that changing a few labels supports birthdays, organisations and every other event.

The useful product distinction is **what people are celebrating and which ceremonies they want**, not their ethnicity. Make ceremony presets optional, editable and combinable. Do not require a religion/ethnicity field, infer it from a name, or tie it to pricing, privacy, palette choices or feature access.

The customs supplied are useful examples, not universal checklists. The Indian list combines practices associated with different Hindu/regional traditions; it does not represent all Indian weddings. Families may use Sikh, Christian, Muslim, civil or mixed ceremonies, and may omit or adapt customs. Chinese and Malay families also vary. Heritage references document evolving Malay customs and distinct Hindu/Sikh ceremonies; Malaysia's Penang tourism body explicitly presents multicultural wedding options. Let the hosts choose their own wording and programme.

## 2. What the repository already supports

| Capability | Current implementation | Redesign implication |
| --- | --- | --- |
| Event naming | API accepts a custom event name; setup already has a custom choice | Tea Ceremony, Wedding Banquet or Mehendi can already be event names |
| Memories | Photos/strips, captions, wishes, voice/video, reactions/comments | Reuse the same platform across traditions |
| Control | Moderation, private memories, upload access, custom PNG frames, venue screen | No need for separate ethnic versions of these features |
| Dates/locations | Each event can have its own date, time and location | Support separate celebrations with actual event settings |
| Buying | Free: one event, three total stored memories, three-day access; paid: one or two events, 14-day access per event | Preserve current package IDs, prices, limits and billing semantics |
| Identity | Two required partner names and repeated `first & second` rendering | Works for many weddings; not a general host/title model |
| Setup | Akad Nikah, Resepsi, Bertandang and Akad & Resepsi presets | Broaden presets and allow custom/mixed choices |
| Language | BM and English interface; names are text fields | Language choice must be independent from ceremony style |
| Links | ASCII guest slugs and auto-generated name-based hashtags | Native-script display names must not depend on transliterating the guest link |

Evidence: `src/lib/create-wizard.js`, `src/lib/account-form.js`, `api/src/lib/validate.ts`, `api/src/lib/rows.ts`, `api/src/lib/views.ts`, `api/src/lib/text.ts`, `shared/slugs.ts`, `shared/packages.ts`, `src/lib/frames.js`, `src/screens/standee.js`, `src/screens/keepsake.js` and `src/lib/reel.js`.

## 3. Celebration, event and moment are different things

- **Celebration/project:** the overall occasion and its owners. For example, Daniel & Mei's wedding. This corresponds to the current wedding-level account record.
- **Event/memory wall:** a managed date/location context with its own QR, wall, moderation and access window. This corresponds to an existing package event slot.
- **Programme moment:** an optional label or agenda segment inside an event. It does not automatically create a new QR, wall, access window or billable event. This is a proposed feature, not current functionality.

Example: Daniel & Mei's wedding → Tea Ceremony event → family arrival, serving tea and family portraits. A separate Wedding Banquet event could contain entrance, dinner and Yam Seng. A host may prefer one shared wall instead; that choice must be explicit.

Thali tying and Sapthapadi are not automatically two separately charged events. Similarly, a hantaran exchange or toast need not become a new event record. Do not silently turn the supplied cultural list into an event-per-ritual checkout.

## 4. How the supplied customs fit

These are suggested product mappings, not prescribed ceremonial order or religious instructions.

| Host-selected context | Possible event names | Possible moments/prompts within a wall |
| --- | --- | --- |
| Malay Muslim wedding/engagement | Merisik, Meminang, Pertunangan, Akad Nikah, Resepsi/Kenduri, Bertandang | Hantaran exchange, family arrival, bersanding, family portraits, feast memories |
| Chinese wedding | Guo Da Li/Betrothal, Tea Ceremony, Wedding Banquet | Gatecrashing, serving tea, family portraits, entrance, Yam Seng/toasts |
| Indian wedding | Nichayathartham/Engagement, Mehendi, Sangeet, Wedding Ceremony, Reception | Host-selected mandap rituals, thali/thaali tying, Sapthapadi, family blessings |
| Other or mixed weddings | Civil Ceremony, Church Wedding, Sikh Wedding, Reception, Custom name | Any optional, editable host-selected moments |
| Later general-event phase | Birthday, Anniversary, Graduation, Reunion, Corporate Dinner, Community Event, Custom | Programme labels and prompts that match that occasion |

Keep the host's spelling and preferred names. Do not pre-tick all rituals. Do not make a particular religious ceremony, family role, song or blessing compulsory. Offer examples and let the host remove every example.

## 5. Proposed owner setup

1. **Occasion / Jenis sambutan:** wedding or engagement in the first release; broader occasions when the generic host model is ready.
2. **People / Nama yang dipaparkan:** partner display names for weddings, with optional full/native-script names. Later, one person, multiple hosts or an organisation must be legitimate options.
3. **Event basics / Butiran majlis:** custom event name, actual date, time, venue and stable guest link. Keep this short and preserve current event selection.
4. **Optional ceremony starter / Cadangan acara:** searchable ceremony examples, Mixed/custom and Skip. Choosing one suggests an editable title, greeting, photo prompts and optional programme labels. It must not change saved dates, settings or entitlements.
5. **Preview and confirm / Semak dan sahkan:** show exactly what will be created, how many independent walls it uses, the selected package allowance, and actual access/expiry rules.
6. **Readiness:** reuse details, approval, test-memory/caption, QR scan and optional venue-screen checks. Ritual completion does not become part of the technical readiness score.

Presets are shortcuts, not extra mandatory form steps. An experienced host should be able to select Custom/Skip and finish with names, an event name and its date.

## 6. What belongs in the UI redesign

| Page/area | Planned change |
| --- | --- |
| Marketing | Show representative wedding examples, including mixed/custom celebrations; use neutral primary copy; retain culture-specific examples as examples |
| My events | Keep the familiar account → selected event → dashboard structure; use the actual event title and hosts |
| Creation wizard | Replace the Malay-only starter list with optional ceremony starters and clear custom naming |
| Details/Look/Events | Separate event name, host display names, interface language, visual palette and optional ceremony/programme choices |
| Setup checklist | Preserve the existing technical preparation steps for every tradition |
| Settings | Keep all approval, upload, Polaroid/PNG/frame, thank-you, music and playback controls; ceremony choice does not unlock or hide features |
| Quiz | Optional “Teka pasangan / Guess the couple” for weddings; later “Kuiz majlis / Event quiz” for other occasions; do not seed irrelevant questions automatically |
| QR, album, report, reel | Read the same display-title/host data instead of independently hard-coding `first & second` or a wedding heading |
| Staff | Search by event title, hosts, email and slug; preserve ownership, activation confirmation and current package offers |
| Billing/pricing | Keep 1/2 event products; examples can include Tea Ceremony + Banquet or Ceremony + Reception; rituals are not automatically event slots |
| Emails/exports/help | Audit wedding-only labels and use context-appropriate wording without changing receipt, moderation or retention facts |

Put optional programme/moment editing inside the existing Events/Details area. Avoid adding a new top-level dashboard section for every culture or ritual. Keep the six main dashboard sections familiar.

Use a short primary form with optional ceremony suggestions revealed on demand, not a screen full of culture cards and ritual checkboxes. Keep the cream-white foundation across themes, the existing palette choices including Royal Gold, and Custom as the last choice. Hosts choose any palette, frame, greeting or music independently of the ceremony starter. Do not automatically assign colours, religious symbols or decorative motifs based on a tradition. The envelope can remain Warkah's shared brand concept, while hosts choose appropriate wording and imagery.

## 7. Copy examples

| Purpose | Bahasa Malaysia | English |
| --- | --- | --- |
| Neutral marketing | Setiap majlis, kenangan yang bermakna. | Every celebration, memories that matter. |
| Template choice | Pilih cadangan acara (pilihan). | Choose a ceremony starter (optional). |
| Flexible choice | Campuran / Susun sendiri | Mixed / Create your own |
| Display title | Nama yang dipaparkan | Display title |
| Wedding people | Nama pasangan | Partner names |
| General-event people, later | Nama hos / penganjur | Host / organiser name |
| Neutral greeting | Terima kasih kerana meraikan bersama kami. | Thank you for celebrating with us. |
| Neutral prompt | Kongsi satu kenangan atau ucapan. | Share a memory or a wish. |
| One shared wall | Satu dinding kenangan untuk semua acara ini. | One shared memory wall for these moments. |
| Separate events | Pautan dan dinding berasingan bagi setiap majlis. | A separate link and wall for each event. |

Religious greetings/blessings can be offered as host-selected copy, never assumed from ethnicity or imposed on all events. Programme names and submitted memories should not be machine-translated simply because the interface language changes.

## 8. Data and compatibility plan

**First release — broader weddings:** retain existing wedding/event IDs, routes and partner fields. Add optional preset metadata only where useful. Native/custom event names already fit the existing event API. Stored weddings keep their current content unless an owner explicitly edits it. A preset must not rewrite an existing welcome message, palette, privacy setting or quiz.

**General-event release:** plan additive fields such as `occasionType`, an optional explicit `displayTitle`, and a host list with optional roles. Expose a single rendering adapter for title/host text. Do not just make the second name disappear in the form: current API validation and database shape still assume two partners, and many frame/export functions concatenate them.

A possible future read model is `displayTitle ?? legacyPartnerNames.join(' & ')`. Store an explicit title only when the host overrides the derived title, so later partner-name edits do not leave an unnoticed stale title. The exact generic creation schema and legacy non-null partner-field migration need a deliberate implementation design; never insert fake partner names just to satisfy old validation.

Optional programme moments can initially be ordered labels for an event. A future memory-to-moment association would require its own persistence, validation, event ownership and duplicate/retry tests. Adding a moment must not consume or grant an event slot. Separate walls remain separate entitlement-controlled events.

Keep the current `preview`, `foto`, `penuh` package IDs and stored orders. Do not rename database tables, URLs or package IDs merely to make labels more generic.

## 9. Language, typography and exports

- Keep interface language separate from event style. Phase one remains BM/English unless additional translations are explicitly commissioned and checked.
- Allow native-script display names. Current text fields are not ASCII-only, but links/hashtags have ASCII restrictions; offer a safe editable Latin link or generated code without losing Chinese/Tamil display names.
- Plus Jakarta Sans and Cormorant alone are not a complete Chinese/Tamil font strategy. Plan suitable script fallbacks, for example Noto Sans SC and Noto Sans Tamil, and test glyph rendering and wrapping before selecting fonts.
- Verify browser text, Polaroid/strip canvas output, custom frames, QR sheets, albums, reels and emailed titles. A name displaying on the page does not prove it renders in a downloaded image.
- Test long names, multiple scripts, IME input, optional full names, composed characters and clipping. Do not auto-uppercase or truncate names as a cultural shortcut.

## 10. Dates, privacy and package decisions

The current products support one or two events, not unlimited multi-day ceremonies. Access expires using each event's actual date and package access window. Ceremonies weeks or months apart cannot be promised one uninterrupted wall without deciding how access should work. A programme label does not extend access.

Current free limits remain three total retained memories for one event and three days after its date; paid events retain 14-day access. Do not change these in a design-only pass or quietly re-date an event when a preset is selected.

A one-QR/shared-wall choice shares that event's current access and publication rules. Separate events provide separate wall contexts but are not automatically invitation-only. Existing event links/codes can be opened by people who have them during access. If hosts need restricted family-only ceremonies, design real access controls before making that privacy claim. Per-memory privacy and approval stay exactly as implemented.

## 11. Phased implementation and acceptance

1. **Agree the structure and copy:** review optional starters and the event-vs-moment distinction with representative hosts. Confirm that the first launch means broader weddings, not an unbuilt general event product.
2. **Design owner and guest screens:** occasion-aware setup, optional starters, custom/mixed choice, editable copy, full setting parity and a clear event-count summary. Use the companion guest plan for continuous capture navigation, safe strip editing and consistent framed media/captions.
3. **Implement broader wedding support:** reuse event naming, moderation, package and upload behaviour; add minimal optional metadata. Keep existing wedding links and memories unchanged.
4. **Add optional programme organisation:** only when hosts need it; test that programme labels do not create billable events or change expiry.
5. **General occasions:** introduce legitimate single-host/organisation schemas and a common display adapter, then audit dependent outputs.
6. **Consider more languages/templates:** based on real demand and reviewed copy, independently from ethnicity.

Acceptance scenarios: Malay Akad + Reception, Chinese Tea + Banquet, Indian ceremony with selected moments, mixed/custom wedding, unchanged existing wedding, optional skipped presets, BM/English independent of style, Chinese/Tamil names in exports, preserved Polaroid/PNG/music controls, one-vs-two wall allowance, pending/private submissions, offline retry identity and expiry unchanged. In the later phase, add birthday with one host and corporate event with an organisation, without fake partner data.

## 12. Expanded guest-page scope

The latest request includes guest views in the visual redesign and supersedes the earlier guest exclusion. Preserve the envelope identity, routes and functional rules while redesigning capture, browsing, confirmations and connected guest tools according to `guest-experience-plan.html`. Apply culture-neutral copy and shared title/host data consistently across guest pages and exports. General-event support still needs the deliberate schema work described above; a new layout does not make an organisation compatible with two required partner fields.

## 13. Decisions before implementation

- Launch broader weddings first, or also fund single-host/general events now?
- Keep current one/two independent walls and add programme moments, or define a new multi-event product later?
- Are programme moments only organisational labels, or must submitted memories be assigned to them?
- Are BM/English sufficient at launch, with native-script names, or are complete extra interface languages required?
- Is the current link-access model enough for family-only ceremonies, or is restricted access required?

## Research references

The feature/data assessment comes from the repository. The structure, UI and implementation phases above are recommendations, not claims that those features already exist.

- [National Library Board: Malay-Muslim Weddings — Keeping Up with the Times](https://biblioasia.nlb.gov.sg/all-sections/vol-17-issue-2-jul-sep-2021-malay-weddings/) — adaptation and variation in Malay wedding customs.
- [National Museum of Singapore / Roots: Wedding celebrations at home](https://www.roots.gov.sg/collection-landing/listing/1066436) — family tea-ceremony context; search-index text was available, while direct page access presented a JavaScript challenge.
- [Penang Global Tourism: Wedding tourism](https://www.mypenang.gov.my/wedding-tourism.php) — Malaysian multicultural wedding positioning.
- [Penang Wedding Tourism: Indian wedding theme](https://www.penangweddingtourism.gov.my/indian-wedding-theme/) — locally described ceremony examples and explicitly optional/customised itinerary elements; not a universal checklist.
- [National Integration Council / heritage handbook: Who's Your Neighbour?](https://isomer-user-content.by.gov.sg/98/86474f7e-5dec-4de7-8666-c54e80fedffe/NIC-whos-your-neighbour.pdf) — distinctions between culture and religious practice, including Sikh ceremony examples.
