# SEO review — 2026-09-08

Scope: source review of public routes, metadata, crawl controls, and the Cloudflare static-shell delivery path. Existing visible page copy, game data, legal text, and layouts are preserved. This is not a full security audit or an assessment of live Google rankings.

## Findings and changes

| Priority | Finding | Resolution |
| --- | --- | --- |
| High | The locale layout supplied `/en` as the canonical for every child page, including game details and profiles. | Removed the inherited canonical. Public pages now supply their own absolute canonical, with existing copy reused for descriptions and sharing metadata. |
| High | Cloudflare uses an app-shell asset at `/` as the SPA fallback; a direct root visit was classified as an unknown route by the client. | The gateway now returns a 308 redirect from `/` to `/en`, preserving query parameters. The root is included in `run_worker_first`; the fallback asset remains available for dynamic routes. |
| High | `robots.txt` blocked public API responses needed to render games and profiles in the Cloudflare client. | Allowed `/api/catalog/` and `/api/profiles/`, while retaining the general API crawl exclusion. |
| Medium | Several member pages inherited `index: true`; blocked pages could not expose their noindex tags to crawlers. | Added noindex to home, library, play history/forms, recommendations, moderation and report pages. Removed page-level robots exclusions so crawlers can read noindex. Authentication remains responsible for access control. |
| Medium | Cloudflare game/profile pages retained generic shell metadata after loading data. | Added client metadata updates using the loaded page data, with a single canonical/description and cleanup on unmount. Nonpublic or missing profiles and missing games receive noindex after loading. |
| Medium | Legal pages and discovery reused the landing description. | Reused each page's existing title and summary as its metadata. The landing page retains its existing title and description for either presentation flag. |
| Medium | Sitemap contained a hardcoded sample profile and an unsupported modification date. | Sitemap now contains only six stable public routes, without invented lastmod dates. URL construction is shared with metadata. |

## Validation

- `npm run lint` passed; targeted lint also passed for subsequent edits.
- `npm run typecheck` passed for the app and both Cloudflare TypeScript configurations.
- SEO metadata tests: 4 passed. Gateway tests: 37 passed. Static packaging/environment tests: 40 passed.
- Next production build passed using process-local `APP_DATA_MODE=fixture`, `BGG_ADAPTER_MODE=fixture`, and `STATIC_SHELL_BUILD=1`. No environment files were changed.
- `node scripts/verify-seo-build.mjs` passed against the generated HTML: six public pages have one route-specific canonical, a description and one brand occurrence in the title; twelve account/member pages have noindex; the shared fallback has no conflicting homepage canonical or blanket noindex; the sitemap excludes demo profiles and fabricated dates.
- `graphify update .` refreshes the code knowledge graph after the changes.

## Follow-up implementation

The production-target static build now succeeds through `npm run cf:free:build:production`. It reads the selected project's public key through the authenticated CLI and injects hosted public values only into the build process. The developer's local environment is preserved.

Cloudflare now serves public game/profile titles, descriptions and profile game links in initial HTML through HTMLRewriter, using the same anonymous API projection for every visitor. Browser rendering continues with the existing components. Initial responses preserve the asset security policy, are not publicly cached, and distinguish missing pages (404) from upstream outages (503 with Retry-After). Unlisted profiles remain noindex; session tokens are stripped before obtaining the initial projection. Private owner views continue to load through authenticated browser requests; the anonymous initial response for a private profile is 404/noindex.

The sitemap endpoint now returns an index of the six static public pages plus active catalog pages of up to 1,000 game URLs each. It uses the active snapshot's distinct ID count and stable ID ordering. It does not enumerate user profiles or invent modification dates. Sitemap failures return 503 rather than an apparently valid empty catalog.

Follow-up validation:

- Supabase production migration dry-run: up to date; no database changes applied.
- Production schema types exported read-only to ignored `.artifacts/supabase/production.types.ts`.
- Production-target static artifact built successfully; Wrangler dry-run passed, with gateway gzip approximately 18.1 KiB against the 32 KiB project guardrail and static payload approximately 4.79 MB against 5 MiB.
- Nine edge SEO tests pass, including real workerd HTMLRewriter execution, gateway anonymous-session isolation, missing routes, escaping, HEAD responses and sitemap pagination.
- Two Supabase workflow tests pass; 48 focused app/gateway/account tests pass.
- TypeScript and lint checks pass. Static packaging tests and generated static HTML checks remain available through their existing commands.

Production deployment completed on 2026-09-08; see `SEO_RELEASE_2026-09-08.md`. Search Console submission has not been performed. No SQL migrations changed in this release; local SQL/RLS tests were not rerun. Initial HTML contains the public text projection, while the full interactive layout still runs in the browser. Unknown routes outside the explicitly handled game/profile patterns retain the existing SPA fallback behavior. Live ranking and indexing gains have not been measured.

## References

- [Google: JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- [Google: canonical URLs](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)
- [Google: building sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
