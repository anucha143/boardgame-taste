# AI handoff: account recovery and minimal profile fields

Checkpoint date: 2026-09-03 (Asia/Bangkok). This file records implementation, verification, and PR preparation; it is not a production deployment record. Read it before continuing; verify the live working tree rather than assuming a prior chat completed a gate.

## Continuation: final commit and PR preparation

### Authorized production release preparation

After PR #23 at `2a92692e1f84db58029b3e7a280637e234481d4f` passed all five CI jobs ([run 33712189480](https://github.com/anucha143/boardgame-taste/actions/runs/33712189480)), the user explicitly authorized merge and production deployment in this task. This authorization supersedes the earlier no-deployment scope below for this release.

- Verified production Worker `boardgametaste-free` was serving `dc46a7ad9b79f762d8d6ee4598d0a12b52cef009`, version `7a93df94-b38b-4da8-be6f-99b4b7324b51`.
- Verified production Supabase project `zdmoirbonaweohfihgxh` is healthy and its 32 migration entries match the repository. The isolated release CLI workdir's production dry-run proposes only `202609020001_account_deletion_recovery_and_minimal_profile.sql`. The main workspace remains linked to the inactive Preview project; never infer production from its link.
- The first clean production-config build exceeded the required static-asset reserve by 19 bytes (196,589 bytes remaining versus 196,608 required). It was not uploaded or deployed. Deduplicated the recovery sign-in/MFA URL builders and derived the Restore permission directly from server status to reduce the bundle without changing behavior or lowering the gate. Targeted recovery/redirect tests passed 7/7, typecheck and changed-file ESLint/Prettier passed; Graphify was refreshed.
- Before deployment, rebuild this follow-up commit with verified production public configuration, pass the unchanged size gate and refreshed review/CI, prepare the Worker version, apply the single migration, then activate the prepared version and verify hosted behavior. Existing Worker secrets, Auth configuration, DNS, and maintenance schedules are outside this change.
- A Worker rollback also needs a reviewed compensating public-profile projection change: the previous Worker requires legacy projection keys that the new migration removes. The old production routine definitions were saved under ignored local release evidence before any database mutation. Keep the new recovery RPCs and retained data; do not reverse or edit the applied migration in place.

The user resumed this handoff on 2026-09-03. The final pre-commit check confirmed branch `codex/fix-deletion-recovery-profile-fields` and base `dc46a7ad9b79f762d8d6ee4598d0a12b52cef009`; remote `master` was still at the same base and no PR existed for this branch at the time of that check.

- Inspected the tracked implementation diff and the untracked migration, recovery component, and recovery/API/settings tests. No further implementation changes were needed; the prior completed reviewer assessment still applies.
- Local Supabase database was healthy. Regenerated database types using the repository's local-only command and confirmed their SHA-256 was identical to the reviewed file. No database reset or migration rerun was needed.
- `git diff --check` and changed-source/document Prettier checks passed.
- Secret-pattern and sensitive-filename scans passed across 78 added/modified files, including 44 graph files. No matching values were printed. These pattern checks are not a guarantee against every secret format.
- Preserved the recorded 260 unit tests, 229 database assertions, real Supabase Chromium E2E, production build, free-split dry-run, and final Graphify/reviewer results below. They were not rerun during this continuation because the implementation did not change.
- Confirmed that opening the PR runs validation CI; production maintenance is a separate scheduled/manual workflow. Commit and open the scoped PR against `master`, then inspect CI on its actual head revision. No merge, deployment, production migration, or account mutation is authorized by this continuation.

The repository and PR statements below describe the original uncommitted checkpoint. For subsequent commit/PR status, inspect Git and GitHub rather than treating those historical statements as current state.

## Current user request and scope

The user deleted their account, then tried to register/sign in again and reached a blank page at `/en/settings/?section=account&deletion=pending`. They also requested removing **Province or broad area**, **Time zone**, **Contact options**, and the related invitation option from the product, including signup, onboarding, settings, and public profiles. They asked for thorough checking and this Markdown handoff because the conversation context is nearly full.

Implement and verify the fix safely. Do not merge or deploy, change DNS/routes/secrets/Cron, or run production database migrations on the strength of old approvals for PR #22 or previous deployments. No production mutations have been made for this task.

## Repository checkpoint

