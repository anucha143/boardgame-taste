# Cloudflare Product Parity Restoration Plan

Status: planning only — no implementation or deployment is authorized by this document

Prepared: 2026-08-29 (Asia/Bangkok)

Audience: AI coding agents and human operators
Canonical production: `https://boardgametaste-free.anucha143.workers.dev/en/`

## 1. Objective

Restore the complete BoardgameTaste product experience that existed before the Cloudflare migration while preserving the current Cloudflare-first runtime, security controls, data ownership, and free-tier operating model.

The current Workers site is not merely an old deployment. It is built from the current Cloudflare code path, but the migration replaced several mature Next.js product experiences with reduced static/client shells. The restoration therefore must be a capability-by-capability port, not a repository rollback.

This document is the execution plan only. An implementation agent must not change production, Supabase configuration, OAuth providers, DNS, or deployment aliases until the applicable phase and release gates are complete.

## 2. Sources of truth and provenance

Use these sources in this order:

1. **Current `master`** is authoritative for Cloudflare architecture, security, database migrations, Worker APIs, maintenance jobs, and production operations.
2. **Commit `f1a0828`** is the primary visual and interaction baseline for the mature pre-migration product. Earlier commits listed in Appendix A provide focused historical context.
3. **Current production handoff** in `docs/AI_AGENT_RUNTIME_STACK_HANDOFF_2026-08-29.md` is authoritative for runtime ownership and secrets.
4. **The old Vercel site** may be used for visual comparison only. It is not an upstream, backend, deployment source, or production dependency.
5. **The screenshots and requirements recorded in this plan** are the product acceptance contract when old code and current code disagree.

Verified repository/deployment context at the time of writing:

- Repository HEAD: `beb71d5` on `master`; the code-bearing Cloudflare production baseline is effectively `98bb0c3` because `beb71d5` is documentation-only.
- Desired pre-migration UX baseline: `f1a0828`.
- Current Workers page title: `A home for your board game life · BoardgameTaste`.
- Old Vercel alias is pinned to `f1a0828` and exposes the richer UX, but it must remain independent from Workers production.
- The Cloudflare static build is produced by `scripts/build-cloudflare-static-shell.mjs` and `scripts/package-cloudflare-static-shell.mjs`, with route clients under `src/static-shell/`.
- The thin API gateway is `cloudflare-free-gateway.ts`.

## 3. Non-negotiable constraints

An implementation agent must follow all of these constraints:

- Do not reset, revert, or cherry-pick the complete `f1a0828` tree over current `master`.
- Do not restore Vercel as a compatibility upstream.
- Do not reintroduce Vercel Image Optimization or `/_next/image` for BoardGameGeek covers.
- Keep Cloudflare Static Assets plus the thin Worker gateway as the production runtime.
- Keep Supabase as the owner of Auth, Postgres, Row Level Security, and private Storage.
- Never expose a Supabase service-role key to browser code.
- Keep private profiles fail-closed.
- Keep heavy catalog import, projection, hydration, and maintenance jobs in GitHub Actions or another approved scheduled maintenance runner—not in a user request or Worker cron.
- Do not require a paid Cloudflare, Vercel, Supabase, email, or domain plan.
- Do not point production environment variables at the paused preview Supabase project.
- Do not weaken CSP, OAuth state/PKCE validation, origin checks, MFA/AAL enforcement, rate limits, or RLS to regain old behavior.
- Every user-facing change must be verified in the packaged Cloudflare static output and on a preview Worker. Passing only the normal Next.js development server is insufficient.
- Preserve unrelated current changes and migrations.
- Work in small, phase-scoped commits with an explicit rollback point.

## 4. Architecture restoration rule

For every restored feature, the agent must identify all applicable layers and update them together:

1. Domain/data contract and Supabase policy or RPC.
2. Thin Worker API route, if browser-safe direct Supabase access is not sufficient.
3. Reusable React component or module.
4. `src/static-shell/` client entry and route hydration.
5. Static packaging route, headers, CSP, redirects, and asset manifest.
6. Unit/integration tests.
7. Playwright behavior on the packaged Cloudflare build.
8. Hosted preview evidence.

A feature is not complete if it works only in `next dev`, only on Vercel, only after a full refresh, or only for an operator account.

## 5. Target product contract

