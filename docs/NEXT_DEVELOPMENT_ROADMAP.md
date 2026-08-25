# BoardgameTaste — Next Development Roadmap

## Purpose

This document is the handoff source for an Agent continuing BoardgameTaste after the implemented MVP. Read it together with [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md), [PRD.md](PRD.md), [UX_FLOWS_AND_WIREFRAMES.md](UX_FLOWS_AND_WIREFRAMES.md), and [OPERATIONS_RUNBOOK.md](OPERATIONS_RUNBOOK.md).

The MVP feature surface exists. The next objective is not to add breadth quickly; it is to make the existing product safe, observable, understandable, and pleasant enough for a small international beta.

## Product decisions that must be preserved

- The canonical public brand is `BoardgameTaste`. Use `boardgametaste` for new deployment, package, and filename slugs. The GitHub repository remains `boardgame-taste` until its separately reviewed rename.
- Preserve legacy internal identifiers such as existing `meeplemate-*` browser storage keys and request headers unless a backwards-compatible migration is included; changing them silently would discard user drafts or break older clients.
- The public product and all interface copy are English-only.
- `/en` is the canonical locale-prefixed route. A request without a locale redirects to `/en`.
- Legacy `/th` links redirect to the matching `/en` path. Do not reintroduce a language selector or Thai runtime catalog unless the owner explicitly changes this decision.
- BoardGameGeek source text may remain in the language supplied by BGG; do not claim that source content is translated.
- BoardgameTaste remains an independent, non-commercial community project.
- Recommendations must remain explainable and deterministic. Do not describe them as AI and do not train on BGG or private user data.
- Privacy is allowlist-based. Private notes, detailed results, participant names, precise locations, contact details, and moderation data must never enter public HTML, metadata, analytics, or logs.
- Do not deploy to production until every owner gate in the Operations Runbook has evidence from the same release candidate.

## Current baseline

Implemented areas include magic-link authentication, onboarding, profile and privacy controls, BGG search/cache, personal library, play logging and statistics, explainable recommendations, public profiles and sharing, reporting/moderation, data export, account deletion, database RLS, CI, and cross-browser automated checks.

Before starting new work, verify the repository state instead of assuming historical evidence is still current:

The latest deployment record is [RELEASE_EVIDENCE_2026-07-30.md](RELEASE_EVIDENCE_2026-07-30.md). Treat its unchecked owner gates as authoritative until a newer evidence record replaces it.

