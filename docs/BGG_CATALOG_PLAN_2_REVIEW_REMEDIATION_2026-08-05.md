# BoardgameTaste Plan 2 Review Remediation

> Date: 2026-08-05 (Asia/Bangkok)
> Audience: the next AI coding agent
> Status: remediation is accepted for review/merge coordination; code SHA `23f5e6a` has fresh green CI run `31322160271`
> Scope: correctness, cursor integrity, query performance, telemetry, and completion of the Phase 2 verification gate
> Out of scope: Phase 3 Discover UI, production schema changes, production imports, and BGG scheduling

## Implementation update — 2026-08-09

- CI now creates a process-only random `CATALOG_DISCOVERY_CURSOR_SECRET` for the real local-Supabase browser job; the value is not committed or printed.
- Cursor pages return `private, no-store`, while immutable first pages retain bounded shared caching. Invalid/expired cursor responses are also `no-store` and emit redacted rejection telemetry without the raw cursor.
- The full-snapshot harness compares HTTP and deep RPC pages with an independent table query, covers six sort families at offsets including ranked/unranked transition, 100,000, and the final rows, independently verifies nonempty relevance scoring/cursor continuity, records `EXPLAIN (ANALYZE, BUFFERS)` summaries, and enforces 20-sample warm p95 thresholds (title <= 300 ms; browse/filter <= 400 ms). HTTP samples use two honest rate-limit windows rather than bypassing the public limit.
- pgTAP cursor tests now exhaust the eight-row fixture for all six sorts, including duplicate names/ranks/ratings and null/sentinel tails.
- `npm.cmd run check` passed locally on 2026-08-09: lint, typecheck, 32 Vitest files / 121 tests, and production build. Schema lint and 155/155 pgTAP assertions passed. The revised 179,619-row harness passed 89 HTTP requests across two rate-limit windows plus independent deep RPC checks: warm HTTP p95 was 272.31 ms for exact title search, 237.35 ms for rank cursor browse, and 70.46 ms for the representative hydrated filter. Rank RPC p95 decreased from 204.91 ms shallow to 57.40 ms at the final offset; snapshot identity/count/checksum were unchanged.
- Independent re-review found no remaining Critical or Important issues. PR #8 code head `23f5e6a9251757805e97fb749238a1ddfe83f048` passed GitHub Actions run `31322160271`: `quality`, `browser`, and `supabase`, including the real local-Supabase browser journey. Vercel preview checks also passed. This evidence does not authorize migration/import/deployment.

## 1. Required starting sequence

Follow this sequence before editing anything:

1. Read `AGENTS.md` completely.
2. Read `docs/AGENT_HANDOFF_2026-08-02.md`, especially the latest Plan 2 continuation update.
3. Read this document completely.
4. Verify the current repository state. Do not assume the evidence below is still current:

   ```powershell
   git status --short --branch
   git rev-parse HEAD
   git rev-parse @{upstream}
   git log -5 --oneline --decorate
   gh pr view 8 --json state,mergeStateStatus,headRefOid,statusCheckRollup,url
   ```

5. Use the existing Graphify graph before broad source exploration:

   ```powershell
   graphify query "How do the catalog discovery cursor, Supabase repository, discovery RPC, route telemetry, and snapshot lifecycle interact, and where should Plan 2 review remediation be implemented?" --budget 6000
   ```

6. Verify whether migration `202608040002_bgg_catalog_discovery.sql` has been applied anywhere outside disposable/local development. It was not authorized for production as of this review. If it is still unshipped, amend the existing migration. If it has been applied to any shared environment, preserve migration immutability and add a new corrective migration instead.
7. Verify the populated local snapshot before relying on it:

   ```sql
   select id, status, row_count, valid_row_count, source_sha256, activated_at
   from public.bgg_catalog_snapshots
   order by created_at desc;
   ```

8. Briefly report the verified Git, CI, migration, and local snapshot state before implementation.

Do not start Phase 3 UI work until every exit criterion in this document is satisfied.

## 2. Review baseline to re-verify

At review time, the following evidence was current:

- Branch: `codex/bgg-catalog-phase1-hardening`
- Commit: `435eb2ca079ef56af6525066161b0dc9ed686362` (`Plan 2`)
- Local branch, upstream branch, and PR #8 head matched.
- Worktree was clean.
- GitHub Actions run `30956413111` passed `quality`, `browser`, and `supabase` for the exact Plan 2 commit.
- PR #8 reported `mergeStateStatus: CLEAN`.
- Vercel preview deployment succeeded, but its runtime endpoint was protected by Vercel SSO and could not be externally exercised without authorization.
- `npm.cmd run check` passed 32 Vitest files / 115 tests and the production build.
- `npm.cmd run db:test` passed 139/139 pgTAP assertions.
- Local active snapshot ID was `32d21d6c-27a6-48b5-9893-b3a2f310bb7a` with 179,619 valid rows.
- No production migration, import, or runtime change was authorized or performed during review.