| Area           | Target behavior                                                                                                                                                                                                               |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Landing        | Symmetric responsive layout with a cyclic three-slide product preview: Game Finder, Taste Profile, and Owned Collection; real game covers; no placeholder member such as Anya.                                                |
| Navigation     | Consistent public/member header and session state on Landing, Discover, Data, Auth, Profile, and member pages.                                                                                                                |
| Account menu   | Avatar/initials opens My Profile, My Games, Settings, and Logout in that order; keyboard, outside-click, and hover behavior are accessible.                                                                                   |
| Authentication | Balanced sign-in/sign-up panels, password rules only on sign-up, real production branding, reliable email confirmation, Google and Facebook OAuth, MFA, immediate logout, and clean account recreation.                       |
| Onboarding     | Six guided steps with autosave: profile/avatar; 3–5 favorites; mechanics/taste ranking; owned games; play preferences including `9+`; privacy/review/complete.                                                                |
| Catalog picker | Exact-title-first search, stable cursor pagination, reliable Load more images, high-resolution covers, no coverless result cards, persistent selections, centered Clear selected action, and game name only under each cover. |
| Catalog        | Full BGG snapshot/projection rather than a tiny hydrated subset; browse and search semantics are explicit and observable.                                                                                                     |
| Favorites      | The 3–5 onboarding choices persist as favorite games and render on the public/private profile according to privacy settings.                                                                                                  |
| Owned games    | Unlimited and optional; semantically separate from favorites, played, recent, and want-to-play; accessible from My Games and a shareable public route when allowed.                                                           |
| Taste profile  | Ranked mechanics/styles with the top three badges, clean non-overlapping layout, real BoardgameTaste wordmark, and privacy-controlled safe contact links.                                                                     |
| Game rating    | Stars only; do not display a redundant `10/10`-style label.                                                                                                                                                                   |
| Images         | Sharp origin images on Cloudflare without Vercel optimizer writes; graceful deterministic fallback only when no usable image exists.                                                                                          |
| SEO            | Correct canonicals, robots, JSON-LD, public game/profile pages, sitemap index and children; auth/private routes remain `noindex`.                                                                                             |
| Sharing        | Taste profile and owned collection support stable share links and the intended social-card/PNG/QR/native-share flow without leaking private data.                                                                             |
| Operations     | Free-tier budgets, bounded Worker CPU, observable failures, feature flags, preview verification, canary release, and documented rollback.                                                                                     |

## 6. Phase plan

### Phase 0 — Freeze provenance and produce a parity inventory

**Goal:** establish reproducible baselines before changing code.

Tasks:

- [ ] Record the current repository SHA, Cloudflare Worker version ID, deployment timestamp, static asset manifest/hash, Supabase project ref, and schema migration head.
- [ ] Record `f1a0828` as a visual/interaction reference, not a deployable target.
- [ ] Capture desktop and mobile screenshots for every public, auth, onboarding, profile, library, and discover route on both baselines.
- [ ] Produce a route matrix containing Next source, static-shell entry, packaged asset, Worker/API dependency, auth requirement, indexability, and expected privacy behavior.
- [ ] Inventory components and routes removed between `f1a0828` and current `master`, including the landing carousel, account menu, avatar crop utilities, owned collection, public collection route, onboarding progress logic, SEO helpers, and dynamic game sitemaps.
- [ ] Add or confirm an unambiguous build/version marker that can be inspected without exposing secrets.
- [ ] Mark every parity item in Appendix A as `missing`, `partial`, `retained`, or `regressed` with evidence.

Exit criteria:

- [ ] An agent can identify exactly which code and deployment produced any screenshot.
- [ ] No parity claim relies only on memory or on the Vercel alias.
- [ ] The inventory distinguishes missing UI from missing API/data capability.

Rollback: documentation-only; no runtime rollback needed.

### Phase 1 — Establish Cloudflare parity guardrails

**Goal:** prevent restored UX from breaking the Cloudflare runtime or silently working only in Next.js.

Tasks:

- [ ] Add characterization tests for the current gateway contracts, static route packaging, CSP, redirects, private-profile fail-closed behavior, and authenticated session hydration.
- [ ] Add a test that fails if production static HTML references `/_next/image`, a Vercel compatibility origin, or a Next server runtime asset.
- [ ] Add packaged-build browser tests for public landing, sign-in, sign-up, OAuth callback, onboarding, member home, Discover, Profile, My Games, Settings, and Logout.
- [ ] Add fixture-free preview tests for the critical authenticated flows against the preview Supabase project.
- [ ] Define performance budgets for Worker CPU, gateway bundle, static asset set, page JavaScript, image bytes, LCP, and request counts.
- [ ] Define reusable feature flags for each major restoration area; flags default off until its phase passes acceptance.
- [ ] Define logging fields for request ID, route, deployment version, data source, cache status, catalog cursor, and normalized error code without logging tokens or personal content.

Exit criteria:

- [ ] `npm run lint`, `npm run typecheck`, and `npm run test` pass.
- [ ] `npm run cf:free:dry-run` passes and its bundle/static checks remain inside the approved free-tier budgets.
- [ ] Playwright can exercise the packaged static shell rather than only `next dev`.
- [ ] A deliberate private-profile or bad-origin request is rejected by tests.

Rollback: disable all new flags and return to the pre-phase artifact.

### Phase 2 — Restore the shared shell, session truth, and account menu

**Goal:** make identity and navigation consistent everywhere.

Tasks:

- [ ] Create one shared public/member header contract used by Landing, Data, Discover, Auth, Profile, and authenticated pages.
- [ ] Make a single session-hydration source authoritative so Landing cannot show signed-out state while Discover restores the same session.
- [ ] Restore an account menu based on the mature behavior from `f1a0828`: My Profile, My Games, Settings, Logout.
- [ ] Show the current uploaded/preset avatar when available and initials only as fallback.
- [ ] Support click, hover intent, Escape, outside click, focus movement, and touch without accidental dismissal.
- [ ] Make Logout clear client state immediately, invalidate the server session, close the menu, and return to the public localized landing page.
- [ ] Ensure locale-prefixed links and callback return paths are preserved.

