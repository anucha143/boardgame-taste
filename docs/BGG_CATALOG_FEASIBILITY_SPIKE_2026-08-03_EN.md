# BGG Full-Catalog Feasibility Spike — 2026-08-03

Status: Phase 0 evidence, read-only. No Supabase migration, production route, cron, catalog import, or production data write was added by this spike.

## Decision summary

The Phase 0 evidence gate is now satisfied. A real `bg_ranks` download was obtained through the authenticated BGG browser session and inspected locally without writing to Supabase. The two-tier direction remains technically feasible, and the real schema, row count, coverage, checksum, and lightweight capacity estimate are now recorded below. This is still not a production import or schema approval.

The inspector is [inspect-bgg-catalog-dump.mjs](../scripts/inspect-bgg-catalog-dump.mjs). It accepts a local file or the official URL, refuses an authorized URL request without `BGG_APPLICATION_TOKEN`, streams without storing the dump, records a checksum, validates IDs/names/rank/rating coverage, detects duplicates, and emits a transparent lightweight-storage estimate. The synthetic fixture is [bg_ranks.sample.csv](../tests/fixtures/bgg/bg_ranks.sample.csv); it is not BGG data.

## Contract and authorization evidence

The current BGG documentation says:

- The official `bg_ranks` CSV contains game names, IDs, ranks, and average ratings, and is the preferred source when an application needs all game names and ranks. BGG treats it as part of the XML API: [BGG XML API — CSV Downloads](https://boardgamegeek.com/wiki/page/bgg_xml_api#CSV_Downloads).
- An approved application is required for the all-games CSV; authorized requests use `Authorization: Bearer <token>`. Requests should be made by the server, cached, and kept to a minimum: [Using the XML API](https://boardgamegeek.com/using_the_xml_api#Application_Tokens).
- The license is strictly non-commercial unless separately authorized; BGG data must not be used to train AI/LLM systems, must retain BGG attribution, and public uses must include the `Powered by BGG` logo: [XML API Terms of Use](https://boardgamegeek.com/wiki/page/XML_API_Terms_of_Use).
- XML detail requests are limited to 20 IDs per call and BGG documents a roughly five-second spacing guideline when requests are sent too frequently: [BGG XML API2](https://boardgamegeek.com/wiki/page/bgg_xml_api2#Thing_Items), [BGG XML API](https://boardgamegeek.com/wiki/page/bgg_xml_api#Rate_Limit).

The local token probe returned HTTP 200 for `https://boardgamegeek.com/xmlapi2/thing?id=1`, confirming that the newly created application token and `Authorization: Bearer <token>` format work for XML API requests. The same token-bearing URL request to `https://boardgamegeek.com/data_dumps/bg_ranks` returned HTTP 403, so the real CSV was obtained through the approved account's authenticated browser download instead. The token value was not read, printed, stored, or committed. The downloaded dump was kept outside the repository and only its redacted inspection report was retained as evidence.

## Current repository and production baseline

Verified before this spike:

- Git branch `master` and `origin/master` are at `6cb2cfe63fc196de9795318f7a205fc1d4aca256`; `git pull --ff-only origin master` was already up to date.
- The worktree contains user-owned uncommitted handoff/Graphify updates and the two full-catalog plan documents. They were preserved.
- The current catalog cache uses `public.games` for hydrated details and has only a `lower(primary_name)` index. `listIndexedGames()` reads up to 500 rows, and `/api/catalog/browse` returns the full selected array to the browser. Background hydration stops being enabled once the index reaches 120 rows.
- A fresh read-only request to `https://boardgame-taste.vercel.app/api/catalog/browse` returned HTTP 200, `cache: indexed`, `193` games, `expanding: false`, and `fetchedAt: 2026-08-03T01:17:32.406+00:00`. The body measured `195,361` UTF-8 bytes locally, had no `Content-Encoding` header, and took 3.6–5.7 seconds across two observations. This is a baseline for the current monolithic response, not a target for the new API.
- `boardgame-taste.vercel.app` and `meeple-mate.vercel.app` currently alias the `boardgame-taste-36wo2f8ei-shiniji123s-projects.vercel.app` deployment. Shallow health returned HTTP 200 at `2026-08-03T02:19:07.872Z`; deep health was skipped because the protected secret was unavailable, and maintenance was not invoked.
- GitHub Actions run `30773001568` for `6cb2cfe` is currently failed before tests because `npm ci` reports that the lockfile is missing `@emnapi/runtime@1.11.3`, `@emnapi/core@1.11.3`, and `@emnapi/wasi-threads@1.2.3`. This is a separate release/CI blocker and is not silently presented as a Phase 0 pass.

The lockfile blocker was repaired locally after this baseline was recorded: `npm install --package-lock-only --ignore-scripts --no-audit --no-fund` added the missing optional `@emnapi` entries, `npm ci --no-audit --no-fund` completed successfully with install scripts enabled, and the full local check passed afterward. The remote run above remains failed until an authorized push or pull request triggers a new CI run; no push was performed here.

The baseline supports the plan's architectural concern: even 193 cached details already produce a large, slow full-array response, while the target design must return bounded pages from a separate lightweight index.

## Synthetic inspector result

The fixture contains six data rows, including one duplicate ID, one invalid ID, an unranked row, and a quoted multiline name. The inspector reported:

| Measurement              |                                            Result |
| ------------------------ | ------------------------------------------------: |
| Data rows                |                                                 6 |
| Valid rows               |                                                 5 |
| Invalid rows             |                                          1 (`id`) |
| Distinct IDs             |                                                 4 |
| Duplicate rows           |                                                 1 |
| Ranked / unranked        |                                             3 / 2 |
| Rows with average rating |                                                 4 |
| Header mapping           | `id`, `name`, `rank`, `average_rating` (detected) |

The fixture proves the parser behavior and test harness only. It does not establish the official dump's headers, row count, encoding, compression, ranked coverage, or storage requirements.

## Actual BGG dump result — 2026-08-04

The owner supplied the real downloaded file `boardgames_ranks.csv` from the BGG `bg_ranks` link. The inspector first exposed that the dump uses `average` for the ordinary average rating rather than `average_rating`; the alias and regression test were corrected, then the same file was re-inspected. The report contains no token or dump contents.

| Measurement                      |                                                                                                                     Result |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------: |
| Source bytes / CSV bytes         |                                                                                                    11,236,448 / 11,236,448 |
| SHA-256                          |                                                         `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9` |
| Headers                          | `id`, `name`, `yearpublished`, `rank`, `bayesaverage`, `average`, `usersrated`, `is_expansion`, plus category-rank columns |
| Detected mapping                 |                                                  `id` → `id`; `name` → `name`; `rank` → `rank`; average rating → `average` |
| Data / valid / invalid rows      |                                                                                                      179,619 / 179,619 / 0 |
| Distinct IDs / duplicate rows    |                                                                                                                179,619 / 0 |
| ID range                         |                                                                                                                  1–476,171 |
| Ranked / unranked rows           |                                                                                                           31,059 / 148,560 |
| Rows with numeric average rating |                                                                                                                    179,619 |
| Average UTF-8 name bytes         |                                                                                                                      24.54 |
| Estimated lightweight catalog    |                                                                                  44,136,694 bytes (about 44.14 MB decimal) |

The dump is therefore structurally clean for the proposed lightweight index: no invalid IDs, missing names, or duplicate IDs were observed in this sample. Most rows are unranked, so rank ordering must explicitly handle `NULL`/unranked records. The dump also contains `yearpublished`, `bayesaverage`, `usersrated`, `is_expansion`, and category-specific rank columns; Phase 1 should decide deliberately which fields belong in the lightweight table instead of importing every column by default.

## Capacity method and gate

The inspector reports the raw source byte count and SHA-256, then estimates only the proposed lightweight catalog heap plus a B-tree on `bgg_id` and a B-tree on the normalized name. Its explicit planning assumptions are:

- heap row = average UTF-8 name bytes + 64 bytes for tuple/snapshot metadata;
- B-tree ID index = 40 bytes per row;
- B-tree normalized-name index = average UTF-8 name bytes + 48 bytes per row;
- 25% heap overhead and 20% index overhead;
- excludes trigram indexes, TOAST, replicas, WAL, and Supabase platform overhead.

These figures are sufficient for Phase 0 planning, but are not a final capacity approval. Before choosing `text_pattern_ops`, `pg_trgm`, snapshot retention, or a Supabase plan size, Phase 1 should account for the actual schema, concurrent search behavior, replicas, WAL, and platform overhead.

## Phase 0 decision and next gate

Phase 0 is complete as a read-only feasibility spike. The next safe implementation step is Phase 1 schema/API design using the recorded evidence. No production migration, importer, cron, or `/api/catalog/browse` change has been applied yet.

For a future refresh, prefer a trusted server-side request with the approved token; do not paste the token into chat, a command history, a URL, or a committed file. If the CSV endpoint continues to return 403 while XML API requests return 200, use the approved logged-in browser download and inspect the local file instead:

```powershell
node scripts/inspect-bgg-catalog-dump.mjs --file C:\path\to\boardgames_ranks.csv --format json
```

Review the returned `headers` and `columnMapping` on every refresh. Save only the redacted report (row counts, byte size, checksum, schema mapping, and capacity estimate); never commit the dump or token.
