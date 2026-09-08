# Low-credit catalog ingestion

Catalog ingestion uses the existing BGG adapter, XML parser and Supabase cache. It never invokes an LLM. Missing records are queued by the database migration `202609090001_catalog_detail_backfill.sql`; already fetched records are skipped. Category data comes from BGG, not guessed labels.

The `Catalog cover hydration` GitHub workflow runs four times daily, at 00:43, 06:43, 12:43 and 18:43 UTC (07:43, 13:43, 19:43 and 01:43 in Thailand). GitHub can delay scheduled runs. Each process has a five-minute hard deadline, up to 60 batches of 12 games, and two seconds between batches. It stops early on an empty queue, retryable upstream failures or failed job settlement. Existing leases and retry backoff preserve unfinished work across runs.

The job has a seven-minute timeout, including setup. Four scheduled jobs per day have a configured ceiling of 868 job-minutes over 31 days, compared with the previous 1,488-minute ceiling (24 jobs/day at two minutes). Actual billing, other workflows, manual runs and shared account quotas are separate. This private repository is subject to GitHub Actions allowances. No paid plan, spending limit or repository visibility was changed.

The throughput ceiling is 720 games/run (2,880/day), not a promise. API throttling, database writes and the time budget usually reduce it. Finishing the title index requires sustained ingestion and enough Supabase storage/transfer allowance. A full catalog is not guaranteed to fit a free plan. No faster parallel requests or additional scheduled Codex tasks are needed.

Check progress without AI: GitHub Actions → Catalog cover hydration → the final `catalogHydration` log. `succeeded` reports completed jobs for that run; `stopReason` reports why it stopped. A hard deadline includes `deadlineReached` and only completed batch totals; unfinished leases are reclaimed later. Terminally failed IDs remain excluded and need separate investigation rather than infinite retries.

To pause only ingestion, disable the Catalog cover hydration workflow in GitHub Actions. Do not toggle `PRODUCTION_MAINTENANCE_ENABLED` just for ingestion: other maintenance jobs share it. To resume, enable this workflow. Manual dispatch runs one bounded invocation.

Validation: five budget-loop tests cover request pacing, time and batch limits, empty queues, retry backoff and settlement failure. The real runner is bundled with the workflow's esbuild command before publishing.

Reference: [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions).