Exit criteria:

- [ ] Header identity is consistent after hard refresh, client navigation, OAuth return, expired session, and logout.
- [ ] Menu order and destinations match the target contract.
- [ ] Keyboard-only and mobile users can open, use, and close the menu.
- [ ] No authenticated data remains rendered after Logout.

Rollback: revert shared-shell flag to the current `MemberShell` behavior.

### Phase 3 — Restore landing and authentication presentation

**Goal:** recover the mature public product explanation without changing authentication semantics yet.

Tasks:

- [ ] Remove the placeholder Anya/member-profile showcase from the landing page.
- [ ] Port the three-slide cyclic product preview from the pre-migration experience: Game Finder, Taste Profile, Owned Collection.
- [ ] Use real, approved game covers with direct origin URLs and deterministic aspect-ratio containers.
- [ ] Support previous/next controls, dots, wrap-around cycling, keyboard operation, reduced motion, and mobile layout.
- [ ] Restore the intended product title, description, benefits, privacy message, and calls to action.
- [ ] Balance sign-in and sign-up panel heights and visual weight.
- [ ] Show password requirements on sign-up only, never on sign-in.
- [ ] Remove preview/placeholder labels and use the real BoardgameTaste logo and wordmark throughout.
- [ ] Keep legal consent links and accessible form labels intact.

Exit criteria:

- [ ] The Workers landing matches the approved visual baseline at desktop and mobile widths.
- [ ] All three slides are understandable without authentication and contain no private data.
- [ ] Carousel controls have accessible names and pass keyboard/reduced-motion checks.
- [ ] Auth forms retain their existing security validations.

Rollback: disable the landing/auth-presentation flag; no data rollback.

### Phase 4 — Restore complete authentication lifecycle

**Goal:** make every supported sign-up, confirmation, provider, MFA, deletion, and recreation path reliable.

Tasks:

- [ ] Map email/password sign-up, confirmation callback, resend confirmation, sign-in, recovery, MFA enrollment/challenge, Logout, and deletion as explicit state machines.
- [ ] Continue a confirmed email/password account into onboarding in the same browser without requiring an unexplained second login.
- [ ] Ensure resend invalidates user confusion by clearly identifying that only the newest usable link should be followed.
- [ ] Verify Google OAuth callback, PKCE/state validation, consent branding, and expected behavior that Google already verifies ownership of the email.
- [ ] Verify Facebook OAuth with its provider console callback and app-mode requirements; keep it disabled until the external configuration is complete.
- [ ] Retain the production Supabase callback URLs while keeping old Vercel callbacks only for documented rollback, not normal traffic.
- [ ] Preserve current MFA/AAL enforcement for sensitive operations.
- [ ] On account deletion, delete or detach all user-owned profile/onboarding/avatar lifecycle state according to policy.
- [ ] On recreation with the same email—password or Google—create a fresh lifecycle with no stale display name, username, onboarding step, or avatar ownership conflict.
- [ ] Keep username uniqueness correct when old data is retained for compliance or deletion audit purposes.
- [ ] Verify the branded confirmation email uses the approved PNG logo, subject, sender, and production URL; template preview variables such as `{{ .Email }}` must not be mistaken for literal production text.

Exit criteria:

- [ ] Every auth state machine has integration and hosted preview coverage.
- [ ] Google re-sign-up after deletion succeeds without `Database error saving new user`.
- [ ] A recreated account begins at onboarding step 1 with clean values and can upload an avatar.
- [ ] Invalid/replayed OAuth state and insufficient AAL are rejected.

Rollback: provider/flow flags return to the current gateway; database changes require a forward-safe migration rather than destructive rollback.

### Phase 5 — Restore the six-step onboarding journey

**Goal:** restore the guided product setup and preserve progress correctly.

Canonical order:

1. **Make your profile yours** — avatar preset/upload, display name, username, introduction.
2. **Choose 3–5 games you enjoy** — favorite games.
3. **Build your taste profile** — derive and rank mechanics/styles; confirm top choices.
4. **Which games do you own?** — optional, unlimited owned collection.
5. **Game-night preferences** — group size, play time, complexity, invitations, and related preferences; include `9+`.
6. **Privacy, review, and finish** — visibility/contact controls, summary, completion.

Tasks:

- [ ] Reintroduce an explicit versioned onboarding-progress model instead of inferring the step from incidental data.
- [ ] Add five illustrated avatar presets and custom upload/crop/reposition.
- [ ] Autosave only validated changes and expose honest saving/saved/error state.
- [ ] Define Back, Continue, Skip, Finish later, refresh, and session-expiry behavior for every step.
- [ ] Restore prior selections when moving backward without restoring obsolete search queries or deep scroll positions.
- [ ] On entering or returning to a picker step, scroll its content to the top and show the first ranked results while preserving selected games.
- [ ] Define whether an onboarding schema/version change migrates completed users, prompts them for only new fields, or leaves them complete; do not unexpectedly restart existing production users.
- [ ] Ensure completing onboarding routes to the correct member destination and is idempotent.

Exit criteria:

