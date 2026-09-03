# Onboarding, sharing, and permanent account deletion

The owner requested these changes after the account-recovery release in PR #23 and explicitly authorized merge and production deployment in this task. This document describes the implementation; the release PR and ignored `output/releases/onboarding-permanent-20260903/` ledger record the final deployed revision and hosted checks.

## Reported problems and changes

- Empty onboarding search previously used the full title index. Missing rating fields made obscure alphabetically early titles appear first. Both Next and the thin Worker now return up to 120 rated, cached base games, ordered by Bayesian rating and rating. The picker can personalize this shelf using existing preferences.
- `sp` and `spl` both returned 48 production API matches. The picker discarded every coverless match whenever any match had a cover; only six remained for `sp`. Matching titles now remain selectable regardless of cover availability and preserve server relevance order. Search loading is independent of browse loading; trailing spaces cannot leave it stuck.
- Continue no longer requires complete mechanics metadata for every favorite. Empty mechanic choices explain that the user can continue. A new owner/AAL-checked `prepare_library_game` RPC materializes identity only from the trusted active title index so library foreign keys can be saved without waiting for BGG. It queues details at priority 90. Epoch timestamps distinguish identity-only rows from complete details. New preparations are limited to 60 per minute per account; cached games remain usable.
- Favorites and owned games remain separate statuses. Existing owned records are preserved. Named, removable selection chips expose selections across searches. The owned step explains saved selections; the redundant Optional/ready badge and unsupported popularity/reason captions are removed. No real user's library was inspected or rewritten for this fix.
- Explicit PNG export creates the card locally from the displayed name, username, profile URL, and a newly generated QR. It no longer mistakes a server 202 JSON response for an image or waits for the asynchronous social-card queue. The exported PNG is 1080 x 1350. Server social-artifact rendering remains available for public artifact delivery.
- New account deletions permanently remove Auth identity and cascaded profile/library/play data after typed DELETE confirmation. There is no new 30-day waiting period. Success is reported only after Auth deletion. All versions under the account's avatar and social-card prefixes are removed through the Storage API.

## Deletion behavior and compatibility

Initial DELETE bodies contain `mode: permanent`, typed `confirmation: DELETE`, and the account ID captured when the confirmation dialog opened. The API compares this ID with verified Auth identity; it never uses the body as the purge target. A distinct retry body contains `mode: retry-permanent` and the already-confirmed request ID. The retry RPC checks ownership, AAL, deleting status, and permanent intent. This prevents a stale tab from confirming deletion of a different signed-in account.

Failed cleanup or Auth deletion returns HTTP 202 and leaves the account hidden with a retry screen. Durable service-only cleanup jobs have no Auth/profile foreign key, so they survive identity deletion. Existing maintenance retries failures and performs a final sweep after a 15-minute grace period for previously in-flight uploads. Upload requests have a 20-second deadline and recheck active-account state before writing; publishing races clean up the losing object. The cleanup grace period is not an account recovery window.

Previously submitted scheduled deletion requests keep their existing deadline and recovery promise. The legacy no-argument RPC still creates scheduled requests for old clients. Permanent requests cannot be restored through the legacy cancellation RPC. Existing audit/moderation records follow prior retention rules with deleted-user references removed; the UI does not promise to erase all safety records or provider backups instantly.

Pending-deletion messages are in `src/i18n/messages/account-deletion.ts`, loaded only with the member screen. This avoids duplicating this copy across all five static clients while preserving the existing static-size guardrail and locale behavior.

## Database release order

Apply these forward migrations before deploying the new client/API:

1. `202609030001_save_indexed_library_games.sql`
2. `202609030002_permanent_account_deletion.sql`

Production Supabase is `zdmoirbonaweohfihgxh`. The normal checkout remains linked to inactive Preview `ekbpakytwwgnnxapkmnr`; do not run a production push there with `--linked`. The isolated release CLI directory is `C:/Users/anuch/AppData/Local/Temp/boardgame-release-20260903-2a92692`, whose project reference was verified. No production data reset is needed or authorized.

Build from a clean committed source with actual production public configuration, retaining existing Worker secrets. Activate the matching Worker artifact, merge the reviewed PR, and verify the existing Vercel deployment for the Node maintenance route. Do not alter DNS, authentication settings, secrets, or schedules. Existing scheduled cleanup behavior remains necessary for legacy requests.

## Verification before commit

- Local database lint: no schema errors. pgTAP: 9 files, 257 assertions passed. Generated database types refreshed from local schema.
- App, OpenNext, and thin Worker TypeScript checks passed; ESLint passed.
- Full Vitest suite: 69 files, 275 tests passed. After the messages-only extraction, affected account/i18n tests passed (9 tests), with refreshed typecheck.
- Real local Supabase Chromium journey passed: independent favorite/owned selections, valid downloaded PNG magic bytes and dimensions, permanent Auth/profile/storage removal including unreferenced old files, deleted reporter-reference removal, and same-email signup with a new user ID. Synthetic local accounts were cleaned up; no production account was deleted.
- Read-only reviewer confirmed no remaining Critical/Important findings, including owner-bound confirmation/retry, cleanup races, preparation rate limit, fresh QR generation, search independence, and the messages extraction.
- Precommit production-config packaging passed the unchanged budget: Worker gzip 14,986 bytes / 32,768; static assets 5,044,437 / 5,242,880 bytes, with the 196,608-byte reserve retained. This was a dirty-tree validation artifact, not a deployable release. Rebuild clean for production.

## Rollback notes

Previous production Worker: `c61e01d7-a997-441a-b43a-cf9dc523a369`, deployed source `dfab38ebb69f8f14355389ef3749337630c879e9`, same tree as merge `0c6b493a456a61b3b6c34f7819b72c3d812a8f9e`.

Keep the new database functions, deletion modes, and durable cleanup jobs during an application rollback. Never turn already-confirmed permanent requests back into recoverable requests or reverse an applied migration in place. Keep the new cleanup processor available for durable jobs; an old Node deployment does not process these jobs. Prefer a forward application correction if deletion processing is affected. Hosted verification should use anonymous/read-only probes, not real account deletion.
