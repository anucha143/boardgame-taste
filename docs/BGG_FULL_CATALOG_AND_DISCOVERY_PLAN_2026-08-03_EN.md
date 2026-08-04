# BoardgameTaste — Full-Catalog Discovery and Layout Options Plan

> Prepared: 2026-08-03 (Asia/Bangkok)  
> Status: Phase 0 and Phase 1 complete on PR #8 with fresh green CI run 30875858359; Phase 2 API implementation may begin after normal PR/merge coordination; no production schema or runtime changes have been made
> Goal: Enable users to search a much broader portion of the BGG game database and choose how results are displayed while preserving performance, reliability, BGG compliance, and BoardgameTaste's distinct identity

## 1. Short answer

This is feasible, but BoardgameTaste should not fetch and store the full details of every game from the BGG XML API in advance.

The recommended approach is to split the catalog into two layers:

1. **Full lightweight index:** Import the official BGG CSV dump, which BGG recommends for obtaining the names, BGG IDs, ranks, and average ratings of all games. Use PostgreSQL for searching, sorting, and pagination.
2. **Hydrated detail cache:** Fetch images, publication year, player counts, playing time, complexity, categories, mechanics, and descriptions from the BGG XML API only for games that need those details. Cache them using the existing freshness, stale fallback, retry, and single-flight architecture.

This approach provides much broader title-search coverage without calling BGG for every search and without loading hundreds of thousands of rows or every game's heavyweight details into the browser.

## 2. State verified when this plan was prepared

### Repository

- The current branch is `master`.
- `HEAD` and `origin/master` are at `6cb2cfe63fc196de9795318f7a205fc1d4aca256`.
- `git pull --ff-only origin master` returned `Already up to date`.
- A user-owned, uncommitted change exists in `docs/AGENT_HANDOFF_2026-08-02.md`; this plan does not modify or overwrite that work.
- Graphify was queried before focused source inspection, as required by `AGENTS.md`.

### Read-only production verification

- `GET https://boardgame-taste.vercel.app/api/catalog/browse` returned `193` games with `cache: indexed` and `expanding: false`.
- `GET /api/catalog/search?q=Azul` returned `47` title matches; `18` entries in the inspected response had an image or thumbnail.
- The earlier handoff evidence recorded a browse index of `181` games. The index can grow, but it is not growing into a full catalog.

### Current behavior verified from source

- `/api/catalog/browse` loads up to `500` rows from the Supabase `games` table and sends all of them to the client before browser-side filtering and pagination.
- Browse starts background hydration only when the index contains fewer than `120` games. Production now has 193 games, so it returns `expanding: false`.
- The seed catalog contains approximately 100 BGG IDs, and normal hydration processes 12 games per batch.
- The cron route hydrates at most three additional batches per run and focuses on the hot list and the existing seed. It does not enumerate the entire catalog.
- Live title search calls BGG search, ranks the response, and limits it to at most `50` results.
- Search detail enrichment is limited to the first `12` games. Successfully hydrated details are then written to the `games` table.
- Discover currently filters and sorts in the browser, displays 12 results at a time through `Load more`, and always renders `GameCard layout="list"`.
- `GameCard` already supports `grid` and `list` layouts, but Discover has no layout selector.

### Relevant BGG requirements

- BGG states that its official CSV dump is the preferred method for obtaining the names, IDs, ranks, and average ratings of all games.
- XML detail requests accept no more than 20 IDs per request. BGG recommends making requests from a server, caching the results, and minimizing request volume.
- Usage must remain within the approved application scope, the non-commercial license, attribution requirements, and the `Powered by BGG` requirement. BGG data must not be used to train AI or LLM systems.
- BoardgameTaste must not use undocumented JSON endpoints or scrape BGG pages to obtain information that is not exposed through the XML API or official dump.

## 3. Why users cannot find many games today

Two different problems appear similar in the current UI:

1. **Browse or filter does not find a game:** When there is no title query, or the query is shorter than two characters, the system searches only the 193-game persistent index. This is not the full BGG catalog.
2. **Live title search misses a game or shows incomplete results:** BGG search may return the title, but BoardgameTaste displays at most 50 results and enriches only the first 12 with details. Later results may lack images and metadata required by filters, and the first uncached search still depends on BGG availability.