- [ ] A new password account, Google account, and recreated account all start at step 1.
- [ ] Progress survives refresh and a new session without skipping a required step.
- [ ] Back navigation preserves chosen favorites/owned games but resets result-list position to the top.
- [ ] Existing completed users are not forced through onboarding unless the approved migration policy says so.

Rollback: version-gate the new journey; preserve saved data so returning to the old flow does not corrupt accounts.

### Phase 6 — Rebuild catalog picker search, pagination, and image delivery

**Goal:** make the onboarding and library game pickers predictable and visually reliable.

Tasks:

- [ ] Use one normalized query contract for `sp`, `spl`, `sple`, and longer strings; result count may narrow as the query becomes more specific but must not expand because of inconsistent pagination or data sources.
- [ ] Rank exact normalized title first, then title prefix, word prefix, aliases/alternate names, popularity/rank, and broader fuzzy matches.
- [ ] Ensure `Splendor` ranks above `Splash Down` for a Splendor query and that a low-quality incidental match cannot take the first slot.
- [ ] Use a stable opaque cursor tied to query, sort version, and filters; do not use an offset over a changing hydrated set.
- [ ] Deduplicate by canonical BGG/game ID across pages and between selected and unselected results.
- [ ] Make Load more append complete cards, including image metadata, and prevent stale responses from a previous query from being merged.
- [ ] Abort or ignore earlier in-flight requests when the normalized query changes.
- [ ] Use the best available BGG original/large image directly; do not upscale thumbnails and do not route through `/_next/image`.
- [ ] Reject unusable image URLs during ingestion/hydration where possible; render a deterministic branded fallback only when no usable cover exists.
- [ ] Add a retry/fallback policy for transient origin image failure without infinite retries.
- [ ] Show only the game name under picker covers; remove `Fits 2–4 players`, time, complexity, and similar metadata from these cards.
- [ ] Use the simple label `Loading` for picker loading state.
- [ ] Add a centered `Clear selected games` action below the results when at least one selection exists; require no destructive confirmation because selections autosave and can be chosen again.
- [ ] Share the same picker engine between favorites and owned-games steps while applying their different selection limits.

Exit criteria:

- [ ] Search ordering and pagination tests cover short-prefix changes, exact match, aliases, duplicate pages, stale responses, and Load more.
- [ ] Loaded pages do not replace working covers with placeholders.
- [ ] Cover sharpness is acceptable at the rendered dimensions on standard and high-density screens.
- [ ] The generated Cloudflare HTML and JavaScript contain no Vercel image optimizer URL.
- [ ] Favorite selection is capped at 5 and requires 3 to continue; owned selection is optional and unlimited.

Rollback: switch both picker steps to the prior picker engine while leaving selections stored by canonical game ID.

### Phase 7 — Restore favorite, taste, and owned-game persistence

**Goal:** ensure onboarding choices become real product data and remain semantically separate.

Tasks:

- [ ] Define canonical tables/contracts for favorite games, owned games, played games, recent plays, want-to-play, and derived taste signals.
- [ ] Enforce 3–5 favorites for onboarding completion without imposing that limit on owned games.
- [ ] Make add/remove operations idempotent and safe under retries or simultaneous tabs.
- [ ] Persist the five selected favorites and render them on Profile according to visibility settings.
- [ ] Derive mechanics/styles from favorite data using a versioned scoring algorithm.
- [ ] Store or reproducibly compute the ranked mechanics and expose the top three as profile badges.
- [ ] Preserve user-confirmed ordering if the product permits manual ranking.
- [ ] Persist owned games independently and surface them in My Games and the owned collection route.
- [ ] Backfill or repair accounts whose onboarding selections exist but whose profile favorites/owned rows are missing.
- [ ] Add audit/reconciliation queries that find selection/profile drift without exposing private rows.

Exit criteria:

- [ ] Favorites chosen in onboarding appear on Profile after completion and after a new login.
- [ ] Owned games never appear as favorites merely because they are owned.
- [ ] Removing a favorite does not delete a play log or ownership record.
- [ ] Retry and concurrent-tab tests do not create duplicates or lose selections.

Rollback: disable new projections while retaining source selections; reconciliation must be rerunnable.

### Phase 8 — Restore profiles, avatars, collection sharing, and ratings

**Goal:** recover the mature member identity and social surfaces without weakening privacy.

Tasks:

- [ ] Redesign the taste profile to remove awkward/overlapping copy such as `My table likes` and use the approved BoardgameTaste logo/wordmark.
- [ ] Show favorite games and top-three mechanics/styles in a deliberate responsive hierarchy.
- [ ] Restore profile avatar preset selection plus upload, crop, zoom, and reposition behavior.
- [ ] Strip embedded image metadata, validate JPEG/PNG/WebP, enforce the approved byte/dimension limits, and store private originals/derivatives safely.
- [ ] Use signed/private avatar delivery where required and ensure recreated users cannot collide with a deleted account's object path.
- [ ] Add bounded retry and actionable errors for avatar upload without hiding policy/RLS failures.
- [ ] Restore the public owned-collection route and My Games navigation.
- [ ] Restore approved share link, native share, social PNG/card, and QR behavior for taste and collection surfaces.
- [ ] Never include private favorites, private collections, email, phone number, street address, precise location, or private avatar URL in a public/share artifact.
- [ ] Offer only optional safe external contact links, individually privacy-controlled; do not add phone/address fields.
- [ ] Display game ratings as stars only and remove redundant numeric `x/10` copy.
- [ ] Keep private and blocked profiles fail-closed for HTML, APIs, metadata, images, and social cards.