- Workspace: `C:/Users/anuch/OneDrive/เอกสาร/Codex/Project/Boardgame`
- Branch: `codex/fix-deletion-recovery-profile-fields`
- HEAD/base: `dc46a7ad9b79f762d8d6ee4598d0a12b52cef009`
- Base commit: `Merge pull request #22 from anucha143/codex/restore-onboarding-product-parity`
- PR #22 is already in the base. This task is the newer account-recovery/profile-simplification fix, not a request to repeat the old Phase 3 deployment or revert to an earlier Cloudflare migration branch.
- All fixes below are still **uncommitted working-tree changes** at this checkpoint. No PR has been opened for this branch.
- Preserve the changes. Do not reset/checkout over them. Dirty `graphify-out/` files are expected generated knowledge-graph changes, not unrelated user work.
- Local runtime observed: Node `v24.10.0`, npm `11.6.1`; repository declares `npm@11.13.0`. Do not regenerate the lockfile incidentally with the older npm.

## Root cause and intended behavior

1. Deletion is a **30-day soft-delete workflow**, not immediate permanent deletion. The Auth identity/email remains until maintenance purges it, so the same email cannot create a second identity during this window.
2. Normal owner RLS intentionally hides a `deleting` profile. Reusing the active-member settings/store path for recovery caused the blank/dead-end state. Do not weaken active-account RLS to fix this.
3. A standalone recovery page now reads a minimal owner-only status RPC. Signing in to a deleting account routes there, after MFA when enrolled.
4. Restore is permitted only while the request is `requested`, before its deadline, and before maintenance claims it. The SQL transaction is authoritative. Restored profiles remain **private** until explicitly published again.
5. Time zone is no longer user-editable. It remains internal for play dates/monthly statistics and is derived from the browser. Legacy columns/data are retained for compatibility/export/rollback, but retired location/contact fields are removed from public projections and UI.

These are code findings, not a production inspection of the user's individual account. Do not claim their account has already been restored or permanently deleted.

## Implemented changes

### Database

New migration: `supabase/migrations/202609020001_account_deletion_recovery_and_minimal_profile.sql`.

- `get_own_account_status()` exposes only the caller's account status, onboarding completion, and active deletion workflow. Authenticated identity and sufficient AAL are mandatory. `deletion.canRestore` is computed using the database clock.
- `cancel_account_deletion()` locks the owner profile and eligible request, cancels the request, reactivates the profile as private, and writes one audit event. Repeating on an active account is idempotent. A closed/claimed window raises SQLSTATE `55000`.
- Both recovery RPCs are granted only to `authenticated`; owner and AAL checks remain in SQL.
- `get_public_profile_v3()` omits `area`, `openToInvites`, and `contactLinks`; v4/v5 inherit the v3 projection.
- `save_account_state_v2()` now validates `playedOn` against the **submitted** browser time zone in the same snapshot, validated against `pg_catalog.pg_timezone_names`, rather than the stale stored time zone. Its existing compatibility writes and ACL are preserved.
- `supabase/tests/rls_policies.test.sql` currently plans 120 assertions, including private recovery, audit/idempotency, expired/claimed rejection, public-field omission, and a Honolulu-to-Kiritimati date-boundary first save.
- `src/types/database.generated.ts` was regenerated after the latest local reset. Its only diff is the two new RPC signatures.

### API and authorization

- `src/app/api/me/account/route.ts`: GET status, POST restore, existing DELETE request; no-store, same-origin mutations, authenticated/AAL-gated server helper.
- `cloudflare-free-gateway.ts`: equivalent thin Worker GET/POST/DELETE support. SQLSTATE `55000` maps to HTTP 409 **regardless of upstream HTTP status** (PostgREST may return 500 for 55xxx). Other RPC failures remain 503.
- `src/app/[locale]/auth/callback/route.ts`: password/no-admin status uses the minimal RPC, not active-only RLS. Status failure fails closed. OAuth/admin path remains.
- `src/components/auth-callback-client.tsx`: static callback uses `/api/me/account`.
- `src/modules/auth/redirects.ts`: `authStatusCallbackPath()` makes MFA return to the password/status callback before choosing a member destination, preserving a validated `next` path. Prevents deleting AAL1 users from being sent directly to home after MFA.

### Recovery UI

- New `src/components/account-deletion-pending-client.tsx` plus tests.
- Loaded directly by `src/app/[locale]/settings/page.tsx` and `src/static-shell/member-entry.tsx` for `deletion=pending`; it does not depend on the active-member account store.
- Fresh identity/AAL checks, recovery explanation/deadline, Restore/Sign out actions.
- Restore enablement uses `deletion.canRestore === true`, never the device clock. Missing/malformed permission fails closed; SQL rechecks on mutation.
- POST 401 rechecks `getUser`: expired/absent identity returns to sign-in; an existing identity goes through MFA. This avoids an anonymous MFA dead end.

### Profile simplification

