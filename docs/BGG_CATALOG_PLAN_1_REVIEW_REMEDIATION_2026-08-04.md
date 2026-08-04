# BGG Catalog Plan 1 Review and Plan 2 Readiness Remediation

**Review date:** 2026-08-04 (Asia/Bangkok)  
**Verdict:** **Plan 1 complete on PR #8; Plan 2 entry gates are satisfied on this branch**
**Scope:** Finish and prove the Phase 1 catalog foundation before implementing the discovery repository or `/api/catalog/discover`.

## 1. Executive decision

Plan 1 gates pass, including the previously failing pgTAP repeatability, clean-Linux dependency installation, and the newly required multi-session lifecycle regression. The concurrency risk is remediated with a shared transaction advisory lock. The implementation is split into reviewable commits on PR #8, and GitHub Actions run `30875858359` passed all quality, browser, and Supabase jobs.

Plan 2 may begin from the reviewed branch after normal PR/merge coordination. Production migration/import/cron/deployment remains separately owner-authorized.

## 2. Evidence independently re-verified

The reviewer verified the following from the current worktree:

- Branch: `master`
- Local `HEAD`: `dbd1762ae0c8a4508900bea8607f3517a4d31889`
- Local `origin/master`: the same SHA
- Remote `refs/heads/master`: the same SHA
- The complete Plan 1 implementation is still modified/untracked work; none of it is present in `HEAD`.
- Latest remote CI for `HEAD`: GitHub Actions run `30870558162`, failed in the existing Supabase E2E flow because the signup password locator matched both password fields. The local selector/auth-flow fix and all later remediation changes are not pushed, so there is no fresh remote run for the current worktree.
- `npm.cmd run test:catalog-spike`: 4/4 passed.
- `npm.cmd run test:catalog-import`: 7/7 passed.
- `npm.cmd run check`: passed lint, typecheck, 29 Vitest files / 101 tests, and production build.
- Local Supabase CLI version: 2.109.1.
- Local schema lint: no schema errors.
- `supabase test db` through the pinned local CLI: 127/127 passed twice consecutively.
- `npm.cmd run test:catalog-concurrency`: three consecutive passes against the clean disposable database.
- The targeted localhost Chromium Supabase E2E passed 1/1; its marker report and moderation audit cleanup left zero matching rows, and the populated `db:test` suite passed 127/127 twice afterward.
- The populated active snapshot remained unchanged after both pgTAP runs:
  - snapshot ID: `32d21d6c-27a6-48b5-9893-b3a2f310bb7a`
  - rows: 179,619
  - SHA-256: `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`
- A clean read-only Linux container using Node 24.10.0 and npm 11.17.0 completed `npm ci`. Its default full `npm run check` was attempted, but Docker resource limits caused Vitest worker-start timeouts after lint/typecheck and most tests; no assertion failure was reported. A fresh GitHub runner still needs to confirm the full Linux check.
- `git diff --check` passed. The only output was existing CRLF/LF conversion warnings for generated Graphify files.
- No production migration, import, cron, deployment, push, or production mutation was performed during this review.

The clean Linux install emitted a non-fatal npm warning that `unrs-resolver@1.12.2` has a postinstall script not yet covered by `allowScripts`. Track this warning as dependency-policy follow-up; it is not the primary Plan 2 blocker. The clean Linux full check remains a runner-confirmation item because the local Docker attempt was resource-limited.

## 3. Blocking finding: activation is not fully serialized

### Severity

**P0 — correctness and safety boundary**

### Affected code

- `public.activate_bgg_catalog_snapshot` in `supabase/migrations/202608040001_bgg_catalog_snapshots.sql`
- `public.restore_bgg_catalog_snapshot` in the same migration
- the concurrency claim in `docs/architecture/ADR-004-bgg-full-catalog-snapshot-and-discovery-index.md`

### Why the current row lock is insufficient

The activation function first locks its candidate row and then selects the row whose status is currently `active` using `FOR UPDATE`. The partial unique index guarantees at most one active row at a time, but it does not guarantee that a waiting transaction compares against the latest active snapshot.

Under PostgreSQL's default `READ COMMITTED` behavior, this interleaving is possible:

1. Transactions A and B each lock different staging candidates.
2. A locks the current active snapshot; B waits for that old active row.
3. A retires the old snapshot, activates candidate A, and commits.
4. B rechecks the old row, which no longer matches `status = 'active'`; candidate A was not visible in B's already-started `SELECT ... FOR UPDATE` statement.
5. B can continue with `previous.id IS NULL` even though candidate A is now active.
6. Later statements can retire A and activate B, but B may bypass the shrink comparison and record incorrect `previous_snapshot_id` and delta metrics.