The browse endpoint also sends the catalog as one large response and filters it on the client. That architecture cannot safely scale to hundreds of thousands of records. Raising the current limit above 500 would not provide an acceptable performance solution.

## 4. Product scope and design principles

### Goals

- A title search should find a game present in the official BGG full-game dump even if BoardgameTaste has never cached its details.
- Discover should browse, sort, filter, and paginate through server-side queries without sending the full catalog to the browser.
- Users should be able to choose at least three views: `Cards`, `List`, and `Compact table`.
- Initial search results should come quickly from the local index; detail hydration must not block title results.
- Preserve BGG attribution, the server-only token boundary, retry and backoff, stale fallback, and fixture-based testing.
- Support keyboard navigation, screen readers, 320 px viewports, 200% zoom, and reduced motion.

### Non-goals

- Do not clone BGG's appearance, navigation, colors, logo, or interactions.
- Do not mirror comments, forums, reviews, user ratings, marketplace information, or other BGG user-generated content.
- Do not scrape BGG HTML or call undocumented JSON APIs.
- Do not promise that every item immediately has images, categories, or mechanics. Initial full coverage means that a title is searchable and can resolve to a BGG ID.
- Do not load the full catalog into the client or hydrate every game's details in advance.
- Do not add AI or semantic search. Ranking must remain deterministic and explainable.

## 5. Target architecture

```text
Official BGG CSV dump
        |
        v
Scheduled importer ---- validation/staging ---- atomic catalog snapshot
                                               |
                         +---------------------+--------------------+
                         |                                          |
                         v                                          v
              PostgreSQL title search                    Server-side browse/filter
              (local, fast, paginated)                   (cursor pagination)
                         |                                          |
                         +---------------------+--------------------+
                                               |
                                               v
                                  Lightweight search results
                                               |
                              open/visible/popular items only
                                               v
                                BGG XML detail hydration queue
                                               |
                                               v
                         Existing games/detail/taxonomy cache + stale fallback
```

### 5.1 Separate catalog identity from hydrated details

Add a table such as `bgg_catalog_items` for lightweight dump data instead of inserting placeholder records into `games`:

| Field               | Purpose                                                                |
| ------------------- | ---------------------------------------------------------------------- |
| `bgg_id`            | Primary key and link to the detail cache                               |
| `primary_name`      | Name used for display and search                                       |
| `normalized_name`   | Deterministically normalized search key                                |
| `game_rank`         | Rank from the official dump; nullable                                  |
| `average_rating`    | Average rating from the official dump; nullable                        |
| `snapshot_version`  | Identifies the import snapshot                                         |
| `source_fetched_at` | Dump freshness timestamp                                               |
| `is_active`         | Supports soft retirement when an item disappears from a later snapshot |

The existing `games`, `game_names`, `taxonomies`, and `game_taxonomies` tables should retain their current meaning as freshness-aware detail caches.

Before implementing a migration, perform a spike against the current dump to inspect its headers and schema, encoding, duplicate IDs, row count, ranked and unranked coverage, and current authorization method. Do not infer column names solely from documentation.

### 5.2 Search index

Start with PostgreSQL to avoid adding an external service:

- Exact normalized-name match
- Name prefix match
- Token or substring matching with `pg_trgm` where needed
- Deterministic ranking: exact > prefix > token/substring > BGG rank > average rating > name > BGG ID
- Store alternate names only after they have been obtained from hydrated XML details, and include them in the search index with clear source provenance.
- Queries must use indexes and a server-side limit. Do not allow an unindexed `%term%` full-table scan.

Consider Algolia, Meilisearch, or OpenSearch only if load tests prove PostgreSQL cannot meet the SLO. Do not add this dependency in the first phase.

### 5.3 Import pipeline

Create a recurring server-only script or worker:

1. Download the official dump with application authorization without logging the token or a secret-bearing URL.
2. Enforce response-size, timeout, and content-type limits; calculate a checksum.
3. Parse the dump as a stream into a staging table rather than keeping the entire file in memory.
4. Validate row count, duplicate rate, malformed IDs, and percentage decrease relative to the previous snapshot.
5. Abort if the snapshot shrinks unexpectedly; never replace a valid catalog with a damaged file.
6. Upsert and set the snapshot version in a transaction, or use a staging-table swap.
7. Soft-retire missing records only after they pass a safety threshold.
8. Record metrics for rows, additions, updates, retirements, duration, bytes, checksum, and snapshot age.

Start with a daily cadence, or another frequency explicitly permitted by BGG. Never download the dump in response to a user request. Do not directly combine this importer with the existing maintenance cron route that also processes account deletions; use a separate job or command to limit blast radius.

### 5.4 Detail hydration

- Show local-index results immediately using the available name, rank, and rating, even when no image exists.
- Enqueue detail hydration when a user opens a game, adds it to their library, or when an item appears in a curated first result page or the hot list.
- Reuse `CatalogService.getGames()` and keep project batches at no more than 12 IDs, even though BGG permits up to 20, because 12 is the project's established response-size safety limit.
- Deduplicate the queue by `bgg_id` and include priority, attempt count, exponential backoff, jitter, and a failed or dead-letter state.
- Bound concurrency and request pacing according to current policy and production evidence. Do not introduce new hard-coded pacing without load evidence.
- Use fixed-size cover placeholders and revalidate only cards whose details become available to avoid layout shift.
- Do not enqueue every item that a user scrolls past quickly. Use a visibility dwell threshold, a detail-page open, or an explicit action as the main signals.

## 6. Proposed API contract

Replace the monolithic browse response with a server-side query:

```text
GET /api/catalog/discover
  ?q=azul
  &players=2
  &maxMinutes=60
  &complexity=medium
  &type=boardgame
  &category=...
  &mechanic=...
  &sort=relevance|rank|rating|name|year|complexity
  &cursor=...
  &limit=24
```

The response should include:

- `items`: lightweight fields merged with hydrated details when available
- `pageInfo.nextCursor` and `pageInfo.hasNextPage`
- `resultCount`: exact when the query plan can obtain it cheaply, otherwise `null` or an approximate count accompanied by copy that does not mislead users
- Separate `catalogSnapshotAt` and `detailFreshness` values
- `coverage`: `full-title-index` or a degraded mode
- `requestId` and an appropriate `cache-control` policy for a public catalog query with no personal data

Use cursor pagination instead of deep offsets to keep performance stable and reduce duplicates or skipped rows when snapshots change. During rollout, preserve `/api/catalog/search`, `/api/catalog/browse`, and existing request headers until all clients have migrated, maintaining backward compatibility.

Filter limitations must be communicated accurately. Category, mechanic, players, playing time, and complexity filters are complete only for hydrated records. In the first phase, queries using these fields should operate on the hydrated subset and show a coverage note. The UI must not imply that these metadata filters cover the entire lightweight catalog.

## 7. UX and layout selector

### 7.1 View options

Add a clearly labeled segmented control:

- **Cards:** Image-led and appropriate for discovery; one column on mobile, two on tablet, and three or four on desktop.
- **List:** Small image with important metadata and a quick action; this remains the current easy-to-scan view.
- **Compact table:** Inspired by BGG's information density while using BoardgameTaste design tokens and visual identity.

The desktop compact table may include `Rank`, cover, `Title / year`, `BGG rating`, players, playing time, complexity, and a library action, but only for data BoardgameTaste is authorized to use and actually possesses. Do not create misleading columns such as Num Voters, Your Rating, or Shop when the data model does not contain that information.

On narrow viewports, the table should become a compact list or hide secondary columns in a defined priority order. Primary actions must not require horizontal scrolling.

### 7.2 State and URL behavior

- Store the view in the URL, for example `?view=cards|list|table`, so links are shareable and browser back/forward works.
- Store the preference in a new storage key beginning with `meeplemate-`, or use a backward-compatible account preference. Do not rename existing keys.
- Keep filter, sort, query, and cursor state in the URL where appropriate.
- Switching layouts must not refetch the current result set unnecessarily.
- Returning from a game detail page should restore the query, filters, layout, and result position.

### 7.3 Search states

