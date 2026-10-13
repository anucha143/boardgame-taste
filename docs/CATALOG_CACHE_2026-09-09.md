# Catalog response cache

The discovery route now caches ready public first-page responses for 60 seconds in the Cloudflare Cache API. Cache hits retain the existing Supabase per-client rate limiter but skip snapshot loading, discovery SQL/counting and redundant hydration work. There are no schema, plan or content changes.

Keys hash the normalized request, Supabase URL and cursor-signing namespace, and are scoped to the request origin and cache version. Cookies, Authorization headers and cursor requests bypass caching. Results that still need detail hydration are not stored. Errors are not stored. Cache faults fall back to the existing origin path. A fresh request ID is assigned on hits; visitor IDs are omitted from shared entries. Browser cache headers remain private/no-store on hits. Entries also have an explicit expiry check.

Consequences: public results may lag ingestion or snapshot activation by up to 60 seconds; issued cursors retain their existing 15-minute validity. Authenticated requests carrying credentials, cache misses and incomplete results still use the existing database path. Cache locality/eviction and network latency affect observed speed. This does not complete missing BGG details.

Validation: 41 gateway/cache tests, TypeScript, targeted ESLint, 9 edge SEO tests and production static build passed. Worker gzip 18,837 bytes; assets 4,798,631 bytes, within the project's budgets.

Preview observations (individual requests, not a load benchmark): Fantasy MISS 1,605 ms → HIT 110 ms, 197 matches unchanged; Azul MISS 595 ms → HIT 140 ms, 20 matches unchanged. Before release, production samples were Fantasy 3,790/561 ms and Wingspan 2,132/365 ms; cold/warm connection effects prevent treating these as controlled percentage improvements.

Cloudflare version: `3f5216d8-a58c-40a8-bca4-d39fd9296f1f`. Previous version: `40d0383d-379e-48ff-9e94-a57bcd32f697`. Deployment uses the existing free gateway configuration and adds no service binding.

Next performance work should measure the remaining limiter/database time and authenticated traffic before changing indexes or infrastructure. Cache hits can be confirmed via `x-catalog-cache: HIT`; MISS/BYPASS explicitly identify the other paths.
