# SEO production release — 2026-09-08

Deployed to https://boardgametaste-free.anucha143.workers.dev at 100% traffic after the user authorized continuation.

- Version: `bc3d3855-b6f9-4f90-a00e-a891b0d439eb`
- Previous production version: `e140ed09-b2e4-4770-9c82-8d62f13d86b7`
- Source: workspace changes against `593f99ebd81e557bd8ae181216c8c445424b93b7`; working tree remains uncommitted.
- Static artifact hash prefix: `ed01a32e9934` (full hash in the generated build-info.json).
- Worker upload: 63.67 KiB, gzip 18.10 KiB; startup 5 ms.

## Preparation

The production Supabase project was healthy and migration dry-run reported up to date. No migration was applied and no application records were intentionally changed. Local SQL/RLS tests were not rerun because this release changes no SQL.

The deployed landing page used Phase 3 presentation, while the earlier local build had used the legacy default. Production target configuration now explicitly enables Phase 3. A new production build preserved the live title and primary heading. The OAuth packaged test previously intercepted only the CI Supabase hostname; it now intercepts the authorize endpoint on hosted Supabase projects, avoiding live OAuth navigation during tests.

Validation before switching traffic:

- Nine edge SEO tests and two Supabase workflow tests passed.
- All six packaged browser tests passed on desktop and mobile, including landing carousel, signup guidance and OAuth callback correlation.
- Static HTML verification passed for six public pages, twelve member/account pages, the shared fallback and sitemap.
- The uploaded version preview served real database-backed game HTML and the catalog sitemap. The preview's Cloudflare-added noindex header was expected and was not present on public production pages after rollout.

## Production smoke checks

- `/` returns 308 to `/en`.
- `/en`, `/en/discover`, `/en/privacy` return 200 with their own canonical URLs and index/follow metadata.
- `/en/library` returns noindex/nofollow metadata.
- `/robots.txt`, `/sitemap.xml`, `/sitemaps/pages.xml`, `/sitemaps/games/0.xml` return 200.
- Sitemap index contains 181 child sitemaps: one static sitemap and 180 catalog pages covering 179,619 active game IDs. The first catalog page contains 1,000 URLs and the last contains 619.
- `/en/games/230802` returns 200 with `Azul · BoardgameTaste`, its own canonical and index/follow in both HTML and HTTP header.
- An invalid game URL and a nonexistent profile URL return HTTP 404 and noindex/nofollow.
- `/api/health` returns 200.

Google Search Console submission and measured ranking/indexing changes are not part of this verification. Public text is included in initial HTML; the complete interactive interface still uses the existing browser components.

## Rollback

If a production regression requires rollback, the previous version is recorded above. The command is `npx wrangler versions deploy e140ed09-b2e4-4770-9c82-8d62f13d86b7@100 --config wrangler.free-gateway.jsonc --yes`.