- Distinguish `Searching the full BGG title index` from `Loading game details`.
- An unhydrated item should show its available name and rank or rating, BGG attribution, and a neutral cover placeholder.
- Users should still be able to open details or add the game to their library; that action can trigger server-side hydration.
- Announce the result count through a polite live region after debounce, not on every keystroke.
- Provide keyboard-accessible pagination or Load more. Do not make infinite scroll the default.

## 8. Performance and reliability budgets

Record a production baseline before implementation, then begin with these targets:

| Metric                                   | Initial target                                                     |
| ---------------------------------------- | ------------------------------------------------------------------ |
| Local title-search API p95               | ≤ 300 ms in the database region                                    |
| Browse/filter API p95                    | ≤ 400 ms for a 24-item page                                        |
| Initial JSON                             | ≤ 100 KB compressed per page                                       |
| Database rows returned                   | ≤ page limit + 1; never return the full catalog                    |
| BGG requests on the title-search path    | 0 when returning lightweight results                               |
| Detail hydration batch                   | ≤ 12 IDs with bounded concurrency                                  |
| Catalog availability during a BGG outage | Full lightweight search remains available from the latest snapshot |
| Cover layout shift                       | Reserve a fixed aspect ratio and dimensions in advance             |

Add `ETag` or snapshot-aware caching for anonymous catalog queries that contain no user data. Consider CDN caching only for public, deterministic responses. Fetch personal library state and actions separately so private data can never be mixed into a cached catalog response.

## 9. Phased delivery plan

### Phase 0 — Feasibility and contract gate (P0)

- Confirm that the approved application scope covers the official CSV dump and verify the current token-delivery method. **Done:** XML API token probe returned 200; the CSV URL returned 403, so the approved logged-in browser download was used.
- Download a read-only sample in local or preview without committing the dump or any secret. **Done:** the real dump stayed outside the repository.
- Inspect its schema, row count, size, freshness, and the actual meaning of “all games” in the current file. **Done:** 179,619 valid/distinct rows, real headers and coverage are recorded in the feasibility spike report.
- Record a production baseline for latency, payload size, successful and no-result queries, and database size.
- Amend the existing ADR or create a new ADR covering the two-tier catalog and import lifecycle.

**Exit criteria:** Satisfied for the feasibility gate: the real sample report, licensing/attribution checklist, schema mapping, checksum, coverage, and capacity estimate exist, with no production change. The production baseline and ADR remain Phase 1 design inputs.

### Phase 1 — Full lightweight catalog importer (P0)

- Add a forward-only migration for catalog snapshots, staging, and indexes. **Done locally:** `202608040001_bgg_catalog_snapshots.sql` applied and linted in local Supabase; it remains unapplied to linked/production.
- Implement streaming import, validation, a shrink guard, idempotency, and metrics. **Done locally:** the importer is stream-to-temporary-JSONL, rejects duplicate IDs/excess invalid rows, verifies optional checksums, records import duration, and activates through an explicit transactional RPC only with `--apply`. The migration records additions, updates, retirements, and exposes a service-role-only rollback RPC; local pgTAP covers the safety paths.
- Add a small fixture dump for tests. **Done:** the existing fixture and importer tests pass.
- Provide a manual or admin command before scheduling the job. **Done locally:** `scripts/import-bgg-catalog-snapshot.mjs` defaults to dry-run; it is not attached to the production cron.
- Import into local Supabase and preview before production. **Done locally:** schema lint passed, all 127 local pgTAP assertions passed, the real 179,619-row file activated successfully, and an identical second `--apply` returned `already-active` without creating another active snapshot. The server-side BGG delivery path remains unresolved.
- Restore repeatability and toolchain gates. **Done locally:** the pgTAP fixture now isolates any pre-existing active snapshot inside its transaction and passes in both populated and clean disposable databases; Node 24.10.0 with npm 11.17.0 passes clean Linux `npm ci`; Supabase CLI 2.109.1 and generated types are pinned/reproducible.
- Harden failure boundaries. **Done locally:** parse, partial-batch, and activation-failure tests verify failed-state recording and temporary JSONL cleanup; JS/TypeScript name normalization shares golden fixtures; staging/failed/retired evidence has an explicit review-retention policy with no automatic purge.
- Serialize lifecycle races. **Done locally:** activation and restore share `pg_catalog.pg_advisory_xact_lock(20260804, 1)`; a deterministic four-session regression passed complete activation ordering, shrink rejection/auditability, and activation-versus-restore ordering against a disposable database.