This is historical evidence only. Re-run the checks rather than copying these values into a new handoff.

## 3. Blocking review findings

### Finding A — full-result metadata is recomputed on every cursor page (P1)

Relevant files:

- `supabase/migrations/202608040002_bgg_catalog_discovery.sql`
- `src/modules/catalog/discovery-repository.server.ts`
- `src/modules/catalog/discovery-cursor.server.ts`

The current RPC creates `matched`, then computes these window aggregates over the entire matched result before applying the cursor predicate and page limit:

- `count(*) over ()`
- hydrated detail count
- newest hydrated detail timestamp

Consequently, keyset pagination avoids `OFFSET` but still performs full-result metadata work on every page. This makes page cost depend on the complete result set rather than primarily on page size.

Measured through the real local HTTP route over the 179,619-row snapshot:

- 45 sequential rank pages / 1,080 unique IDs
- no duplicate IDs in that sample
- stable `resultCount`
- p50: 411 ms
- p95: 465 ms
- maximum: 709 ms
- complexity first page: 434 ms

The documented browse/filter target is p95 <= 400 ms for a 24-item page. Local measurements are not production capacity evidence, but these results fail to prove the target and identify avoidable repeated work.

### Finding B — cursors are encoded but not authenticated (P2)

Relevant files:

- `src/modules/catalog/discovery-cursor.server.ts`
- `src/modules/catalog/discovery-cursor.server.test.ts`
- `src/modules/catalog/discovery-repository.server.ts`

The cursor is canonical Base64URL JSON. The query fingerprint is an unkeyed SHA-256 hash. Both can be recomputed by a caller, so schema validation and canonical encoding do not provide authenticity.

The repository falls back to cursor-provided `resultCount`, `detailCount`, and `detailNewestAt` when the selected position returns no rows. A fully canonical forged cursor was accepted by the real local HTTP route and returned:

```json
{
  "items": [],
  "resultCount": 999999999,
  "detailFreshness": {
    "newestAt": "2099-01-01T00:00:00.000Z",
    "coverage": "full"
  }
}
```

The existing tampering test only damages the encoded string. It does not modify the JSON, encode it canonically again, and prove that a validly shaped forged payload is rejected.

An unsigned cursor can also select an arbitrary active or retired snapshot known to the caller. Continuing on a retired immutable snapshot may be a valid pagination policy, but only an authentic, unexpired cursor issued by the server may select it.

### Finding C — required snapshot identity telemetry is incomplete (P2)

Relevant files:

- `src/app/api/catalog/discover/route.ts`
- `src/modules/catalog/discovery-contract.ts`
- `src/modules/catalog/discovery-repository.server.ts`

The route logs `catalogSnapshotAt`, but not the snapshot UUID. The Phase 2 operational requirements explicitly call for snapshot identity. A timestamp is not sufficient to correlate an incident to one immutable snapshot, especially while a signed cursor is allowed to continue on a retired snapshot.

The current `cacheStatus: "snapshot"` value is also a static label, not an observed cache hit/miss. Do not present it operationally as actual cache-hit evidence. Either rename it to an accurate strategy label or implement measurable cache-status semantics.

### Finding D — the Phase 2 verification matrix is incomplete (P1 release gate)

The existing tests cover useful contract and route behavior, but Plan 2 still lacks automated or recorded evidence for:

- all six sorts with their actual direction and null/sentinel ordering;
- cursor continuity across duplicate ranks, ratings, and normalized names;
- transitions into null rank, year, rating, and complexity groups;
- first-page and deep-cursor latency through the repository and HTTP route;
- realistic combinations of hydrated filters;
- signed cursor expiry, query mismatch, and retired-snapshot policy;
- a real Supabase repository/route path against the populated 179,619-row snapshot.

## 4. Required implementation order

### Step 1 — define the cursor trust and lifetime contract

Before changing SQL, write down and test these decisions:

1. A cursor must be authenticated with an HMAC using a server-only secret of at least 32 random bytes.
2. Use a domain-separated message such as `boardgametaste:catalog-discovery:v2:<payload>`.
3. Use `timingSafeEqual` to compare signatures.
4. Use a new cursor version. Because the route is not production-authorized, rejecting version 1 is preferred unless current-state verification proves compatibility is required.
5. Include `issuedAt` and `expiresAt`, or an equivalent bounded lifetime. Expired cursors must return the existing safe 400 response.
6. The signature must cover the complete payload, including snapshot ID, query fingerprint, sort position, counts, and freshness metadata.
7. A signed, unexpired cursor may continue on its immutable active or retired snapshot. A new request must always choose the single active snapshot.
8. Staging, failed, or unknown snapshots must never be selected by the public route.