Exit criteria:

- [ ] Uploaded and preset avatars render in the account menu, profile, and authorized share artifact.
- [ ] Crop result matches the preview and survives refresh.
- [ ] Favorite games and owned collection render on their correct surfaces.
- [ ] A private, blocked, deleted, or nonexistent profile cannot leak data through alternate routes or cards.

Rollback: hide new sharing/profile modules via flags; do not make a private bucket public.

### Phase 9 — Restore full catalog discovery and group-size semantics

**Goal:** expose the real catalog without turning the Worker into a heavy catalog processor.

Tasks:

- [ ] Re-establish the BGG snapshot/projection pipeline and document the authoritative imported counts. The historical target was 179,619 valid rows: 31,059 ranked and 148,560 unranked; re-verify against the current snapshot rather than hard-coding the historical count.
- [ ] Keep the complete snapshot/projection separate from the smaller hydrated `games` table used for rich detail and recommendations.
- [ ] Search the projection first and hydrate selected/high-demand games asynchronously through scheduled maintenance.
- [ ] Remove any UI wording or query that implies the hydrated subset is the full catalog, including the historical `205 games` regression.
- [ ] Restore filters for player count, play time, complexity, mechanics, categories, and supported discovery dimensions.
- [ ] Add `9+` to onboarding/preferences and discovery filters with explicit inclusive overlap semantics.
- [ ] Define how unknown minimum/maximum player counts behave; do not silently classify unknown values as `9+`.
- [ ] Restore game details through a Cloudflare-compatible route and bounded data contract.
- [ ] Keep import, enrichment, ranking projection, stale-lock repair, and retry queues in GitHub Actions/maintenance.

Exit criteria:

- [ ] Representative ranked and long-tail unranked titles are searchable.
- [ ] Discover counts clearly state whether they describe projection matches, hydrated details, or currently displayed results.
- [ ] `9+` returns games that actually support nine or more players under the approved overlap rule.
- [ ] No interactive request starts a bulk import or exceeds Worker CPU budgets.

Rollback: retain the full projection but switch discovery reads to the last known stable view/RPC.

### Phase 10 — Restore Cloudflare-native public routes and SEO

**Goal:** regain indexable public game/profile content without restoring a Next/Vercel origin.

Required design checkpoint:

- [ ] Write an ADR choosing a Cloudflare-compatible delivery method for dynamic indexable pages. Compare bounded Worker HTML templates, selectively pre-generated static assets, and static shells with server-generated metadata. Client-only rendering is not acceptable for content promised in sitemaps.

Tasks after ADR approval:

- [ ] Restore stable public game, profile, and public collection URLs with localized canonicals.
- [ ] Return meaningful indexable HTML, correct HTTP status, title, description, Open Graph data, and JSON-LD for public entities.
- [ ] Keep auth, onboarding, settings, private profiles, and other non-public routes `noindex`.
- [ ] Restore `/sitemap.xml`, `/game-sitemaps/index.xml`, and bounded child game sitemaps with only canonical 200-status indexable URLs.
- [ ] Generate large sitemap partitions in scheduled maintenance/static artifacts rather than per crawler request.
- [ ] Preserve Google verification configuration and correct robots rules.
- [ ] Add tests for canonical mismatch, locale alternates, deleted/private game/profile exclusion, last-modified values, and sitemap size limits.
- [ ] Submit/validate the canonical Workers property in Google Search Console and monitor Page indexing, Sitemaps, Core Web Vitals, and structured-data results.
- [ ] Treat `Excluded by noindex` and `Alternate page with proper canonical` as intentional only when the route matrix says so.

Exit criteria:

- [ ] Sample sitemap URLs return indexable 200 HTML without authentication.
- [ ] Private/auth URLs never enter a sitemap and remain `noindex`.
- [ ] Search Console can fetch the sitemap index and representative pages without redirecting to Vercel.
- [ ] Sitemap generation does not consume interactive Worker CPU or exceed asset limits.

Rollback: remove affected sitemap entries first, then disable new public rendering; preserve explicit `noindex` on uncertain routes.

### Phase 11 — Add observability, reconciliation, and no-cost operations

**Goal:** make failures diagnosable before production users report them.

Tasks:

- [ ] Add dashboards or queryable reports for auth callback failures, new-user trigger failures, avatar policy/storage failures, catalog search latency, empty/malformed cursor pages, image fallback rate, onboarding-save drift, and sitemap failures.
- [ ] Add alerts with thresholds that fit the free operating model and avoid alerting on expected crawler/image-origin noise.
- [ ] Add maintenance tasks for catalog projection refresh, hydration queue, stale locks, selection/profile reconciliation, orphaned avatar cleanup, and sitemap generation.
- [ ] Keep scheduled jobs in GitHub Actions and make each job idempotent, resumable, bounded, and manually runnable.
- [ ] Track Cloudflare request count, CPU time, asset bandwidth, Supabase database/storage/egress, SMTP volume, and GitHub Actions duration.
- [ ] Document the expected impact of direct BGG cover requests and origin failures.
- [ ] Maintain a free-tier response plan; upgrading a plan is not the first remediation step.