**Exit criteria:** Re-importing the same snapshot is idempotent, rollback can switch back to the prior snapshot, and malformed or unexpectedly shrunken dumps cannot damage the active catalog.

The Phase 1 exit criteria are satisfied. PR #8 contains the reviewable lifecycle, E2E, and documentation commits, and GitHub Actions run `30875858359` passed the quality, browser, and Supabase jobs. Plan 2 may begin after normal PR/merge coordination. Production readiness remains open until the server-side `bg_ranks` delivery path is authorized and reliable, operational ownership is reviewed, and a production change is explicitly approved. No linked/production schema or runtime behavior has changed.

### Phase 2 — Server-side search, filters, and pagination (P0)

- Add the repository and query layer and `/api/catalog/discover`. **Contract drafted locally:** bounded `q`/sort/limit/cursor input, snapshot/detail freshness, coverage, and page metadata are defined in `src/modules/catalog/discovery-contract.ts`; route integration is the next Phase 2 item.
- Implement exact, prefix, and trigram ranking with cursor pagination.
- Optionally join hydrated details without removing records that lack details from title-search results.
- Migrate the Discover client from full-array fetch and filtering to URL-driven paginated queries.
- Preserve old endpoints during the compatibility window.

**Exit criteria:** Games present in the dump are discoverable from the local index, a BGG outage does not break title search, query-plan and load tests pass, and the API never sends the full catalog to the browser.

### Phase 3 — Cards, List, and Compact table (P1)

- Add an accessible layout selector and URL preference.
- Reuse `GameCard` for card and list views; create a semantic table specifically for the desktop compact view.
- Implement responsive fallback, focus order, screen-reader labels, and state restoration.
- Add skeletons and placeholders that do not cause layout shift.

**Exit criteria:** All three layouts use the same filters and actions, work with keyboard and screen reader, preserve primary actions at 320 px and 200% zoom, and do not refetch when the layout changes.

### Phase 4 — Demand-driven detail hydration (P1)

- Add a deduplicated priority queue for missing or stale details.
- Hydrate in response to detail opens, add-to-library actions, and curated first-page demand.
- Present partial-data and revalidation states clearly and unobtrusively.
- Bound rate and concurrency and retain 202, 429, and 5xx telemetry plus stale fallback.

**Exit criteria:** New games appear immediately as lightweight results, details fill in later without blocking search, and BGG traffic remains within the approved budget.

### Phase 5 — Safe rollout and cleanup (P1)

- Add feature flags: `catalog_dump_import`, `catalog_v2_search`, `catalog_layout_switcher`, and `catalog_demand_hydration`.
- Roll out through internal, preview, a small production percentage, and then full production.
- Monitor search success, no-result rate, p95 latency, database load, queue depth and age, BGG status, cache hit rate, and snapshot freshness.
- Allow flags to roll back to the previous endpoints and UX without deleting the snapshot.
- Deprecate the old browse payload only after the compatibility window and a consumer inventory.

**Exit criteria:** SLOs remain stable, the no-result rate decreases materially, no BGG rate incident occurs, attribution remains complete, and a rollback rehearsal passes.

## 10. Test strategy

### Unit

- CSV parsing and normalization, duplicate IDs, invalid rows, and checksums
- Deterministic ranking for Unicode, punctuation, colons, and edition names
- Cursor encoding and decoding, stable ordering, and snapshot boundaries
- Layout preference and URL state

### Integration and database

- Migration and RLS: the public application reads through the server boundary, and the service role never reaches the client
- Query plans use indexes for exact, prefix, trigram, and pagination operations
- Staging swap or transaction, shrink guard, idempotent re-import, and soft retirement
- Optional joins between lightweight items and hydrated details

### API

- Pagination, filters, invalid inputs, rate limits, and cache headers
- BGG is unavailable but lightweight search still succeeds
- Missing details do not remove items from results
- Responses contain no token, private account or library fields, and logs contain no raw query

