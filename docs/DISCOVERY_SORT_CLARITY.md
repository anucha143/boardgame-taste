# Discovery sort clarity

Default UI browsing uses BGG rank. Relevance is offered with a title query (two or more characters). Old relevance links without a query resolve to rank in the UI. Raw average sorting is explicitly named BGG user average, with an explanation that few votes can produce high averages.

The new `rating-ranked` sort uses the existing RPC signature, restricts to non-null BGG rank before counting/pagination, and uses the existing rating ordering/cursor logic. Original raw-rating sorting still includes unranked games. No records or images are excluded merely because hydration is incomplete. Migration: `202609090002_ranked_rating_sort.sql`, applied to production.

Missing details are labeled "Details not available yet" instead of implying a live request. Zero playtime/complexity no longer display as zero minutes or Light 0.0 in discovery cards/table. Category labels decode character references as text; filter values retain their original taxonomy identifiers.

Verification: 58 discovery/gateway tests plus 6 display/URL tests passed (the URL subset overlaps). TypeScript, targeted ESLint and production build passed. Three SQL regressions cover ranked exclusion, exact count and cursor pagination. Local SQL tests could not run because Docker Desktop did not become available; production migration completed successfully and the deployed preview must be checked for ranked results and pagination.

Cache verification before this release: Fantasy MISS 4,581ms, HIT 443ms, 198 results unchanged. These are single network samples, not guaranteed latency. The 60-second edge cache lifetime is unrelated to BGG refresh frequency. The existing worker and scheduled runner use `https://boardgamegeek.com/xmlapi2/thing`; details are stored in Supabase. The title index comes from the BGG catalog CSV. Latest observed scheduled run 34314093936 completed 11 jobs and paused after one retryable job (backoff).

Preview verification completed: ranked-rating returned 31,059 matches; two 24-item cursor pages contained only ranked games with no duplicate IDs. Browser confirmed rank default and no relevance option without a query. Packaged desktop/mobile suite passed 8/8. Release version `4fa4bafc-e169-414f-ad93-dd2b48df37a4`; previous version `b27d1eaa-31a6-47cf-ad72-44c5f644d264`.