The unique partial index prevents two simultaneous active rows, but it does not prevent this stale/missing predecessor decision. Restore and activation can also race because they do not share a stable serialization lock.

The ADR currently says concurrent candidates either observe the newly active snapshot or fail atomically. That statement has not been proven by a regression test and is not guaranteed by the current locking design.

## 4. Required P0 remediation

### 4.1 Add a stable transaction-level serialization boundary

Make activation and restore acquire the same transaction-scoped lock before reading or changing candidate/current active state.

Preferred approach:

- Use a fixed, namespaced PostgreSQL transaction advisory lock.
- Acquire it at the beginning of both `activate_bgg_catalog_snapshot` and `restore_bgg_catalog_snapshot`, before candidate/current-active reads.
- Keep the existing row locks and unique partial index as defense in depth.
- Use a documented constant/key that cannot depend on snapshot identity; all catalog lifecycle operations must contend on the same key.
- Fully qualify built-in/database objects because both functions use `set search_path = ''`.
- Do not use a session-level advisory lock, because an exception or pooled connection could retain it beyond the transaction.

An alternative is a permanent singleton lock row/table, but only use it if the advisory-lock approach cannot be made clear and testable. Do not serialize on the candidate ID because different candidate IDs are exactly the concurrent case that must be serialized.

### 4.2 Add concurrency regression coverage

The test must use genuinely separate database sessions/connections. Sequential pgTAP assertions are not sufficient to prove this behavior.

Required scenarios:

1. Two different staging candidates activate concurrently from the same initial active snapshot.
2. The second lifecycle operation observes the actual current active snapshot after obtaining the shared lock.
3. Shrink protection cannot be bypassed by a candidate that waited behind another activation.
4. `previous_snapshot_id`, added/updated/retired metrics, and final active status are consistent with the real serialized order.
5. Concurrent activation and restore cannot leave zero active rows, two active rows, or misleading predecessor metadata.
6. A failed concurrent candidate remains auditable and does not replace the valid active snapshot.

Prefer a small Node integration test using two independent PostgreSQL connections or an equivalent deterministic database harness. Coordinate transaction timing explicitly; do not rely on a probabilistic race loop as the only proof. Keep fixture changes in transactions or use uniquely named test data with guaranteed cleanup.

### 4.3 Correct the ADR only after the test proves the behavior

Update ADR-004 to describe the stable shared transaction lock, the remaining partial unique-index protection, and the verified behavior. Do not retain the current row-lock serialization claim if the implementation has not yet changed.

### 4.4 Local resolution evidence — 2026-08-04

- `public.activate_bgg_catalog_snapshot` and `public.restore_bgg_catalog_snapshot` now acquire the same fixed `pg_catalog.pg_advisory_xact_lock(20260804, 1)` before lifecycle reads; existing row locks and the partial unique index remain defense in depth.
- `tests/integration/catalog-lifecycle-concurrency.test.mjs` uses four independent PostgreSQL sessions, waits for the second session to appear as an ungranted advisory lock waiter, and covers complete activation, shrink rejection/auditability, and activation-versus-restore ordering.
- The integration test passed three consecutive times against a clean disposable Supabase database. Every scenario ended with exactly one active snapshot and consistent predecessor/metric metadata.
- ADR-004 was updated only after this regression passed.

## 5. Required reproducibility cleanup

### 5.1 Standardize local Supabase commands

The repository now exposes cross-platform npm entry points backed by the pinned project-local Supabase CLI:

```powershell
npm.cmd run db:lint
npm.cmd run db:test
npm.cmd run db:types
npm.cmd run test:catalog-concurrency
```

Avoid documentation that assumes a global executable. The next-agent instructions and CI/local verification commands now use the same package-script path.

### 5.2 Make generated-type invocation context explicit

`npm.cmd run db:types` remains the documented entry point. The helper now resolves and executes the pinned project-local Supabase binary on every platform, so direct invocation is also deterministic when run from the repository root. CI uses `npm run db:types`, and two consecutive generations must produce no diff in `src/types/database.generated.ts`.


### 5.3 Review npm install-script policy

The clean Linux run passed, but npm 11.17.0 warned about the unapproved `unrs-resolver@1.12.2` postinstall. Determine whether the repository intentionally blocks that script and whether the dependency works through its verified fallback. Record the decision; do not approve install scripts without reviewing the package and lockfile provenance.

This warning can remain a documented follow-up if the clean Linux full check and relevant runtime tests continue to pass.

## 6. Commit and CI gate

After the concurrency remediation and all tests pass:

1. Inspect the entire dirty worktree and separate unrelated/user-owned changes.
2. Do not use `git add .`.
3. Do not stage generated `graphify-out/cache/ast/*.json` blindly; follow the repository's graph artifact policy.
4. Create reviewable commits, preferably:
   - CI/toolchain reproducibility;
   - Phase 1 catalog schema/importer/tests/types/docs;
   - concurrency serialization and integration regression, if it is clearer as a separate commit.
5. Keep Plan 2 code out of these commits.
6. Do not push without explicit owner authorization.
7. Once push/PR authorization is provided, obtain a fresh GitHub Actions run for the exact Phase 1 commit and require all jobs to pass.

The historical failed run `30857774944` and the latest remote run `30870558162` are not evidence against the local fixes, but neither can serve as green evidence for uncommitted code.

## 7. Exact next-agent starting sequence

```powershell
git status --short --branch
git rev-parse HEAD
git rev-parse origin/master
git ls-remote origin refs/heads/master
git diff --check
graphify query "Trace catalog snapshot activation and restore locking, importer failure handling, and database tests. Where can concurrent lifecycle operations observe stale active state?" --budget 5000
```

Then inspect:

```powershell
git diff -- supabase/migrations/202608040001_bgg_catalog_snapshots.sql
git diff -- supabase/tests/bgg_catalog_snapshots.test.sql
git diff -- docs/architecture/ADR-004-bgg-full-catalog-snapshot-and-discovery-index.md
```

Remember that the migration and tests are currently untracked, so plain `git diff` will not show their content. Read the untracked files directly and include them explicitly when reviewing/staging.

Implement the shared lifecycle lock and deterministic concurrency test before touching the discovery API.

## 8. Verification matrix after remediation

Use the project-local Supabase CLI or standardized package scripts:

```powershell
npm.cmd run test:catalog-spike
npm.cmd run test:catalog-import
npm.cmd run test:catalog-concurrency
npm.cmd run check
npm.cmd run db:lint
npm.cmd run db:test
npm.cmd run db:test
npm.cmd run db:types
git diff --check
graphify update .
git status --short --branch
```

Additional required checks:

- Run the new concurrency integration test repeatedly with deterministic orchestration.
- Confirm the real populated active snapshot is identical before and after pgTAP/integration tests.
- Confirm the clean/disposable-database test case still passes.
- Run clean Linux Node 24.10.0 + npm 11.17.0 `npm ci` followed by `npm run check`; local `npm ci` passed, while the Docker full-check attempt was resource-limited and therefore remains unconfirmed.
- Run generated-type verification twice and confirm the second run produces no diff.
- Inspect all failure logs for secrets, raw authorization values, or protected CSV content.

The concurrency test refuses non-local connections and refuses to run against a database with a pre-existing active snapshot; use the disposable database for that test when the populated rehearsal database is active.

## 9. Plan 2 entry gate

Plan 2 may begin only when all of these are true:

- activation and restore share a stable transaction-scoped serialization lock;
- deterministic multi-session tests prove shrink protection and predecessor metrics under concurrency;
- pgTAP passes twice against the populated local database and once in a clean disposable database;
- the populated active snapshot remains unchanged after tests;
- importer/spike/full application checks pass;
- clean Linux `npm ci` passes and a runner confirms `npm run check`;
- database types regenerate reproducibly through the documented command;
- ADR and handoff claims match the tested implementation;
- Phase 1 exists in reviewable commits;
- a fresh remote CI run is green before merge/release, once the owner authorizes a push/PR;
- no production operation has been inferred from this approval.

Only then start the server-only discovery repository and `/api/catalog/discover`. Production migration/import/cron/deployment remains a separate owner-authorized operation and is not authorized by completing this plan.

### Closure evidence — 2026-08-04

- Pull request: [#8 — Harden BGG catalog lifecycle and CI verification](https://github.com/anucha143/boardgame-taste/pull/8)
- Reviewable implementation commits:
  - `64c08ed` — `fix(catalog): serialize snapshot lifecycle`
  - `82fbc87` — `test(e2e): stabilize Supabase member journey`
  - `f487c03` — `docs: record catalog hardening evidence`
- Fresh GitHub Actions run: [30875858359](https://github.com/anucha143/boardgame-taste/actions/runs/30875858359)
- Green jobs: `quality`, `browser`, and `supabase`.
- The Supabase job passed schema lint, 127 pgTAP assertions, deterministic multi-session catalog concurrency coverage, generated-type reproducibility, and the real Supabase browser journey.
- No production schema, import, cron, configuration, or deployment operation was performed.