### E2E and accessibility

- Search for a game that was not in the old 193-game index but is present in the dump
- Switch between Cards, List, and Table, open a detail page, and return to the same state
- Keyboard-only use, screen-reader result count, focus behavior, 320 px, 200% zoom, and reduced motion
- BGG slow, 202, 429, and 5xx states, stale details, and neutral placeholders

### Load and capacity

- Test against a full-size snapshot outside production
- Test concurrent exact, prefix, and common-term searches
- Test deep cursor pages, filter combinations, cold and warm caches, and imports during read traffic
- Test detail-queue bursts with a fixture upstream by default; never load-test BGG production directly

## 11. Observability and privacy

Record only allowlisted metrics:

- Search duration, result-count bucket, query-length bucket, match mode, and cache or snapshot status
- No-result counter without logging the raw search query
- Import status, snapshot age, changed row counts, and validation failures
- Hydration queue depth and age, attempt count, BGG status category, and cache hit rate
- Aggregate layout choice only when allowed by the existing analytics consent and scope

Do not store raw queries, tokens, BGG response bodies, private library state, or user identities in catalog telemetry.

## 12. Risks and mitigations

| Risk                                                       | Mitigation                                                                                                            |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| BGG changes its dump, API, or policy                       | Contract tests, schema validation, feature flags, an ADR, and a fresh review of official documentation before release |
| The full catalog is larger than expected                   | Streaming import, staging, indexed server queries, page limits, and capacity testing                                  |
| Search finds a title but images or filters are unavailable | Partial-data UX, lazy hydration, a coverage note, and a priority queue                                                |
| BoardgameTaste sends too much traffic to BGG               | Local title search, caching, batches of no more than 12, deduplication, bounded concurrency, and backoff              |
| A snapshot is corrupt or unexpectedly smaller              | Checksum, row thresholds, shrink guard, atomic switch, and retention of the previous snapshot                         |
| The table resembles BGG too closely                        | Borrow only the data-density concept; retain BoardgameTaste tokens, typography, navigation, and attribution           |
| Filters mislead users                                      | State that metadata filters cover the hydrated subset until detail coverage is sufficient                             |
| Migration disrupts existing clients                        | Additive schema and API changes, a compatibility window, feature flags, and a rollback path                           |

## 13. Product-level acceptance criteria

- A game present in the official dump can be found by title and can enter the BGG source or detail flow even if it has never existed in the `games` cache.
- Discover never downloads the full catalog, and every query has a bounded page size.
- Users can choose Cards, List, or Compact table, and their preference and navigation state can be restored.
- Title search remains available from a local snapshot when the BGG XML API is unavailable.
- Detail hydration does not block title results and remains within the request budget.
- Attribution and `Powered by BGG` are present on every public surface using BGG data.
- There are no undocumented endpoints, scraping, secret exposure, private-data leaks, or AI training.
- Relevant automated checks, Supabase tests, fixture E2E, accessibility tests, and load tests pass.
- Graphify and the handoff are updated when implementation or release evidence materially changes.

## 14. Recommended implementation starting point

Phase 0 is complete. Start with **Phase 1: full lightweight catalog importer design**, using the recorded `average` rating header, 179,619-row sample, zero-duplicate result, ranked/unranked coverage, checksum, and capacity estimate. Keep migration, importer, cron, and browse-route changes behind an explicit schema/API review.

Implement Phase 1 and Phase 2 before the layout selector. Changing only the presentation while retaining the 193-game index would not solve the underlying missing-game problem. Implement Cards, List, and Table only after the pagination API contract is stable to avoid rewriting client state management twice.

## 15. Official sources used for this plan

- BGG — Using the XML API: https://boardgamegeek.com/using_the_xml_api
- BGG — XML API documentation and CSV Downloads: https://boardgamegeek.com/wiki/page/bgg_xml_api
- BGG — XML API2: https://boardgamegeek.com/wiki/page/bgg_xml_api2
- BGG — XML API Terms of Use: https://boardgamegeek.com/wiki/page/XML_API_Terms_of_Use
