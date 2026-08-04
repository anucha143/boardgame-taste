# BoardgameTaste BGG Full-Catalog: Next-Agent Execution Plan

**Status:** Ready for the next AI agent  
**Prepared:** 2026-08-04 (Asia/Bangkok)  
**Repository:** BoardgameTaste  
**Primary objective:** Make the BGG-scale catalog reliable, searchable, and fast without risking the working production site.

## 1. Mission and intended outcome

Continue the full-catalog work already in progress. The long-term outcome is:

- BoardgameTaste can discover substantially all games present in BGG's approved all-games catalog source.
- Search does not depend on every game already having a fully hydrated BoardgameTaste detail record.
- The discovery UI supports scalable server-side pagination and multiple layouts, including a dense BGG-like table/list view.
- Search and browsing remain fast as the catalog grows.
- Imports are atomic, observable, reversible, and safe to repeat.
- Production remains unchanged until all explicit release gates are satisfied and the owner authorizes the production operation.

The highest-priority safely actionable work is **not** the new API or UI. First repair the repeatability of the database tests and the clean-Linux dependency installation, then harden and commit the Phase 1 foundation.

## 2. Verified repository and Git truth

The following was verified on 2026-08-04. Re-verify it at the beginning of the next session because it can change.

- Current branch: `master`
- Local `HEAD`: `03a2e2a170b00230a885e0f4fd59906783121b70`
- Local `origin/master`: the same commit
- Remote `refs/heads/master`: the same commit at the time of verification
- Latest commit title: `phase 0`
- The worktree is dirty and contains valuable, uncommitted Phase 1 work.
- Treat every existing modification and untracked file as user-owned work. Do not reset, discard, overwrite, or broadly reformat it.
- No production migration, production import, production cron, deployment, push, or route change was performed during this work.

The dirty worktree includes changes to the handoff/architecture documents, Graphify outputs, `package.json`, the BGG dump inspector, generated database types, and these important untracked files:

- `scripts/import-bgg-catalog-snapshot.mjs`
- `scripts/import-bgg-catalog-snapshot.test.mjs`
- `src/modules/catalog/catalog-name.ts`
- `src/modules/catalog/catalog-name.test.ts`
- `src/modules/catalog/discovery-contract.ts`
- `src/modules/catalog/discovery-contract.test.ts`
- `supabase/migrations/202608040001_bgg_catalog_snapshots.sql`
- `supabase/tests/bgg_catalog_snapshots.test.sql`

Do not run `git pull`, switch branches, stash, or perform cleanup before inspecting the exact current state and understanding the overlap with these files.

## 3. Existing implementation inventory

### Phase 0 already committed

Commit `03a2e2a` contains the catalog feasibility work, planning/architecture documents, inspector, fixture, Graphify updates, and related dependency-lock changes.

The official BGG CSV previously inspected had:

- 179,619 valid and distinct rows
- zero invalid rows
- zero duplicate BGG IDs
- file size: 11,236,448 bytes
- SHA-256: `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`
- estimated lightweight catalog storage: approximately 44.14 MB

### Uncommitted Phase 1 foundation

The current migration introduces:

- `bgg_catalog_snapshots`
- `bgg_catalog_items`
- a partial unique index allowing only one active snapshot
- active SHA uniqueness
- prefix, rank, and rating indexes
- row-level security and restricted grants
- `activate_bgg_catalog_snapshot`, including validation, shrink protection, idempotency, delta metrics, retirement, and activation
- `restore_bgg_catalog_snapshot`, restricted to the service role

The current importer:

- is dry-run by default
- requires `--apply` before any database write
- streams parsed records to temporary JSONL instead of keeping the whole dump in memory
- validates minimum rows, invalid-row ratio, duplicate IDs, and optionally SHA-256
- writes batches of at most 1,000 rows through Supabase
- requires `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` only for apply mode
- invokes the activation RPC after staging
- removes its temporary file in `finally`

Supporting work includes:

- exported parsing helpers and `onRow` support in `scripts/inspect-bgg-catalog-dump.mjs`
- an importer test script exposed through `test:catalog-import`
- deterministic catalog-name normalization using NFKC, trimming, lowercasing, and whitespace normalization
- a draft Zod discovery contract with bounded query, sort, limit, cursor, result, coverage, freshness, and request metadata
- generated database types for the new tables and RPCs

There is currently no `/api/catalog/discover` route, catalog-query repository, or Discover-page implementation using this catalog. Do not add these until the P0 foundation gates below pass.