The 2026-08-25 [Cloudflare Free static/dynamic redesign evidence](CLOUDFLARE_FREE_STATIC_SPLIT_REDESIGN.md#phase-5c8-isolated-staging-release-candidate--2026-08-25) passes its isolated-staging engineering gates through Phase 7 and records a reversible Phase 8 candidate. The immutable hosted evidence uses implementation commit `5c33f40`, Worker version `b9d368cd-4190-48f5-9d71-242a44a1e867` and Vercel Preview deployment `dpl_9oNVzquPQFZYu5hBeAwW87XWvaGZ`. It does not close any P0 owner gate below and remains NO-GO for production cutover.

```powershell
npm ci
npm run check
npm run test:e2e
```

When database behavior changes, also run the local Supabase reset, schema lint, pgTAP suite, generated-type check, and the real Supabase browser journey described in the Operations Runbook.

## Priority 0 — Release blockers

These items decide whether a public beta is allowed. An Agent may prepare code, configuration templates, tests, and documentation, but must not mark an external gate complete without owner-provided evidence.

### P0.1 BGG production approval

- Owner registers the non-commercial application and receives a BGG Application Token.
- Store the token server-side in the deployment secret manager; never expose it through `NEXT_PUBLIC_*`, logs, screenshots, or browser requests.
- Validate live search, game detail, cache freshness, retry/backoff, attribution, and degraded behavior on preview.
- Confirm that tests and load checks use fixtures rather than creating avoidable traffic to BGG.

Acceptance evidence: approval record, secret ownership record, preview smoke-test result, and confirmation that the client bundle contains no token.

### P0.2 Monitoring and alert delivery

- Connect shallow uptime, protected deep database health, HTTP 5xx, BGG failures, cron freshness, deletion failures, and the moderation queue to a real monitoring provider.
- Deliver alerts to both a primary and backup operator.
- Ensure alerts include environment, timestamp, route, request ID, severity, and runbook link without request bodies or personal content.
- Perform one warning and one critical test alert.

Acceptance evidence: monitor IDs, alert evidence with sensitive values removed, recipients, test timestamps, and acknowledged delivery.

### P0.3 Backup and isolated restore drill

- Enable daily Supabase backups and document retention.
- Include the avatar storage lifecycle in the recovery plan.
- Restore into an isolated project with synthetic accounts; never test by overwriting production.
- Run RLS, public-projection, moderation, avatar-access, and deletion-worker checks against the restored project.
- Record achieved RTO/RPO and corrective actions, then destroy the isolated credentials.

Acceptance evidence: drill record using the template in the Operations Runbook.

### P0.4 Support, legal, and operational ownership

- Set and test `NEXT_PUBLIC_SUPPORT_EMAIL` for privacy, moderation appeals, and urgent contact.
- Name a primary and backup operator.
- Have an appropriate reviewer confirm Terms, Privacy Notice, retention, subprocessors, and operator identity.
- Record secret ownership and rotation procedures for every production credential.

Acceptance evidence: owner sign-off and a tested support/appeal conversation.

### P0.5 Manual release-candidate accessibility

- Test the exact release candidate in real Safari on macOS.
- Complete keyboard-only navigation and at least one manual screen-reader journey covering sign-in, onboarding, search, library mutation, play logging, settings/privacy, and public profile.
- Verify 320 px reflow, 200% text resize, reduced motion, focus order, error announcements, dialog focus trapping, and focus restoration.
- Fix release-blocking findings and rerun the automated browser matrix.

Acceptance evidence: device/browser/assistive-technology versions, tester, routes, findings, fixes, and final result.

## Priority 1 — Private beta quality

Start these only when they do not delay a P0 release blocker.

### P1.1 First-session clarity

- Observe whether a new user can understand the product without guidance.
- Measure onboarding completion, first game added, first play logged, and time to first useful recommendation using the existing event allowlist.
- Improve empty states and recovery copy before adding new onboarding steps.
- Keep every optional profile field skippable and preserve drafts.

Success signals: at least 60% onboarding completion and at least 50% first-game addition in the first session, subject to revision after real beta data.

Repository progress as of 2026-07-30 (implementation evidence only):

- [x] Sign in and account creation are separate email-link flows. Sign in cannot create an unknown account; both flows keep account existence private and explain single-use/newest-link recovery.
- [x] The blanket 18+ checkbox is removed. The service remains general-audience for ages 13+ with guardian permission where local law requires it, private-by-default profiles, and young-player safety guidance.
- [x] Optional TOTP two-factor authentication is available in Account settings. Enrolled accounts are fail-closed at AAL1 in both Next.js and restrictive Supabase RLS/RPC authorization, so direct Data API calls cannot bypass the authenticator challenge.
- [x] Profile image upload has an immediate preview, drag-and-drop target, client-side resizing for large phone photos, clear progress/success/error states, and keeps server-side metadata stripping and normalization.
- [x] Public and owner-preview profiles use an image-led taste shelf, stronger identity header, responsive stat cards, and the signed avatar URL in the preview.
- [x] Public profiles can be shared by link, native share, QR code, or a 1080 × 1350 privacy-allowlisted PNG suitable for Instagram and Facebook.
- [ ] Configure and verify custom Production SMTP before public beta. The application surfaces provider throttling and expired-link recovery, but the hosted default sender is not a reliable high-volume delivery channel.

### P1.2 Search resilience and catalog quality

- Show freshness and recoverable error states consistently across search and game detail.
- Measure search success, cache hit rate, latency, BGG 202/429/5xx, and no-result queries without logging personal content.
- Add fixture coverage before supporting more BGG object types or metadata fields.
- Keep library and play-history reads useful during a BGG outage.

Success signal: at least 95% successful searches while BGG is available, with a usable cached fallback during incidents.

Repository progress as of 2026-07-17 (implementation evidence only; this does not satisfy the beta success signal or the external monitoring gate):

- [x] Search results and game details show the source refresh time; stale responses use a prominent, accessible warning.
- [x] Search shows a non-blocking slow state and keeps library/play-history navigation available.
- [x] Game-detail failures render a local recovery surface with retry, discovery, and personal-library routes instead of failing the whole member shell.
- [x] Catalog search, detail, and hot routes emit privacy-safe structured completion/failure telemetry with duration, cache status, retryability, and upstream status for BGG 202/429/HTTP failures. Raw search queries and response content are not logged.
- [x] Unit coverage protects stale-cache fallback and the safe telemetry mapping; browser validation covers the visible freshness and recovery states.
- [x] Search and hot-list summaries are enriched from BGG `thing` in bounded batches of up to 20 IDs, while discovery limits enrichment to the first 12 cards. This supplies cover images, categories, mechanics, player counts, play time, rating, and complexity without exposing the token.
- [x] Discover opens with an image-led BGG hot shelf, browsable category chips, and category/mechanic/player/time filters. Exact title matches are ranked ahead of expansions and partial matches.
- [x] Onboarding and settings expose searchable BGG category and mechanic vocabularies (83 category labels and 85 common mechanic labels) instead of deriving a tiny list from demo games.
- [x] Discover opens the complete indexed Production catalog without requiring a query and supports players, time, complexity, base-game/expansion type, category, mechanic, and sorting filters.
- [x] Game cards/details expose an accessible BGG-weight complexity scale, and detail taxonomy pills deep-link into the matching Discover filters.
- [x] Cached BGG descriptions normalize double-encoded entities on read so historical rows no longer render strings such as `&amp;mdash;`.
- [ ] Connect the structured events to the selected monitoring provider, establish dashboards/alerts, and measure the success signal using real private-beta traffic — owner gate.

### P1.3 Recommendation usefulness

- Review reason quality for cold-start, sparse, and established profiles.
- Track recommendation impressions, detail opens, saves, dismissals, and library conversion through the allowlist only.
- Make feedback reversible and explain how preferences affect results.
- Version scoring changes and keep deterministic regression fixtures.

Success signal: at least 10% recommendation-to-library conversion without dark patterns.

### P1.4 Trust and privacy comprehension

- User-test Public, Unlisted, Members, and Private language.
- Make the public preview the final authority before sharing.
- Confirm that contact links remain opt-in and broad location remains optional.
- Add regression tests whenever a public projection field changes.

Success signal: no private-data exposure and no ambiguity in moderated beta feedback about who can see a field.

## Priority 2 — Post-beta opportunities

Do not begin these based only on novelty. Require user evidence, a privacy review, and a scoped acceptance test.

- Better group discovery using broad area and compatible play preferences, without precise location tracking.
- Improved collection organization, filters, tags, and import/export workflows.
- Calendar or invitation links that do not require building private chat.
- Additional recommendation controls and accessibility personalization.
- A second interface language only after the owner approves localization scope, translation ownership, legal-copy parity, routing, SEO, and ongoing QA cost.

Marketplace, payments, advertising, commercial sponsorship, native chat, and AI training on BGG/private data remain out of scope. Any commercial direction requires stopping the affected work and obtaining the appropriate BGG authorization first.

## Agent execution protocol

1. Read the relevant source-of-truth documents and inspect the current dirty worktree. Preserve unrelated user changes.
2. If `graphify-out/graph.json` exists, query Graphify before broad source search. After code changes, run `graphify update .`.
3. State assumptions. Ask only when a choice changes product scope, privacy, external cost, or production state.
4. Implement the smallest complete vertical slice, including loading, empty, error, success, keyboard, mobile, and reduced-motion behavior where relevant.
5. Use existing components, tokens, Base UI primitives, server-side BGG boundaries, and RLS patterns.
6. Add or update tests in proportion to risk. Public projection, authorization, deletion, moderation, and migrations require regression coverage.
7. Run targeted tests first, then `npm run check`, relevant Playwright projects, and database checks when applicable.
8. Update documentation and release evidence in the same change. Do not report a historical test result as evidence for a modified release candidate.
9. Do not deploy production, rotate secrets, contact users, or close owner gates without explicit authorization.

## Definition of ready for public beta

The release candidate is ready only when all of the following are true:

- Every P0 owner gate has dated evidence and an accountable owner.
- The release checklist passes from a clean checkout of one commit.
- Automated Chrome, Firefox, and Playwright WebKit checks pass, followed by real Safari and manual screen-reader checks.
- Live preview passes auth, onboarding, search, library, play, recommendation, privacy/public projection, report/moderation, export, and deletion journeys.
- Backup restore and alert-delivery drills have succeeded.
- BGG approval, attribution, rate behavior, and token isolation are confirmed.
- Legal/support ownership is published and tested.
- A rollback target and incident contacts are recorded.

Until then, keep the product in fixture/local or controlled preview mode and describe it as not production-ready.
