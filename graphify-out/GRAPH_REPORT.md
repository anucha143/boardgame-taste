# Graph Report - Boardgame  (2026-08-02)

## Corpus Check
- 215 files · ~126,473 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 605 nodes · 1060 edges · 26 communities detected
- Extraction: 77% EXTRACTED · 23% INFERRED · 0% AMBIGUOUS · INFERRED: 242 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d6567279`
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
- [[_COMMUNITY_Community 24|Community 24]]
- [[_COMMUNITY_Community 25|Community 25]]

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 43 edges
2. `getMessages()` - 36 edges
3. `isSameOriginMutation()` - 30 edges
4. `useDemoStore()` - 25 edges
5. `NotFound()` - 23 edges
6. `createAdminClient()` - 19 edges
7. `getAuthenticatedUser()` - 19 edges
8. `consumeRateLimit()` - 18 edges
9. `BggXmlMapper` - 14 edges
10. `cn()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `StoreHarness()` --calls--> `useDemoStore()`  [INFERRED]
  src/modules/demo/store.test.tsx → src/modules/demo/store.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/request-security.ts
- `POST()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/rate-limit.server.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/oauth/route.ts → src/lib/request-security.ts

## Communities (68 total, 4 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (51): GuidelinesPage(), AuthLayout(), Brand(), OfflineStatus(), SkipLink(), getLegalDocuments(), SourcesPage(), DiscoverPage() (+43 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (28): generateMetadata(), parseBggId(), getComplexityBand(), useCatalogGames(), BggAttribution(), CatalogFreshness(), ComplexityBadge(), DeletePlayDialog() (+20 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (21): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+13 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (8): MemoryCatalogCache, DemoCatalogSource, toSummary(), BggGameNotFoundError, createSearchCacheKey(), CatalogService, SingleFlight, write()

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (22): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), parseAccountState() (+14 more)

### Community 5 - "Community 5"
Cohesion: 0.13
Nodes (15): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), numberValue(), optionalObject(), requiredPositiveInteger() (+7 more)

### Community 6 - "Community 6"
Cohesion: 0.11
Nodes (16): setBlock(), localizedPath(), signOut(), verify(), deleteAccount(), signOut(), authHref(), clearError() (+8 more)

### Community 7 - "Community 7"
Cohesion: 0.11
Nodes (14): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch(), canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar() (+6 more)

### Community 8 - "Community 8"
Cohesion: 0.15
Nodes (11): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment() (+3 more)

### Community 9 - "Community 9"
Cohesion: 0.2
Nodes (13): DELETE(), GET(), POST(), POST(), consumeRateLimit(), isSameOriginMutation(), POST(), POST() (+5 more)

### Community 10 - "Community 10"
Cohesion: 0.17
Nodes (8): POST(), POST(), safeNext(), POST(), safeNext(), createClient(), createRouteClient(), isServerSupabaseConfigured()

### Community 11 - "Community 11"
Cohesion: 0.2
Nodes (11): GET(), CatalogError, getCatalogErrorTelemetry(), buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview() (+3 more)

### Community 12 - "Community 12"
Cohesion: 0.16
Nodes (9): copy(), downloadPng(), nativeShare(), trackShare(), TaxonomyPreferencePicker(), trackProductEvent(), finish(), goToStep() (+1 more)

### Community 13 - "Community 13"
Cohesion: 0.32
Nodes (4): normalizeBggText(), dates(), requireSuccess(), SupabaseCatalogCache

### Community 14 - "Community 14"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 15 - "Community 15"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 16 - "Community 16"
Cohesion: 0.25
Nodes (3): Providers(), DemoProvider(), StoreHarness()

### Community 17 - "Community 17"
Cohesion: 0.62
Nodes (6): avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl()

### Community 18 - "Community 18"
Cohesion: 0.43
Nodes (4): callbackUrl(), json(), POST(), safeNext()

### Community 19 - "Community 19"
Cohesion: 0.6
Nodes (5): context(), DELETE(), GET(), mutate(), POST()

### Community 22 - "Community 22"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 23 - "Community 23"
Cohesion: 0.83
Nodes (3): GET(), moderatorContext(), PATCH()

## Knowledge Gaps
- **4 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getMessages()` connect `Community 0` to `Community 1`, `Community 12`?**
  _High betweenness centrality (0.158) - this node is a cross-community bridge._
- **Why does `BggGameNotFoundError` connect `Community 3` to `Community 1`, `Community 2`, `Community 11`, `Community 5`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 1` to `Community 4`, `Community 6`, `Community 7`, `Community 12`, `Community 14`, `Community 16`?**
  _High betweenness centrality (0.126) - this node is a cross-community bridge._
- **Are the 40 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 34 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 34 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 15 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 5 INFERRED edges - model-reasoned connections that need verification._