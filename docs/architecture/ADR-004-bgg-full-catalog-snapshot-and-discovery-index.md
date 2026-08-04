# ADR-004: BGG Full-Catalog Snapshot and Lightweight Discovery Index

## Status

Proposed — local rehearsal complete; production review gate open

## Date

2026-08-04

## Context

The Phase 0 feasibility spike inspected a real BGG `bg_ranks` download without
writing the dump or any secret to the repository. The sample contained:

- 179,619 valid rows and 179,619 distinct IDs;
- zero invalid rows and zero duplicate rows;
- IDs from 1 through 476,171;
- 31,059 ranked rows and 148,560 unranked rows;
- a numeric `average` value on all 179,619 rows;
- 11,236,448 source/CSV bytes;
- SHA-256 `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`;
- a rough lightweight heap-plus-two-B-tree estimate of 44,136,694 bytes.

The real headers include `id`, `name`, `yearpublished`, `rank`,
`bayesaverage`, `average`, `usersrated`, `is_expansion`, and category-rank
columns. The ordinary rating field is `average`, not `average_rating`.

The current `public.games` table is a freshness-aware detail cache. It also
has user-owned tables referencing it. The current browse route reads hydrated
rows from `games` and returns the selected array to the browser. Using that
table as the full BGG identity index would create placeholder details, couple
user features to dump refreshes, and preserve the current unbounded response
shape.

The approved token returned HTTP 200 for a small XML API request, but the
token-bearing `bg_ranks` URL returned HTTP 403. The sample was therefore
obtained through the approved logged-in browser download. This is sufficient
for schema and capacity design, but it is not yet evidence that a scheduled
server-side production importer can download the CSV.

## Decision

Design a separate, source-owned lightweight catalog snapshot. Do not insert
placeholder rows into `public.games`, and do not change production routes or
apply a migration as part of this ADR.

### Proposed logical model

`bgg_catalog_snapshots` records immutable import evidence and lifecycle state:

- snapshot ID and status (`staging`, `active`, `retired`, or `failed`);
- source URL, fetched/imported timestamps, source bytes, row counts, and
  SHA-256;
- valid, invalid, duplicate, ranked, and unranked counts;
- the importer version/schema version used to create the snapshot.

`bgg_catalog_items` stores one row per active BGG identity:

- `bgg_id` as the stable primary key;
- `primary_name` and deterministic `normalized_name`;
- nullable `game_rank` and `average_rating` from the official `rank` and
  `average` columns;
- `snapshot_id`/`snapshot_version`, `source_fetched_at`, and `is_active`;
- optional `year_published` and `is_expansion` only after their values are
  profiled and their product use is approved.

Hydrated `public.games` remains the detail cache. A catalog item may point to
the corresponding hydrated game by BGG ID, but a missing detail row is valid
and must still be searchable and displayable as a lightweight result.

### Import boundary

The eventual importer must stream into staging, validate the complete file,
apply a shrink/duplicate/invalid-row guard, and activate a snapshot atomically.
It must never replace the active snapshot with a partial or unexpectedly
smaller file. The production path must resolve the server-side `bg_ranks`
download authorization before a cron or worker is added; a browser-downloaded
file is Phase 0 evidence only.

Activation and restore are serialized by the same fixed transaction-scoped
PostgreSQL advisory lock, `(20260804, 1)`, acquired before either lifecycle
function reads candidate or active state. The candidate row locks and
single-active partial unique index remain defense in depth. The lock is
transaction-scoped rather than session-scoped so pooled connections cannot
retain lifecycle state after an exception. A deterministic four-session
regression test verified that a waiting complete candidate records the
committed predecessor, a waiting shrink candidate remains staging and cannot
bypass the shrink guard, and a waiting restore observes and retires the actual
new active snapshot. Each scenario ended with exactly one active row; failed
attempts remained auditable instead of replacing valid data. Phase 1 keeps
staging, failed, and retired snapshot evidence and items for operator review.
There is no automatic purge yet; any future purge must be introduced by a new
forward-only migration after backup/restore and retention review.

### Search and API boundary

The first catalog query API should return bounded pages from the lightweight
index using a cursor and a server-side limit. It should expose snapshot time,
detail coverage, and a `full-title-index` coverage marker. Existing
`/api/catalog/search` and `/api/catalog/browse` remain compatibility surfaces
until a new query contract and client migration are tested.

Initial indexes should cover the primary key, normalized-name exact/prefix
search, and rank ordering. Add `pg_trgm` or other substring indexes only after
a measured query workload demonstrates that the initial PostgreSQL indexes do
not meet the stated SLO.

## Consequences

Positive:

- Full title discovery is independent of hydrated detail coverage.
- Snapshot replacement can be audited, rolled back, and measured.
- User-generated state remains separate from BGG-derived source data.
- The API can return 24-item pages instead of the complete catalog array.

Costs and open gates:

- A migration, staging workflow, and server-only importer are still required.
- The local draft records import duration and additions/updates/retirements, rejects duplicate active checksums, and provides a service-role-only restore RPC. Local Supabase schema lint, 127 pgTAP assertions, and the deterministic multi-session lifecycle regression passed, including the real 179,619-row importer activation and repeated-import no-op; this ADR still does not authorize linked/production migration.
- The CSV endpoint's server-side 403 must be resolved or an explicitly
  authorized production delivery path must be documented.
- Exact index choice and Supabase capacity require a staging/load test; the
  Phase 0 estimate excludes platform overhead. The initial retention policy is
  reviewable evidence retention with no automatic purge of staging, failed, or
  retired snapshots.
- BGG attribution, license scope, `Powered by BGG` presentation, and the
  prohibition on AI/LLM training remain release requirements.

## Verification references

- [BGG catalog feasibility spike](../BGG_CATALOG_FEASIBILITY_SPIKE_2026-08-03_EN.md)
- [Full-catalog discovery and layout plan](../BGG_FULL_CATALOG_AND_DISCOVERY_PLAN_2026-08-03_EN.md)
- [BGG XML API CSV documentation](https://boardgamegeek.com/wiki/page/bgg_xml_api#CSV_Downloads)
- [BGG application-token documentation](https://boardgamegeek.com/using_the_xml_api#Application_Tokens)
