# Graph Report - Boardgame  (2026-08-02)

## Corpus Check
- 213 files · ~126,079 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 599 nodes · 1047 edges · 26 communities detected
- Extraction: 77% EXTRACTED · 23% INFERRED · 0% AMBIGUOUS · INFERRED: 238 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3d86f3d9`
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
- [[_COMMUNITY_Community 18|Community 18]]
- [[_COMMUNITY_Community 19|Community 19]]
- [[_COMMUNITY_Community 20|Community 20]]
- [[_COMMUNITY_Community 21|Community 21]]
- [[_COMMUNITY_Community 22|Community 22]]
- [[_COMMUNITY_Community 23|Community 23]]
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 31|Community 31]]

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 43 edges
2. `getMessages()` - 36 edges
3. `isSameOriginMutation()` - 28 edges
4. `useDemoStore()` - 25 edges
5. `NotFound()` - 23 edges
6. `createAdminClient()` - 19 edges
7. `getAuthenticatedUser()` - 19 edges
8. `consumeRateLimit()` - 17 edges
9. `BggXmlMapper` - 14 edges
10. `cn()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `verify()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/auth/mfa/mfa-challenge-form.tsx → src/i18n/index.ts
- `signOut()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/auth/mfa/mfa-challenge-form.tsx → src/i18n/index.ts
- `StoreHarness()` --calls--> `useDemoStore()`  [INFERRED]
  src/modules/demo/store.test.tsx → src/modules/demo/store.tsx
- `refreshSupabaseSession()` --calls--> `Boolean()`  [INFERRED]
  src/proxy.ts → src/app/[locale]/plays/new/play-form.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts

## Communities (69 total, 5 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (51): GuidelinesPage(), AuthLayout(), Brand(), OfflineStatus(), SkipLink(), getLegalDocuments(), SourcesPage(), DiscoverPage() (+43 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (45): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), context() (+37 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (22): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+14 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (7): MemoryCatalogCache, DemoCatalogSource, toSummary(), createSearchCacheKey(), CatalogService, SingleFlight, write()

### Community 4 - "Community 4"
Cohesion: 0.12
Nodes (15): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), numberValue(), optionalObject(), requiredPositiveInteger() (+7 more)

### Community 5 - "Community 5"
Cohesion: 0.1
Nodes (16): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), parseAccountState() (+8 more)

### Community 6 - "Community 6"
Cohesion: 0.12
Nodes (13): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment() (+5 more)

### Community 7 - "Community 7"
Cohesion: 0.12
Nodes (19): setBlock(), copy(), downloadPng(), nativeShare(), trackShare(), localizedPath(), trackProductEvent(), finish() (+11 more)

### Community 8 - "Community 8"
Cohesion: 0.12
Nodes (15): getDemoGame(), addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone() (+7 more)

### Community 9 - "Community 9"
Cohesion: 0.2
Nodes (11): GET(), CatalogError, getCatalogErrorTelemetry(), buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview() (+3 more)

### Community 10 - "Community 10"
Cohesion: 0.3
Nodes (6): useCatalogGames(), DeletePlayDialog(), RecommendationCard(), StatusButton(), useDemoStore(), usePersonalizedRecommendations()

### Community 11 - "Community 11"
Cohesion: 0.29
Nodes (6): GameCover(), getLocaleTag(), formatDate(), formatDuration(), formatNumber(), formatRelativeDate()

### Community 12 - "Community 12"
Cohesion: 0.17
Nodes (3): MotionReveal(), cn(), getInitials()

### Community 13 - "Community 13"
Cohesion: 0.32
Nodes (4): normalizeBggText(), dates(), requireSuccess(), SupabaseCatalogCache

### Community 14 - "Community 14"
Cohesion: 0.24
Nodes (7): GET(), secretsMatch(), listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), hydrateDiscoveryCatalog()

### Community 15 - "Community 15"
Cohesion: 0.24
Nodes (5): generateMetadata(), parseBggId(), getComplexityBand(), ComplexityBadge(), GameViewTracker()

### Community 16 - "Community 16"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 17 - "Community 17"
Cohesion: 0.29
Nodes (3): CatalogFreshness(), clearFilters(), resetSearch()

### Community 18 - "Community 18"
Cohesion: 0.5
Nodes (7): canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar(), remove(), updateUrl(), upload()

### Community 20 - "Community 20"
Cohesion: 0.43
Nodes (4): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 23 - "Community 23"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getMessages()` connect `Community 0` to `Community 17`, `Community 10`, `Community 19`?**
  _High betweenness centrality (0.158) - this node is a cross-community bridge._
- **Why does `BggGameNotFoundError` connect `Community 2` to `Community 9`, `Community 3`, `Community 4`, `Community 15`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 10` to `Community 5`, `Community 7`, `Community 8`, `Community 11`, `Community 12`, `Community 18`, `Community 21`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Are the 40 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 34 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 34 INFERRED edges - model-reasoned connections that need verification._
- **Are the 14 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 14 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 5 INFERRED edges - model-reasoned connections that need verification._