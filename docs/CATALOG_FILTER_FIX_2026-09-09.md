# Catalog filter coverage fix

The production title index contains 179,619 games, but only 523 had details at investigation time. Category/mechanic filters join hydrated taxonomy records. Adventure 49, Fantasy 88 and Card Game 163 were counts within available details, not the complete catalogue. The UI previously ignored the API's `hydrated-subset` coverage.

Discover now labels partial counts, explains missing details, and uses an incomplete-data empty state. Clearing detailed filters restores full-title-index messaging. Game content is unchanged.

Migration `202609090001_catalog_detail_backfill.sql` feeds the existing hourly catalog hydration worker from the active snapshot, ranked games first. Each claim seeds at most 12 missing/placeholder details, with a bounded queue and maintenance priority below user requests. It preserves retries, leases and terminal failures. Only service-role scheduled workers seed the queue; interactive workers keep demand-only behaviour. No account records are touched.

Applied to production `zdmoirbonaweohfihgxh`. Existing GitHub workflow run 34290669149 completed 48/48 details with no failures. Subsequent public API observations: 574 known details, Adventure 59, Fantasy 104, Card Game 172. Other interactive hydration can also increase counts. Full coverage is still incomplete and will take sustained ingestion; these numbers are not final totals.

Validation: local schema lint passed. The new 11 pgTAP assertions and existing catalog/queue suites passed. Full local database suite: 278/280 passed; two unrelated moderation count assertions see pre-existing local records (5 instead of 4). No local data was reset. Local test command requires `--network-id supabase_network_Boardgame` because existing Docker containers predate the project rename. Local type generation cannot find the renamed stack; production read-only generated types were compared and the new RPC signature added to application types.

The deployed SQL activates the existing workflow without changing its schedule. Keep the migration with repository changes so future migration plans remain consistent.

Cloudflare release: `40d0383d-379e-48ff-9e94-a57bcd32f697`, artifact `574a35bd434725fc2c44998f950f0999a8b74a0b85df8d83798ac35a7149f016`. Packaged desktop/mobile browser checks passed 8/8; TypeScript, targeted ESLint, SEO HTML checks and worker/assets size checks passed. Preview verified the Adventure count and coverage notice against production data before deployment.