- `src/app/[locale]/settings/settings-client.tsx`: removes broad area, editable time zone, contact editor, invitation option, related privacy controls.
- `src/app/[locale]/onboarding/onboarding-client.tsx`: removes invitation option from final preview.
- `src/modules/account/repository.client.ts`: runtime time zone comes from `Intl.DateTimeFormat().resolvedOptions().timeZone` with legacy fallback.
- `src/components/profile-view.tsx`, `src/modules/profiles/privacy.ts`, `public-profile.server.ts`, and Worker public mapper remove retired public fields. Server parser tolerates old optional RPC keys but does not expose them.
- `src/lib/time-zones.ts` deleted because unused. This is an intentional source cleanup, not a git rollback.
- `src/i18n/messages/en.ts`, `src/content/legal.ts`, and signup confirmation copy updated. Confirmation offers a sign-in/recovery path without account enumeration.
- Legacy database/state/export/moderation fields remain intentionally; no destructive data wipe.

## Verification ledger

### Earlier iteration (passed before the latest final reviewer edits)

- Typecheck and lint passed.
- Vitest: 66 files / 258 tests passed after the first reviewer fixes, before the latest `canRestore`/401 tests.
- Local database lint and pgTAP: 7 files / 225 assertions passed before the latest submitted-zone and `canRestore` SQL edits.
- Real local Supabase Chromium E2E passed twice (latest about 1.6 minutes): onboarding/settings/public-field omission, delete → sign in with same email → recovery → restore active/private with cancelled request → delete again → maintenance purge.
- Next production build passed.
- Cloudflare free-split dry-run passed: 21 static routes; Worker gzip 13.67 KiB, under 32 KiB. No deploy.
- Secret scan and `git diff --check` passed at the earlier checkpoint.
- Graphify update produced 1,604 nodes / 3,317 edges before the latest edits. Run it again after final edits.

### Current resumed checkpoint

- The initial resumed DB check could not connect because Docker Desktop's Linux engine was stopped. This environment issue was resolved with `docker desktop start --timeout 45`; local Supabase was then started with credential output withheld.
- **Latest local reset completed successfully** on this branch and applied the new migration. Only local development data was reset/reseeded; production was not contacted.
- `npm run db:lint`: passed, no schema errors.
- `npm run db:test`: passed, **7 files / 229 assertions**, including all 120 assertions in `rls_policies.test.sql`.
- `npm run db:types`: passed. Only the two expected RPC signatures differ from HEAD.
- `npm run typecheck` and `npm run lint`: passed.
- `npm run test`: passed, **66 files / 260 tests**. An intermediate failure in the new navigation test's mock `window.document` was fixed and the entire suite rerun successfully.
- Targeted recovery UI tests: 4/4 passed; expired-session test verifies the actual sign-in URL and preserved recovery `next` target.
- Secret-pattern scan: passed across 34 changed non-graph source/document files; values were not printed. This is a pattern scan, not a guarantee that every possible secret format is detected.
- `git diff --check`: passed. Changed-file Prettier: passed after formatting the Worker test file.
- Final Graphify AST update: **1,607 nodes / 3,327 edges / 158 communities**, after the final source/test edits. The handoff document has not been semantically indexed (the CLI update is AST-only); read this file directly.
- Real Supabase Chromium E2E: **1 passed (2.0 minutes including build; browser journey 38.9 seconds)** against verified loopback configuration. Next's production build succeeded.
- Cloudflare free-split dry-run: **passed**, 21 static routes/client shells; Worker 51,776 raw bytes / 13,991 gzip bytes (13.66 KiB), below the 32 KiB gate. Counted static assets are 5,046,111 bytes, below the 5,242,880-byte gate (196,769 bytes of headroom).
- Dry-run provenance: source commit `dc46a7ad9b79f762d8d6ee4598d0a12b52cef009`, **sourceTreeState `dirty`**; artifact SHA-256 `f8b17ccd8712b3d767728b286145dae8c3a3c94916dcf38161a029ad851984ea`. The artifact includes the uncommitted fixes despite reporting the base commit; do not misidentify it as a clean release of HEAD.
- **Do not deploy this dry-run artifact.** It was built using fake Supabase public configuration for local validation. A real release must rebuild from the intended clean committed revision with the approved real public environment.
- No hosted smoke/Worker CPU measurement, remote CI, production migration, or deployment was performed in this task. Wrangler printed the existing `DEPLOYMENT_ENV=production` binding, but the command explicitly used `--dry-run` and exited without deployment.

## Reviewer status

An existing read-only reviewer is `/root/review_account_recovery` (it may not survive a fresh conversation). The requesting-code-review skill explicitly required this review. Findings already addressed in the working tree:

1. MFA completion bypassed deleting-account status routing.
2. Worker cancellation error mapping assumed HTTP 400 for SQLSTATE `55000`.
3. Browser time zone was not replacing the stale legacy runtime value.
4. A fast device clock could incorrectly disable recovery.
5. First save could reject today's play at a time-zone boundary because SQL used the old stored zone.
6. Expired-but-unclaimed deletion rendered an enabled Restore button.
7. Expired session during POST recovery incorrectly went straight to MFA.