## 4. Critical evidence correction

Earlier working notes stated that all database tests passed after the local import rehearsal. That evidence is no longer reliable.

The current `supabase test db` run fails 15 of the 21 new catalog-snapshot assertions when the local database already contains the real active snapshot of 179,619 rows. The pgTAP test inserts tiny two-row snapshots and assumes there is no pre-existing active snapshot; the activation shrink guard correctly rejects the tiny replacement.

This is currently a **test isolation and repeatability defect**, not evidence that the activation RPC itself is broken.

The test must be corrected so it passes in both situations:

1. a clean/reset local database with no active snapshot; and
2. a populated local database containing a real active snapshot.

The test runs inside a transaction, so it should isolate its fixture state while guaranteeing rollback restores the user's real local state. Do not delete or permanently retire the real snapshot merely to make the test pass. After repairing the test, rerun it in both database states before updating any handoff claim to “passing.”

Also avoid posting raw `supabase status` output in public logs or chat because it prints local development credentials. Never copy those values into documentation, commits, CI logs, or messages.

## 5. Exact next-agent starting sequence

Read `AGENTS.md` and `docs/AGENT_HANDOFF_2026-08-02.md` first. Use Graphify before broad source exploration.

Run these read-only checks from the repository root:

```powershell
git status --short --branch
git rev-parse HEAD
git rev-parse origin/master
git ls-remote origin refs/heads/master
git log -5 --oneline --decorate
git diff --check
graphify query "What connects the BGG catalog snapshot migration, importer, database tests, discovery contract, generated types, and CI toolchain?"
```

Inspect the failed GitHub Actions run and confirm that the failure is still relevant:

```powershell
gh run view 30857774944 --log-failed
```

Run the current local baseline without changing files:

```powershell
npm.cmd run test:catalog-spike
npm.cmd run test:catalog-import
npm.cmd run check
supabase db lint --local --level warning
supabase test db
```

Expected baseline from the latest verification:

- catalog spike tests: 4/4 pass
- importer tests: 3/3 pass
- `npm.cmd run check`: passes, including 29 Vitest files / 102 tests and production build
- local database lint: no schema errors
- database tests: currently fail because of the populated-active-snapshot isolation issue described above
- GitHub Actions run `30857774944`: fails at clean Linux `npm ci`

If the results differ, record the new evidence and diagnose that before changing implementation.

## 6. P0: restore a trustworthy foundation

### P0-A. Make the pgTAP snapshot tests isolated and repeatable

Primary file: `supabase/tests/bgg_catalog_snapshots.test.sql`

Requirements:

- Preserve all real local records after the test transaction rolls back.
- Establish a deterministic fixture baseline inside the transaction before inserting the tiny test snapshots.
- Exercise activation, idempotency, shrink protection, restore, authorization, and delta metrics against test-owned fixtures.
- Do not weaken the production shrink guard simply to accommodate the test.
- Do not use a destructive database reset as the only passing path.
- Verify the test once against a database that already has an active 179,619-row snapshot.
- Also verify the clean-database case in an isolated disposable local environment or a carefully controlled reset/reseed workflow. Confirm exact targets before any destructive reset.

Consider temporarily retiring the pre-existing active row within the test transaction before creating fixtures. Confirm that all uniqueness constraints, metrics, and restore assertions remain meaningful. The final rollback must return the database to its exact pre-test state.

Acceptance criteria:

- `supabase test db` passes repeatedly without changing the pre-existing active snapshot.
- A second consecutive test run also passes.
- The clean-database case passes.
- The production migration logic remains unchanged unless a separately demonstrated migration defect requires a narrowly scoped fix.

### P0-B. Repair reproducible clean-Linux dependency installation

GitHub Actions run `30857774944` fails in all jobs during `npm ci`. The reported Linux error says that `@emnapi/runtime@1.11.3` is missing from the lockfile. Local Windows installation/checks passing do not prove a clean Linux install is reproducible.

Requirements:

- Reproduce using Linux with Node 24 and the repository's intended npm version, preferably in a disposable container or clean CI-equivalent environment.
- Determine which dependency requires `@emnapi/runtime@1.11.3`; do not manually invent a lockfile entry.
- Regenerate/fix `package-lock.json` using the selected, pinned package-manager version.
- Verify `npm ci`, not only `npm install`.
- Pin the npm/toolchain expectation so future developers and CI use the same lockfile semantics.
- Review whether CI's unpinned `supabase/setup-cli@v2` introduces additional nondeterminism.

Current environment evidence:

- local Node: `v24.10.0`
- local npm: `11.6.1`
- project dependency: `supabase: ^2.109.1`
- local Supabase CLI observed: `2.109.1`
- CI uses Node 24, an unpinned npm, and an unpinned Supabase setup action version

Acceptance criteria:

- A fresh Linux workspace can run `npm ci` successfully.
- The full CI command sequence passes locally or in a branch CI run.
- Package-manager and Supabase CLI expectations are explicit and deterministic.
- No dependency cache or pre-existing `node_modules` is required for success.

### P0-C. Reconcile generated database types without hiding real changes

`src/types/database.generated.ts` currently contains broad formatting churn mixed with the actual catalog table/RPC additions.

Requirements:

- Pin/use the intended Supabase CLI version.
- Regenerate the types from the correct local schema.
- Compare with whitespace-insensitive diff to identify the semantic additions.
- Avoid committing unrelated full-file formatting churn if a deterministic generation path can eliminate it.
- Do not hand-edit generated types unless the repository explicitly documents that workflow.

Acceptance criteria:

- Generated types match the migration and can be reproduced with the documented command/tool version.
- The committed diff is reviewable and does not conceal unrelated changes.

## 7. Phase 1 hardening before commit

After P0 is green, review the migration/importer as one system. Add tests or code only where the risk is real and demonstrable.

Required cases:

- two importers attempting activation concurrently
- a partial batch failure before activation
- cleanup of temporary files on parse, upload, and activation failures
- clear retention behavior for failed/staging snapshots
- explicit retention or purge policy for retired snapshots
- idempotent re-import of an already-active SHA
- shrink-guard override behavior and auditability
- no service-role key, authorization header, raw CSV content, or sensitive environment values in logs
- bounded memory and batch sizes for the full dataset
- JS importer normalization and TypeScript query normalization cannot silently drift; prefer a shared source or golden cross-runtime fixtures

Do not add a scheduled production importer yet. The currently safe acquisition path is an approved owner downloading the official BGG file in a logged-in browser and supplying it to the local `--file` importer.

The BGG XML API Bearer token works for supported XML endpoints, but the `data_dumps/bg_ranks` request has been intercepted by a Cloudflare challenge (`403` with `Cf-Mitigated: challenge`) before normal BGG API authorization can complete. Do not automate browser cookies, bypass Cloudflare/CAPTCHA, scrape hidden signed URLs, or use a headless anti-bot workaround. A production schedule remains blocked until BGG offers an authorized server-delivery method or explicitly approves another operational path.

## 8. Commit strategy

Keep commits small enough to review and revert independently. Suggested boundaries:

1. **CI/toolchain reproducibility** — lockfile repair, npm/toolchain pinning, CI pinning if needed.
2. **Phase 1 catalog foundation** — migration, pgTAP tests, importer, importer tests, normalization, generated types, and closely related documentation.
3. **Phase 2 discovery API** — repository/query implementation, route, contract, tests, telemetry, and performance evidence.
4. **Phase 3 discovery UI** — server-driven pagination, layout choices, URL state, accessibility, and UI tests.

Before staging, inspect every path. Do not use `git add .` on this dirty worktree. Graphify cache files may be generated and dirty by design; review repository policy and stage only the intended graph artifacts.

Do not push, deploy, apply a production migration, or import into production without explicit owner authorization.

## 9. Phase 2: discovery API plan

Start only after P0 and Phase 1 gates are green.

### Query architecture

- Add a server-only repository that always queries the single active catalog snapshot.
- Keep the lightweight catalog independent from fully hydrated `games` detail records.
- Optionally left-join hydrated BoardgameTaste data; a missing detail row must not hide the catalog result.
- Return `detailAvailable` so the UI can distinguish discoverable-only records from fully hydrated records.
- Use deterministic sorting and cursor pagination. The cursor must encode every value required to continue the chosen ordering without duplicates or gaps.
- Implement exact and normalized-prefix matching first. Add `pg_trgm` or fuzzy matching only after measuring real queries and index plans.
- Bound query length and page size according to the existing Zod contract.
- Never expose the service-role key to client code.

### Ranking and pagination

For text search, define an explicit and testable ordering such as:

1. exact normalized name
2. normalized prefix
3. measured fuzzy relevance, only if enabled
4. BGG rank with nulls last
5. stable BGG ID tie-breaker

For rank/rating/name sorts, define corresponding stable tie-breakers and cursor encoding. Do not use unbounded `OFFSET` for deep pages.

### Operational protections

