# Graph Report - Boardgame  (2026-07-30)

## Corpus Check
- 203 files · ~115,080 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 562 nodes · 965 edges · 18 communities detected
- Extraction: 77% EXTRACTED · 23% INFERRED · 0% AMBIGUOUS · INFERRED: 222 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `bfb2c955`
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
- [[_COMMUNITY_Community 14|Community 14]]
- [[_COMMUNITY_Community 15|Community 15]]
- [[_COMMUNITY_Community 16|Community 16]]
- [[_COMMUNITY_Community 17|Community 17]]

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 43 edges
2. `getMessages()` - 36 edges
3. `isSameOriginMutation()` - 24 edges
4. `NotFound()` - 23 edges
5. `useDemoStore()` - 23 edges
6. `createAdminClient()` - 19 edges
7. `getAuthenticatedUser()` - 18 edges
8. `consumeRateLimit()` - 14 edges
9. `BggXmlMapper` - 14 edges
10. `cn()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/request-security.ts
- `POST()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/rate-limit.server.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/sign-out/route.ts → src/lib/request-security.ts
- `GET()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/catalog/games/[bggId]/route.ts → src/lib/rate-limit.server.ts

## Communities (58 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (51): GuidelinesPage(), AuthLayout(), Brand(), OfflineStatus(), SkipLink(), getLegalDocuments(), SourcesPage(), DiscoverPage() (+43 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (25): generateMetadata(), parseBggId(), getComplexityBand(), useCatalogGames(), BggAttribution(), CatalogFreshness(), ComplexityBadge(), DeletePlayDialog() (+17 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (38): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), GET() (+30 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (20): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+12 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (20): cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment(), setBlock(), copy(), downloadPng(), nativeShare() (+12 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (7): MemoryCatalogCache, DemoCatalogSource, toSummary(), BggGameNotFoundError, createSearchCacheKey(), CatalogService, write()

### Community 6 - "Community 6"
Cohesion: 0.13
Nodes (15): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), numberValue(), optionalObject(), requiredPositiveInteger() (+7 more)

### Community 7 - "Community 7"
Cohesion: 0.1
Nodes (13): canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar(), remove(), updateUrl(), upload(), MotionReveal() (+5 more)

### Community 8 - "Community 8"
Cohesion: 0.12
Nodes (11): normalizeBggText(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), BggConfigurationError, assertServerOnly(), dates(), requireSuccess() (+3 more)

### Community 9 - "Community 9"
Cohesion: 0.14
Nodes (10): requiresMfa(), GET(), safeDestination(), POST(), Boolean(), proxy(), refreshSupabaseSession(), createClient() (+2 more)

### Community 10 - "Community 10"
Cohesion: 0.16
Nodes (13): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), parseAccountState() (+5 more)

### Community 11 - "Community 11"
Cohesion: 0.21
Nodes (10): GET(), CatalogError, getCatalogErrorTelemetry(), buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview() (+2 more)

### Community 12 - "Community 12"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 13 - "Community 13"
Cohesion: 0.28
Nodes (3): deriveTasteSignalWeights(), normalize(), rankRecommendations()

### Community 14 - "Community 14"
Cohesion: 0.36
Nodes (4): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 16 - "Community 16"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 17 - "Community 17"
Cohesion: 0.83
Nodes (3): GET(), imageDataUrl(), isAllowedImageUrl()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getMessages()` connect `Community 0` to `Community 1`, `Community 7`?**
  _High betweenness centrality (0.177) - this node is a cross-community bridge._
- **Why does `BggGameNotFoundError` connect `Community 5` to `Community 3`, `Community 1`, `Community 11`, `Community 6`?**
  _High betweenness centrality (0.150) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 1` to `Community 10`, `Community 12`, `Community 4`, `Community 7`?**
  _High betweenness centrality (0.116) - this node is a cross-community bridge._
- **Are the 40 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 34 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 34 INFERRED edges - model-reasoned connections that need verification._
- **Are the 12 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Are the 22 inferred relationships involving `NotFound()` (e.g. with `LocaleLayout()` and `getMessages()`) actually correct?**
  _`NotFound()` has 22 INFERRED edges - model-reasoned connections that need verification._