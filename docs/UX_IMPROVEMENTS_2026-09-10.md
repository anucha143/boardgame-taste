# UX improvements — 10 September 2026

Implemented the follow-up to [the UX review](./UX_REVIEW_2026-09-09.md), using the existing React/Base UI/Supabase setup. No new dependencies, paid services, database migrations or AI requests were added.

## Changes

- **Settings:** the Save action awaits its own persisted account snapshot. Success from an unrelated sync does not confirm this form. Failures preserve the draft and permit retry. Edits made during a save remain dirty afterward. Only modified fields are submitted, preserving independent avatar updates.
- **Unsaved edits:** visible dirty/saving feedback; browser unload and ordinary link navigation warn while edits are unconfirmed. Account changes invalidate outstanding form completions and reset the draft. This is not a universal interception of every SPA history/back action.
- **Saved games view:** status/search/sort/layout are represented in the current URL, so returning through browser history restores that view. Sort and layout preferences are stored per account. Browser storage failures use an in-memory fallback. Search text is not copied into persistent preferences.
- **Missing game information:** saved entries remain visible by game ID, with an explanation and a retry action. Unknown titles remain explicitly unclassified during a text search; they are not presented as confirmed title matches. Empty metadata no longer makes a saved entry disappear.
- **Game-night choice:** optional player count and time limits apply to the random pick. Missing required details exclude a game from that pick. Time uses the upper duration estimate, and the result explains the selected constraints.
- **Tonight's shortlist:** up to 12 saved games can be kept in this browser under the current account. It is not added to public profiles or synchronized across devices. Removed library entries are omitted from the visible shortlist. Shared voting remains outside this implementation.
- **Undo:** the latest status change can be undone from a persistent, dismissible notice, including when the original card disappears under a filter. Undo preserves other games and refuses to overwrite a later edit or a conflict reload. It follows the existing account synchronization path.
- **Empty profiles:** owners receive shelf/visibility shortcuts; visitors receive a clear empty state. Profiles without games or recent plays use a compact layout instead of a long, mostly empty main column.
- **Shared taste:** signed-in visitors can see overlapping public interests. The comparison is hidden when their own profile/interests are private. No hidden library content or invented compatibility score is used.
- **Category browsing:** six category chips wrap instead of requiring a long horizontal scroll. The selected category stays visible. A searchable dialog provides the available category names. These names come from the current loaded results, not a newly fetched complete BGG taxonomy.
- **Coverage:** the existing partial-catalog notice near the result count remains. The category dialog also explains that filtering depends on available details; no completion date or complete BGG coverage is promised.
- **Invitation games:** choose up to six games from the owner's chosen collection, or from visitor-visible favorites. The exact PNG preview reflects the selection. The chooser loads names in batches of 24, and its search explicitly covers loaded names to avoid silently fetching an entire large library at once.

## Verification and limits

The focused suite covers remote-save promises, failure/dirty states, undo conflicts, persisted controls, isolated shortlists, missing game rows, time filtering, public-interest guards, category selection and invitation selection. Production builds continue to use the explicitly selected BoardgameTaste Supabase project.

Browser tests exercise the packaged client on desktop and at 320px, including keyboard category selection, invitation selection/PNG generation and an automated accessibility scan of the sharing dialog. They use mocked API data and do not claim a full authenticated production or whole-site accessibility audit. Production smoke checks verify release assets and public endpoints without editing a real user's saved games or creating reports.

Delivery: 38 focused unit/component/store tests and 12 packaged browser tests passed. Typecheck, targeted ESLint, production build, UTF-8 checks and free-tier bundle checks passed. The sharing dialog had no serious/critical axe findings in the tested desktop/mobile states; its mobile screenshot was inspected. Graphify was updated. Static assets total 4,893,098 bytes against the existing 5 MiB budget; Worker gzip is 18,893 bytes against 32 KiB.

Production version `bad1df19-5e6a-41d0-9e69-80c29bffb324` was deployed to 100% of traffic. After propagation, normal URLs for Library, Settings and Discover returned HTTP 200 with the new asset references; the new member bundle and health endpoint were verified. No credentials, account data, schema or service plan were changed during release verification.