- Apply rate limiting appropriate to an unauthenticated discovery endpoint.
- Add request IDs, duration, result count, selected sort, cache status, and snapshot identity to telemetry.
- Do not log raw user search text unless privacy policy explicitly permits it; normalized hashes or coarse metrics are safer.
- Add cache headers or server cache behavior only after confirming freshness requirements during snapshot activation.
- Ensure an activation produces an atomic switch so API requests never observe a partially loaded catalog.

### Phase 2 verification

- Contract validation tests
- exact/prefix/empty-query behavior
- every sort direction and null ordering
- cursor continuity with duplicate ranks/ratings/names
- missing hydrated-detail rows remain discoverable
- inactive snapshots are never returned
- query-plan inspection against the full local 179,619-row snapshot
- latency measurement for first page and deep cursor pages
- authorization tests proving clients cannot mutate catalog tables or invoke protected operations

## 10. Phase 3: discovery UI plan

Implement UI only after the API contract and performance are stable.

- Keep the existing working experience as a backward-compatible default during rollout.
- Add user-selectable card, compact list, and dense table layouts; a BGG-like table is a presentation option, not a requirement to copy BGG's page structure.
- Use server-side pagination/cursors. Never download the entire catalog into the browser.
- Persist query, sort, filters, layout, and cursor/page state in the URL where practical.
- Clearly identify results whose BoardgameTaste detail is not yet hydrated.
- Preserve keyboard navigation, focus state, semantic table/list markup, screen-reader labels, responsive behavior, and touch targets.
- Use image lazy loading and stable dimensions to avoid layout shifts.
- Consider row virtualization only after profiling shows DOM rendering is the bottleneck; it does not replace server pagination.
- Add loading, empty, error, stale-snapshot, and retry states.

## 11. Production gates and no-go conditions

Production operations require explicit owner approval and all relevant gates below:

- clean Linux `npm ci` and complete CI are green
- local/database tests are repeatable in clean and populated states
- migration has been reviewed and linted
- importer full-file dry run passes with expected count and SHA
- activation and rollback/restore are rehearsed locally
- expected production database capacity, statement timeouts, upload duration, and backup/restore posture are confirmed
- secrets are present only in approved server/CI secret storage
- an approved and repeatable BGG data-acquisition path exists
- monitoring and a rollback owner are identified

No-go conditions include:

- unresolved CI lockfile failure
- pgTAP passing only after deleting local/production-like data
- reliance on Cloudflare bypass or copied browser cookies
- importer logs containing secrets or raw protected data
- inability to restore the prior snapshot
- API query plans that degrade materially on the full local catalog
- any production mutation without explicit owner authorization

## 12. Verification matrix

Run the relevant subset after each narrow change and the complete matrix before handoff/commit:

```powershell
npm.cmd run test:catalog-spike
npm.cmd run test:catalog-import
npm.cmd run check
supabase db lint --local --level warning
supabase test db
git diff --check
graphify update .
git status --short --branch
```

Also verify in a clean Linux environment:

```bash
npm ci
npm run check
```

For database-test repeatability, run `supabase test db` twice consecutively against the populated local environment, then separately prove the clean-database case using an isolated/disposable environment.

If code changes affect browser behavior, add targeted Playwright coverage only when the route/UI exists. Do not add E2E scaffolding for work that has not been implemented.

## 13. Immediate definition of done

The next agent's first deliverable is complete only when:

- the new pgTAP tests pass repeatedly without permanently modifying the real active local snapshot
- the same tests pass in a clean isolated database
- clean Linux `npm ci` succeeds with a documented/pinned toolchain
- the full local verification matrix is green
- generated types are reproducible and reviewable
- Phase 1 changes are reviewed for secret safety, atomic activation, failure cleanup, and rollback
- evidence in the handoff documents is updated to match the latest real runs
- Graphify is updated after code changes
- changes are split into reviewable commits, but are not pushed without owner approval

Do not begin the production migration or scheduled import as part of this definition of done.

## 14. Required next handoff update

Before stopping, update the existing handoff or create a dated successor containing:

- exact local and remote commit SHAs
- exact dirty/staged paths
- commands executed and their pass/fail counts
- CI run URLs and the actual failing/passing stage
- database state used for each test run, without credentials
- whether a full real CSV dry run or local apply was performed
- snapshot row count and SHA, if verified
- any schema/API contract decisions made
- production actions explicitly not performed
- the exact first command and highest-priority task for the following agent

Never preserve a stale “all tests passing” claim after later evidence contradicts it.
