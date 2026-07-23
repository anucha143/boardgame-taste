# Graph Report - Boardgame  (2026-07-23)

## Corpus Check
- 175 files · ~103,605 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 466 nodes · 781 edges · 13 communities detected
- Extraction: 75% EXTRACTED · 25% INFERRED · 0% AMBIGUOUS · INFERRED: 192 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `26913d33`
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

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 39 edges
2. `getMessages()` - 34 edges
3. `isSameOriginMutation()` - 24 edges
4. `useDemoStore()` - 22 edges
5. `NotFound()` - 21 edges
6. `createAdminClient()` - 18 edges
7. `getAuthenticatedUser()` - 17 edges
8. `consumeRateLimit()` - 13 edges
9. `BggXmlMapper` - 12 edges
10. `cn()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `isLocale()`  [INFERRED]
  src/app/[locale]/auth/callback/route.ts → src/i18n/index.ts
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/sign-out/route.ts → src/lib/request-security.ts
- `GET()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/catalog/games/[bggId]/route.ts → src/lib/rate-limit.server.ts
- `GET()` --calls--> `getCatalogService()`  [INFERRED]
  src/app/api/catalog/games/[bggId]/route.ts → src/modules/catalog/runtime.server.ts

## Communities (51 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (43): GuidelinesPage(), OfflineStatus(), SkipLink(), getLegalDocuments(), SourcesPage(), DiscoverPage(), generateMetadata(), EditPlayPage() (+35 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (38): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), context() (+30 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (24): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+16 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (18): useCatalogGames(), BggAttribution(), CatalogFreshness(), DeletePlayDialog(), GameCover(), RecommendationCard(), StatCard(), StatusButton() (+10 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (16): remove(), updateUrl(), upload(), Brand(), setBlock(), copy(), nativeShare(), TaxonomyPreferencePicker() (+8 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (6): MemoryCatalogCache, DemoCatalogSource, toSummary(), createSearchCacheKey(), CatalogService, write()

### Community 6 - "Community 6"
Cohesion: 0.12
Nodes (14): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), numberValue(), optionalObject(), requiredPositiveInteger() (+6 more)

### Community 7 - "Community 7"
Cohesion: 0.13
Nodes (16): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), parseAccountState() (+8 more)

### Community 8 - "Community 8"
Cohesion: 0.18
Nodes (9): generateMetadata(), parseBggId(), GET(), BggGameNotFoundError, CatalogError, getCatalogErrorTelemetry(), GameViewTracker(), GET() (+1 more)

### Community 9 - "Community 9"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 10 - "Community 10"
Cohesion: 0.35
Nodes (3): dates(), requireSuccess(), SupabaseCatalogCache

### Community 11 - "Community 11"
Cohesion: 0.28
Nodes (3): deriveTasteSignalWeights(), normalize(), rankRecommendations()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getMessages()` connect `Community 0` to `Community 3`, `Community 4`?**
  _High betweenness centrality (0.178) - this node is a cross-community bridge._
- **Why does `assertServerOnly()` connect `Community 2` to `Community 1`, `Community 10`, `Community 7`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Why does `getCatalogService()` connect `Community 7` to `Community 8`, `Community 0`, `Community 5`, `Community 1`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Are the 36 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 36 INFERRED edges - model-reasoned connections that need verification._
- **Are the 32 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 32 INFERRED edges - model-reasoned connections that need verification._
- **Are the 12 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Are the 4 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 4 INFERRED edges - model-reasoned connections that need verification._