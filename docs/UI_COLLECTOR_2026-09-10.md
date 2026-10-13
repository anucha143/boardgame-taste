# Collector UI refresh — 2026-09-10

Inspired by the overlapping-card composition at https://21st.dev/@hyperiux/components/stack-spread and the modular layouts at https://21st.dev/blog/introducing-21st-bento. Implemented with existing components and dependencies.

- Public profile: visible cover fan on mobile and desktop, larger header and preserved avatar/name hierarchy. Only public projection games are used.
- Home: asymmetric grid with existing greeting and covers, a game-night shortcut, a saved-game count and the existing four activity statistics.
- Library: compact horizontally scrollable shortlist with covers, individual removal and retained account/browser storage. Unknown game metadata retains its saved entry.
- No database migration, paid service, or new dependency.

Validation: targeted profile/library tests, TypeScript, ESLint, production build and packaged browser checks. Deployment details appended after verification.

Production: 384e2452-b552-42a2-a8c8-fada615a89d7 at 100%. Normal /en/home/ references member-TEGZ7SOE.js; live bundle contains the new game-night panel. Six targeted tests and twelve packaged browser tests passed. Static assets 4,896,824 bytes; gateway gzip 18,893 bytes. Mobile public-profile screenshot inspected. Authenticated Home/library visual journeys were not exercised against real user accounts.

## Second pass
- Removable active-filter tokens preserve the rest of the search state.
- Cards emphasize ratings and wrap metadata; motion follows reduced-motion preferences.
- The first explicitly pinned public game receives a shelf spotlight.
- History is a newest-first timeline; missing catalog metadata no longer hides a saved play.
- Existing red-panda artwork appears in empty library, history and profile shelves.
- Private notes are not published. A dedicated public favorite-reason field is not part of this release.
- Seven focused tests passed, including unknown metadata and chronological history ordering.

Second-pass production: 7a06acc7-5ea1-452a-b788-3ec54e325cfb at 100%. Verified normal /en/discover/ references discover-HZ7YFCP4.js, whose live content includes Active filters. All 12 packaged tests passed; static assets 4,901,698 bytes. TypeScript and scoped ESLint passed. UTF-8 scan clean.
