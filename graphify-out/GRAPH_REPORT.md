# Graph Report - Boardgame  (2026-07-30)

## Corpus Check
- 184 files · ~105,366 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 504 nodes · 865 edges · 14 communities detected
- Extraction: 77% EXTRACTED · 23% INFERRED · 0% AMBIGUOUS · INFERRED: 202 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `42687bde`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 5|Community 5]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 8|Community 8]]
- [[_COMMUNITY_Community 9|Community 9]]
- [[_COMMUNITY_Community 10|Community 10]]
- [[_COMMUNITY_Community 11|Community 11]]
- [[_COMMUNITY_Community 12|Community 12]]
- [[_COMMUNITY_Community 13|Community 13]]

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 39 edges
2. `getMessages()` - 34 edges
3. `isSameOriginMutation()` - 24 edges
4. `useDemoStore()` - 22 edges
5. `NotFound()` - 21 edges
6. `createAdminClient()` - 19 edges
7. `getAuthenticatedUser()` - 17 edges
8. `consumeRateLimit()` - 14 edges
9. `BggXmlMapper` - 14 edges
10. `useCatalogGames()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/request-security.ts
- `POST()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/rate-limit.server.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/sign-out/route.ts → src/lib/request-security.ts
- `GET()` --calls--> `listIndexedGames()`  [INFERRED]
  src/app/api/catalog/browse/route.ts → src/modules/catalog/browse.server.ts

## Communities (52 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (46): GuidelinesPage(), Brand(), OfflineStatus(), SkipLink(), getLegalDocuments(), SourcesPage(), DiscoverPage(), generateMetadata() (+38 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (26): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+18 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (23): useCatalogGames(), clearPreview(), handleDrop(), remove(), updateUrl(), upload(), DeletePlayDialog(), setBlock() (+15 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (34): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), context() (+26 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (17): generateMetadata(), parseBggId(), getComplexityBand(), BggAttribution(), CatalogFreshness(), ComplexityBadge(), GameCover(), GameViewTracker() (+9 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (7): MemoryCatalogCache, DemoCatalogSource, toSummary(), BggGameNotFoundError, createSearchCacheKey(), CatalogService, write()

### Community 6 - "Community 6"
Cohesion: 0.12
Nodes (16): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), normalizeBggText(), numberValue(), optionalObject() (+8 more)

### Community 7 - "Community 7"
Cohesion: 0.13
Nodes (16): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), parseAccountState() (+8 more)

### Community 8 - "Community 8"
Cohesion: 0.2
Nodes (11): GET(), CatalogError, getCatalogErrorTelemetry(), buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview() (+3 more)

### Community 9 - "Community 9"
Cohesion: 0.23
Nodes (13): addParticipant(), Boolean(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone() (+5 more)

### Community 10 - "Community 10"
Cohesion: 0.23
Nodes (6): GET(), POST(), projectPublicProfile(), createClient(), createRouteClient(), isServerSupabaseConfigured()

### Community 11 - "Community 11"
Cohesion: 0.35
Nodes (3): dates(), requireSuccess(), SupabaseCatalogCache

### Community 12 - "Community 12"
Cohesion: 0.28
Nodes (3): deriveTasteSignalWeights(), normalize(), rankRecommendations()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getMessages()` connect `Community 0` to `Community 2`, `Community 4`?**
  _High betweenness centrality (0.176) - this node is a cross-community bridge._
- **Why does `BggGameNotFoundError` connect `Community 5` to `Community 8`, `Community 1`, `Community 4`, `Community 6`?**
  _High betweenness centrality (0.168) - this node is a cross-community bridge._
- **Why does `getCatalogService()` connect `Community 7` to `Community 8`, `Community 0`, `Community 3`, `Community 5`?**
  _High betweenness centrality (0.114) - this node is a cross-community bridge._
- **Are the 36 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 36 INFERRED edges - model-reasoned connections that need verification._
- **Are the 32 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 32 INFERRED edges - model-reasoned connections that need verification._
- **Are the 12 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 4 INFERRED edges - model-reasoned connections that need verification._