Preferred environment design:

- Add a dedicated server-only `CATALOG_DISCOVERY_CURSOR_SECRET` and validate it in Supabase/production mode.
- Document generation and deployment requirements without printing or committing the value.
- A deterministic fixture-only fallback is acceptable only when `APP_DATA_MODE=fixture`.
- Do not expose the secret to `NEXT_PUBLIC_*` variables or browser bundles.
- Do not mutate Vercel or production environment variables without explicit owner authorization.

Required cursor tests:

- valid round trip;
- malformed encoding rejected;
- valid JSON changed and canonically re-encoded without a new signature rejected;
- payload changed while retaining the old signature rejected;
- expired cursor rejected;
- query/filter/sort/limit mismatch rejected;
- snapshot ID substitution rejected;
- longest allowed title position remains within the request limit;
- no secret or raw signed payload appears in logs or client error messages.

### Step 2 — remove full-result recounting from cursor pages

Refactor the database/repository boundary so page retrieval and metadata calculation are not unconditionally coupled.

Required behavior:

1. First-page requests obtain authoritative result/detail metadata.
2. Subsequent pages reuse metadata only from a successfully authenticated and unexpired cursor.
3. Cursor-page SQL must not execute the full-result window aggregates merely to return a bounded page.
4. The returned page must still request `limit + 1` so `hasNextPage` remains authoritative.
5. Filtered counts must describe the complete filtered result, not only the visible page.
6. Empty first-page results must return authoritative zero metadata.
7. A valid cursor positioned beyond the final row must return the previously authenticated metadata, zero items, and no next cursor.

Implementation options, in preference order:

1. Split page retrieval from metadata retrieval and call metadata only for the first page.
2. Use distinct PL/pgSQL branches for first-page and cursor-page queries so PostgreSQL can produce different plans and genuinely skip the aggregate branch.
3. Add an explicit `p_include_metadata` argument only if `EXPLAIN (ANALYZE, BUFFERS)` proves PostgreSQL does not still execute the expensive work when it is false.

For an empty, unfiltered query, prefer the authoritative snapshot row count already stored in `bgg_catalog_snapshots` instead of recounting all catalog items. Obtain hydration count/freshness with a query that begins from the much smaller hydrated `games` set and uses the snapshot/BGG ID index. Confirm the plan rather than assuming join order.

Do not weaken correctness merely to hit the latency target. If exact filtered counts remain expensive, the response contract already permits a nullable count; define and test when `null` is returned rather than returning a misleading number.

### Step 3 — inspect and specialize sort plans only where evidence requires it

After removing repeated metadata work, run `EXPLAIN (ANALYZE, BUFFERS)` for:

- relevance: exact, prefix, trigram, and no-result queries;
- rank;
- rating;
- normalized name;
- year, including missing hydrated year;
- complexity, including missing hydrated complexity;
- representative player, duration, type, category, and mechanic filters;
- first page and deep cursor positions.

The current dynamic `ORDER BY CASE WHEN p_sort = ...` may prevent optimal index use. If plans still scan/sort the full snapshot for a small page, use separate SQL branches or separate server-only RPCs per ordering family. Add an index only when a measured plan justifies it.

Keep the trigram index growth across retained snapshots in view. If multiple retired snapshots materially increase trigram cost, document and implement an explicit retention/purge or snapshot-aware index strategy rather than allowing unbounded growth.

### Step 4 — make snapshot telemetry operationally useful

Return snapshot identity from the repository as server-internal metadata and include it in success/failure telemetry.

Required fields:

- request ID;
- duration;
- query length only, never raw query text;
- selected sort and page size;
- result count when available;
- catalog snapshot UUID;
- catalog snapshot timestamp;
- whether the request is a first page or cursor page;
- an accurate cache strategy/status field.

The snapshot UUID does not have to become part of the public response unless the product contract needs it. Avoid accidentally exposing server-only repository fields when parsing the response schema.

### Step 5 — complete automated correctness coverage

Expand the small deterministic database fixture to contain:

- duplicate ranks;
- duplicate ratings;
- duplicate normalized names with different BGG IDs;
- null rank;
- null rating if the schema permits it;
- hydrated and unhydrated year values;
- hydrated and unhydrated complexity values;
- a board game and an expansion;
- multiple categories and mechanics.

For every sort, assert:

1. the exact expected complete order;
2. page boundaries at more than one limit;
3. no duplicates or gaps after concatenating all pages;
4. stable result/detail metadata;
5. deterministic BGG ID tie-breaking;
6. documented sentinel/null placement.