Exit criteria:

- [ ] An operator can identify whether a failure belongs to browser state, gateway, Supabase, catalog projection, BGG origin, or deployment mismatch.
- [ ] Reconciliation and maintenance dry-runs report intended changes before applying them.
- [ ] No scheduled job requires a paid Worker cron.

Rollback: pause the specific maintenance workflow; interactive production remains independent.

### Phase 12 — Security, privacy, accessibility, and regression audit

**Goal:** prove restored product breadth did not weaken the current platform.

Tasks:

- [ ] Re-run RLS tests for favorites, owned games, plays, profiles, blocks, reports, moderation, and avatars.
- [ ] Verify CSRF/origin protections, OAuth PKCE/state, session cookie settings, CSP, rate limiting, and MFA/AAL boundaries.
- [ ] Verify no service-role secret, OAuth secret, SMTP credential, or private signed URL is present in browser bundles/logs.
- [ ] Test private/blocked/deleted profiles through every HTML, API, social-card, sitemap, and image route.
- [ ] Test keyboard navigation, visible focus, menu/dialog focus behavior, Escape, reduced motion, alt text, labels, live saving status, errors, contrast, and zoom.
- [ ] Test desktop, mobile, touch, slow network, offline transition, stale session, two tabs, and browser Back/Forward.
- [ ] Run supported Chromium, Firefox, and WebKit coverage for critical journeys.
- [ ] Review external contact links and user-generated text for safe protocol handling and output encoding.

Exit criteria:

- [ ] Security and privacy suites pass with no high-severity finding.
- [ ] Critical journeys pass keyboard-only and cross-browser tests.
- [ ] Failures are fail-closed for privacy and fail-actionably for normal user operations.

Rollback: disable the affected feature flag; do not waive a security gate for schedule reasons.

### Phase 13 — Preview, canary, production cutover, and rollback

**Goal:** release the parity restoration without an all-at-once production risk.

Tasks:

- [ ] Resume the preview Supabase project only if preview integration testing requires it and it remains recoverable; never substitute it for production.
- [ ] Deploy an isolated preview Worker with preview-only Supabase keys and provider callbacks.
- [ ] Seed synthetic accounts covering public/private profiles, password/Google/Facebook paths, MFA, completed/incomplete onboarding, favorites, owned games, plays, blocks, and deleted/recreated lifecycle.
- [ ] Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run build`, `npm run cf:free:dry-run`, targeted database tests, and Playwright critical journeys.
- [ ] Run load tests for catalog search, Load more, profile reads, public pages, and auth callback bursts within safe non-production limits.
- [ ] Enable each feature first for an operator/canary account, then a small cohort, then general availability.
- [ ] Compare error, latency, image fallback, completion, and cost metrics with the pre-release baseline.
- [ ] Record deployed Git SHA, Worker version, static manifest, migration head, enabled flags, and smoke-test evidence.
- [ ] Prepare rollback as a known Worker version/static manifest plus feature-flag state. Database changes must be backward-compatible during the rollback window.
- [ ] Do not change production OAuth/SMTP/Supabase secrets during a normal code release unless a separately reviewed step requires it.

Exit criteria:

- [ ] All target product contract rows are evidenced on the Workers production candidate.
- [ ] Free-tier and latency budgets remain within limits.
- [ ] Operator can complete sign-up, onboarding, Discover, Profile, My Games, sharing, Logout, deletion, and recreation.
- [ ] Rollback has been rehearsed on preview and can be executed without Vercel.

### Phase 14 — Post-release monitoring and legacy cleanup

**Goal:** stabilize the release and remove misleading legacy paths only when safe.

Tasks:

- [ ] Monitor auth, onboarding, catalog, images, public pages, sitemaps, privacy denials, and free-tier usage daily during the stabilization window.
- [ ] Verify Search Console discovery/indexing over several crawl cycles; do not expect immediate full indexing.
- [ ] Review Supabase database/storage growth, avatar orphan rate, SMTP limits, and GitHub maintenance duration.
- [ ] Keep old Vercel aliases as documented rollback references until the rollback window closes, but prevent search indexing and user-facing links from preferring them.
- [ ] After the rollback window, remove obsolete Vercel callbacks/aliases only through a separate reviewed change.
- [ ] Keep the preview Supabase project paused when inactive; resume it before 90-day recovery expiry only if it remains part of the approved test strategy.
- [ ] Update runtime handoff, operations runbook, auth provider setup, SEO runbook, data model, and incident procedures.
- [ ] Archive screenshots, metrics, release evidence, and final parity matrix.

Exit criteria:

- [ ] No unresolved high-severity regression remains.
- [ ] Canonical links, OAuth callbacks, email links, sitemaps, and UI navigation all point to Workers production.
- [ ] Legacy cleanup has a verified rollback-independent replacement.

## 7. Required test and evidence matrix

Every phase PR must attach applicable evidence from this matrix.

| Gate                | Minimum evidence                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Static architecture | `npm run cf:free:dry-run`; packaged-route inspection; zero `/_next/image`; zero Vercel upstream reference.                      |
| Code quality        | `npm run lint`, `npm run typecheck`, `npm run test`.                                                                            |
| Normal build        | `npm run build` to catch divergence from the static path.                                                                       |
| Database            | Migration review, local lint/tests where applicable, RLS positive and negative cases, forward/backward compatibility statement. |
| Browser             | Packaged Cloudflare shell in Chromium; critical flows also in Firefox and WebKit before release.                                |
| Auth                | Password confirmation, resend, Google, Facebook when enabled, MFA, expired session, Logout, deletion/recreation.                |
| Catalog             | Exact ranking, short-prefix consistency, stable cursor, stale response, Load more, cover failure, long-tail result.             |
| Privacy             | Public/private/blocked/deleted/nonexistent across HTML, API, sitemap, social card, and image paths.                             |
| Accessibility       | Keyboard, focus, labels, live status, reduced motion, contrast, zoom, touch.                                                    |
| Performance/cost    | Worker CPU, request count, JS/asset/image bytes, LCP, Supabase egress, maintenance duration.                                    |
| Hosted preview      | URL, deployment SHA/version, screenshots, console/network errors, test account scenario.                                        |
| Rollback            | Prior Worker version, static manifest, flag state, database compatibility, rehearsal result.                                    |

## 8. AI Agent execution protocol

The implementing AI Agent must:

1. Read `AGENTS.md`, this plan, and `docs/AI_AGENT_RUNTIME_STACK_HANDOFF_2026-08-29.md` before editing.
2. Run `graphify query` for the specific phase and affected concept before broad source browsing.
3. Create a phase-scoped branch using the repository's `codex/` prefix unless the operator requests another branch.
4. Do one phase or a tightly bounded subset per PR. Do not combine auth, catalog, SEO, and deployment mutations in one change.
5. Begin each PR with a current-versus-target parity statement and list every layer touched under Section 4.
6. Prefer porting behavior and tests from historical commits over copying entire historical files.
7. Treat removed historical code as untrusted until reconciled with current APIs, RLS, CSP, static packaging, and data types.
8. Add tests before or with each restored behavior.
9. Run `graphify update .` after code or documentation changes.
10. Report commands, evidence, remaining gaps, flags, migrations, secrets/config changes, and rollback instructions.
11. Stop and request operator approval before production deployment, provider-console mutation, secret rotation, alias removal, destructive data repair, or paid-plan action.

Suggested PR sequence:

1. Phase 0–1 inventory and guardrails.
2. Phase 2 shared shell/session/account menu.
3. Phase 3 landing/auth presentation.
4. Phase 4 auth lifecycle.
5. Phase 5 onboarding state machine and layout.
6. Phase 6 shared catalog picker and images.
7. Phase 7 persistence/projections.
8. Phase 8 profile/avatar/owned/social surfaces.
9. Phase 9 full catalog/discovery.
10. Phase 10 SEO/public rendering.
11. Phase 11–12 observability/security/accessibility.
12. Phase 13 release, followed by Phase 14 stabilization.

## 9. Historical correction inventory

This appendix is the checklist of previously completed or requested product corrections that must not be lost during restoration.

| Correction           | Required final behavior                                                    | Primary phase | Historical reference                              |
| -------------------- | -------------------------------------------------------------------------- | ------------- | ------------------------------------------------- |
| Landing preview      | Three cyclic slides with real covers; no placeholder Anya profile          | 3             | `f1a0828`, removed `landing-preview-carousel.tsx` |
| Consistent header    | Same session truth and navigation across public/member routes              | 2             | `d74be5a`, `5d55b55`                              |
| Account dropdown     | My Profile, My Games, Settings, Logout                                     | 2             | `f1a0828`, removed `account-menu.tsx`             |
| Immediate logout     | Clear UI/session and return to landing                                     | 2, 4          | Mature pre-migration auth behavior                |
| Sign-in copy         | No password rules on sign-in; rules remain on sign-up                      | 3             | Auth UX correction                                |
| Balanced auth panels | Sign-in/sign-up cards have deliberate comparable layout                    | 3             | `b49332b`                                         |
| Google signup        | OAuth email is already verified; successful signup continues to onboarding | 4             | `6cb2cfe`, `dc20ea2`                              |
| Facebook signup      | Supported only after provider console/callback is valid                    | 4             | `6cb2cfe`                                         |
| Confirmation email   | Branded subject/template/logo and correct production callback              | 4             | `0759199`, `58acf86`                              |
| Email confirmation   | Continue in real time; clear resend/newest-link behavior                   | 4             | `58acf86`                                         |
| Delete/recreate      | Same email creates a clean profile and onboarding lifecycle                | 4             | `fc43d2a`, `dc20ea2`                              |
| Avatar upload        | Reliable policy/storage path, retries, useful errors                       | 4, 8          | `7031be6`, `03ce2cb`, `fc43d2a`                   |
| Avatar crop          | Crop, zoom, and reposition like familiar social apps                       | 5, 8          | Removed `avatar-crop.ts`                          |
| Avatar presets       | Five illustrated character options                                         | 5, 8          | Pre-migration onboarding                          |
| Six-step onboarding  | Explicit ordered progress and autosave                                     | 5             | `5d55b55`, removed progress module                |
| Favorite choice      | Choose 3–5 and persist to profile                                          | 5, 7          | `c59d60b`                                         |
| Taste mechanics      | Rank styles/mechanics and show top three badges                            | 5, 7, 8       | Guided profile requirements                       |
| Owned games          | Optional/unlimited and separate from all other list types                  | 5, 7, 8       | `3e8afc1`                                         |
| Group size           | Include `9+` in onboarding/settings/discovery                              | 5, 9          | Preference/filter correction                      |
| Picker ranking       | Exact/title matches first; Splendor above Splash Down                      | 6             | `7b44697` and follow-up corrections               |
| Prefix consistency   | `spl`/`sple` use the same query/cursor semantics                           | 6             | Search regression report                          |
| Load more            | Appends complete cards and reliable images                                 | 6             | `c59d60b`, `9642bc6`                              |
| Picker return        | Preserve selection but reset results/scroll to top                         | 5, 6          | Navigation regression report                      |
| Picker card copy     | Game name only; remove `Fits …` metadata                                   | 6             | Latest pre-migration correction                   |
| Loading copy         | Use `Loading`                                                              | 6             | Product copy correction                           |
| Clear selection      | Centered bottom action                                                     | 6             | Product control correction                        |
| Missing covers       | Skip/reject unusable covers and use deterministic fallback                 | 6             | `9642bc6`                                         |
| Sharp covers         | Use adequate original/large image; no thumbnail upscaling                  | 6             | `7b44697`                                         |
| Image cost           | Direct/unoptimized cover delivery; no Vercel optimizer writes              | 1, 6          | `96c6002`, Cloudflare handoff                     |
| Full catalog         | Complete BGG projection, not only hydrated subset                          | 9             | `5c97207`, `53724c5`                              |
| Catalog resilience   | Retry transient imports, stable RPCs, name-sort index                      | 9, 11         | `965b951`, `a2bde2e`, `53724c5`                   |
| Rating UI            | Stars only; remove redundant numeric score label                           | 8             | Profile/game UI correction                        |
| Profile layout       | No overlap or awkward `My table likes`; real wordmark                      | 8             | `66d1fa8` and profile correction                  |
| Safe contacts        | Optional external links only; no phone/address/exact location              | 8             | Profile privacy requirement                       |
| Shareable collection | Public only when allowed; stable My Games/collection link                  | 8             | `3e8afc1`                                         |
| Social sharing       | Approved PNG/card/QR/native share flow                                     | 8             | `66d1fa8`, `52eb6ee`                              |
| SEO basics           | Canonical, robots, metadata, JSON-LD, Google verification                  | 10            | `d74be5a`                                         |
| Sitemaps             | Root index plus bounded child game sitemaps                                | 10            | `aa5e2d`, `bf472c2`; removed routes               |
| Intentional noindex  | Auth/private/non-public routes remain excluded                             | 10, 12        | Search Console correction                         |
| Private fail-closed  | No profile leak on errors or alternate endpoints                           | 8, 12         | `ef7d54f`                                         |
| Safe rollout         | Flags, preview load test, operator canary, dashboards, rollback            | 1, 11, 13     | Plan 5 rollout requirements                       |
| Free operations      | Cloudflare/Supabase/GitHub free architecture; no paid dependency           | All           | Current runtime handoff                           |

## 10. Risks that require explicit decisions

- **Dynamic SEO on a static runtime:** choose the Phase 10 ADR before restoring game/profile sitemaps. Do not list client-only empty shells.
- **Existing completed users versus six-step onboarding:** approve a version migration policy before changing progress state.
- **Historical catalog counts:** verify the current snapshot and projection before publishing any number.
- **External BGG image reliability:** define fallback, caching, and licensing/attribution expectations without routing through Vercel.
- **Paused preview Supabase project:** resume only for tests and within its recovery window; production must remain on `zdmoirbonaweohfihgxh`.
- **Legacy Vercel aliases:** they can still create optimizer usage and confuse canonical ownership; cleanup waits until the Cloudflare rollback window closes.
- **Gmail SMTP limits:** monitor confirmation volume and delivery; a paid mail provider is not part of this plan.
- **Facebook provider readiness:** code completion is not equivalent to external app review/configuration completion.
- **Public contact and social artifacts:** product convenience must not override privacy controls.

## 11. Completion definition

The restoration is complete only when:

- All rows in the Target product contract and Historical correction inventory are `verified`, not merely `implemented`.
- Evidence comes from a packaged and hosted Cloudflare production candidate.
- The current security/privacy tests pass.
- Full auth, onboarding, catalog, profile, owned collection, sharing, and logout journeys work for new, existing, deleted/recreated, public, and private account scenarios.
- Search and Load more are stable, covers are sharp, favorites/owned games persist, and profile surfaces display the correct data.
- Public routes and sitemaps expose only real indexable content.
- Cloudflare/Supabase/GitHub usage stays within the approved free-tier budgets.
- Production can roll back to a known Worker/static asset version without relying on Vercel.
- Runtime handoff and operations documentation match the deployed system.