Final read-only reviewer confirmation on 2026-09-03: **no remaining Critical or Important findings**. The reviewer inspected tracked and untracked implementation/tests/migration plus the handoff, and confirmed the owner/AAL/deadline/locking/private-restore guarantees and public-field omission. Their secret-pattern scan of graph output found no matches. Automated gate results were implementer-run, not independently rerun by the reviewer. Code-review readiness is not deployment authorization, and remote CI has not yet run for this uncommitted branch.

Optional additional coverage before a future release: a direct static `AuthCallbackClient` MFA regression test; shared redirect-helper tests and Node callback tests already cover the routing. This was not a remaining blocking review finding.

## Safe continuation checklist

The next work is a final diff check and a scoped commit/PR, not another implementation restart. All local required gates and code review listed above have passed. Preserve the current branch and this handoff. If the next user asks for deployment, first prepare the ordered migration/rebuild/release plan described below.

1. Read current `AGENTS.md` and the relevant skills. Use Graphify for code questions before broad grep. Run `graphify update .` after code edits; no API key is needed for AST updates.
2. Confirm the branch/HEAD and preserve all uncommitted files. `git diff` omits untracked new files: inspect the new migration, recovery component/tests, API tests, and settings tests explicitly.
3. Confirm Docker/local Supabase readiness without printing keys. Use `docker ps`; avoid raw `supabase status` output because it can print local credentials.
4. The latest local migration reset/validation is already complete. Rerun it only if SQL changes or local state is lost; use **local only**. Do not use `--linked`, a remote DB URL, or `db push`.
5. Use the verification ledger above; rerun affected gates after further source changes. Do not mistake old build artifacts for a fresh release.
6. Final reviewer re-review and graph update are complete for this diff. After any further fixes, refresh the relevant tests/review/graph. Recheck `git diff --check`, generated-type drift, and secrets before commit without printing secret values.
7. Update this ledger with exact results. If all required gates pass, prepare the scoped commit/PR according to the user's continuing request; do not merge/deploy without a current authorization.

## Commands (PowerShell, repository root)

Run each command only after the preceding required gate succeeds. All credentials below are deliberately fake local build/test placeholders, not production secrets. Do not write over `.env.local`.

```powershell
npm run supabase:reset
npm run db:lint
npm run db:test
npm run db:types
npm run typecheck
npm run lint
npm run test
```

Real local Supabase browser regression (read the Playwright skill first):

```powershell
$env:RUN_SUPABASE_E2E='1'
$env:CATALOG_DISCOVERY_CURSOR_SECRET='local-e2e-cursor-secret-32-bytes-minimum'
$env:HEALTHCHECK_SECRET='local-e2e-health-secret-32-bytes-minimum'
$env:NEXT_PUBLIC_SUPPORT_EMAIL='support@example.com'
npx playwright test tests/e2e/supabase-mode.spec.ts --project=chromium --workers=1
```

Cloudflare free-split dry-run in a separate process from the E2E environment:

```powershell
$env:NEXT_PUBLIC_SUPABASE_URL='https://dry-run.supabase.co'
$env:NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY='sb_publishable_local_dry_run_only'
$env:NEXT_PUBLIC_SITE_URL='https://boardgametaste-free.anucha143.workers.dev'
$env:NEXT_PUBLIC_SUPPORT_EMAIL='support@example.com'
$env:NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED='1'
$env:CATALOG_DISCOVERY_CURSOR_SECRET='local-dry-run-cursor-secret-32-bytes-minimum'
$env:HEALTHCHECK_SECRET='local-dry-run-health-secret-32-bytes-minimum'
npm run cf:free:dry-run
```

Final graph/diff:

```powershell
graphify update .
git diff --check
git status --short
```

Repository-wide Prettier checking had many pre-existing/generated warnings (about 911 files in the prior run). Use changed-file checks for this task and exclude generated DB types from incidental Prettier rewriting. Graphify outputs/caches are normally committed here; do not include ignored build outputs, environment files, tokens, or test credentials.

## Release caveat

The recovery API/UI depends on the new database RPCs. A future deployment needs an explicitly approved migration/release plan with the database migration applied before the new clients depend on it, followed by a fresh artifact built from the correct clean commit, auth/MFA/recovery/privacy checks, and hosted Worker smoke tests. Never reuse the placeholder-config dry-run artifact described above. Current local tests are not evidence that the hosted site is fixed. Do not restore a real account, accelerate a purge, or wipe retained fields as part of verification; use synthetic local/staging identities only within approved scope.