Add repository integration coverage, not only demo-repository coverage. Mocked Supabase-chain tests are useful for errors but do not prove RPC argument mapping or real row decoding.

### Step 6 — add a full-snapshot verification harness

Create a repeatable local-only verification command or script for the populated 179,619-row snapshot. It must fail safely when the expected local Supabase instance or active snapshot is absent.

The harness must:

- verify the active snapshot identity and count before testing;
- exercise every sort through the Supabase repository;
- exercise at least one real local HTTP request for each sort;
- test common successful searches, prefix searches, fuzzy searches, and no-result searches;
- test representative hydrated-filter combinations;
- verify cursor continuity at early pages and selected deep positions;
- cover the ranked-to-unranked boundary and null/sentinel groups;
- report payload size and latency without logging raw query text or secrets;
- leave the active snapshot and all row counts unchanged;
- avoid bypassing authorization checks in the HTTP verification path;
- account for the public endpoint rate limit rather than disabling it silently.

For performance evidence, collect enough warm samples to calculate a meaningful p50 and p95. Record cold-start/first-compilation results separately. At minimum, record sample count, machine/environment, sort/filter, page type, p50, p95, maximum, returned rows, and query-plan summary.

## 5. Required verification commands

Use repository scripts where possible. On Windows PowerShell, call `npm.cmd` when execution policy blocks `npm.ps1`.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd run test
npm.cmd run build
npm.cmd run db:lint
npm.cmd run db:test
```

Also run:

- targeted cursor tests after each trust-contract change;
- the new repository/database ordering tests;
- the full-snapshot verification harness;
- `EXPLAIN (ANALYZE, BUFFERS)` evidence for every sort family;
- a second `db:test` run while the real active snapshot remains populated;
- `git diff --check`;
- targeted Prettier checks for all touched source, test, migration, and documentation files.

After code changes, refresh the project graph as required by `AGENTS.md`:

```powershell
graphify update .
```

Then verify that only expected source, test, migration, documentation, generated type, and Graphify files changed.

## 6. Performance and correctness exit criteria

Plan 2 is accepted only when all of the following are true:

- Title-search API p95 is <= 300 ms in the database region or the documented representative environment.
- Browse/filter API p95 is <= 400 ms for a 24-item page.
- Cursor-page work does not recompute full-result metadata.
- Deep-page latency remains stable and does not grow with logical page depth.
- All six sorts pass complete-order and paginated-order assertions.
- Duplicate rank/rating/name and null/sentinel boundaries produce no duplicates or gaps.
- A canonically re-encoded forged cursor is rejected.
- Expired, query-mismatched, and snapshot-substituted cursors are rejected safely.
- New requests use only the active snapshot.
- Only authentic, unexpired cursors may continue on a retained retired snapshot.
- Anonymous and authenticated database roles cannot invoke the service-only discovery RPC or mutate catalog tables.
- Snapshot UUID appears in operational telemetry without exposing secrets or raw search text.
- Full local quality, build, database lint, and database test suites are green.
- The populated 179,619-row snapshot is unchanged after verification.
- The exact reviewed commit has fresh green GitHub CI.
- No production schema/import/environment operation has occurred without explicit owner approval.

## 7. Suggested reviewable commit structure

Keep changes reviewable and avoid mixing Phase 3 UI work:

1. `fix(catalog): authenticate discovery cursors`
2. `perf(catalog): separate discovery page and metadata queries`
3. `test(catalog): cover sort boundaries and full-snapshot discovery`
4. `docs(catalog): record Plan 2 remediation evidence`

If migration state requires a corrective migration, keep it in the performance commit with regenerated database types. Do not rewrite an already-applied shared migration.

## 8. Handoff requirements

Before handing off, update `docs/AGENT_HANDOFF_2026-08-02.md` with:

- exact branch and commit SHA;
- whether the discovery migration was amended or superseded and why;
- cursor version, secret requirements, expiry, and retired-snapshot policy;
- test counts and exact commands;
- active snapshot ID/count/checksum before and after verification;
- per-sort first-page and deep-page latency evidence;
- important query-plan observations;
- CI run URL and exact-head confirmation;
- any remaining production authorization blockers;
- the next agent's exact first command.

Do not state that Plan 2 is complete merely because unit tests and CI are green. Completion requires the full correctness, trust-boundary, and performance exit criteria above.

## 9. Stop conditions

Stop and ask the owner before:

- applying any migration to linked, preview, staging, or production Supabase;
- importing or replacing any shared catalog snapshot;
- adding or rotating a Vercel/production secret;
- changing snapshot retention or deleting retired snapshots;
- weakening exact-count or freshness semantics;
- merging PR #8;
- starting Phase 3 UI work while any Plan 2 exit criterion remains open.
