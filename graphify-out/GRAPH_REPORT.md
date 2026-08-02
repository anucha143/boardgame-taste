# Graph Report - Boardgame  (2026-08-03)

## Corpus Check
- 215 files · ~127,371 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 606 nodes · 1062 edges · 17 communities detected
- Extraction: 77% EXTRACTED · 23% INFERRED · 0% AMBIGUOUS · INFERRED: 242 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ef029165`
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
- `verify()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/auth/mfa/mfa-challenge-form.tsx → src/i18n/index.ts
- `signOut()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/auth/mfa/mfa-challenge-form.tsx → src/i18n/index.ts
- `refreshSupabaseSession()` --calls--> `Boolean()`  [INFERRED]
  src/proxy.ts → src/app/[locale]/plays/new/play-form.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/sign-out/route.ts → src/lib/request-security.ts

## Communities (59 total, 1 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (48): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), context() (+40 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (51): GuidelinesPage(), AuthLayout(), Brand(), OfflineStatus(), SkipLink(), getLegalDocuments(), SourcesPage(), DiscoverPage() (+43 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (36): generateMetadata(), parseBggId(), getComplexityBand(), useCatalogGames(), BggAttribution(), CatalogFreshness(), ComplexityBadge(), DeletePlayDialog() (+28 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (20): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+12 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (22): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), GET() (+14 more)

### Community 5 - "Community 5"
Cohesion: 0.12
Nodes (16): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), normalizeBggText(), numberValue(), optionalObject() (+8 more)

### Community 6 - "Community 6"
Cohesion: 0.11
Nodes (13): GET(), secretsMatch(), listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), hydrateDiscoveryCatalog(), assertServerOnly() (+5 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (5): MemoryCatalogCache, createSearchCacheKey(), CatalogService, SingleFlight, write()

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (14): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch(), canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar() (+6 more)

### Community 9 - "Community 9"
Cohesion: 0.15
Nodes (11): getFreshAuthenticatorAssurance(), requiresMfa(), cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment(), signOut(), verify() (+3 more)

### Community 10 - "Community 10"
Cohesion: 0.15
Nodes (13): setBlock(), localizedPath(), deleteAccount(), signOut(), authHref(), clearError(), fixtureDestination(), providerValue() (+5 more)

### Community 11 - "Community 11"
Cohesion: 0.16
Nodes (9): copy(), downloadPng(), nativeShare(), trackShare(), TaxonomyPreferencePicker(), trackProductEvent(), finish(), goToStep() (+1 more)

### Community 12 - "Community 12"
Cohesion: 0.16
Nodes (7): parseAccountState(), Providers(), AccountSyncError, currentLocale(), DemoProvider(), parsePersistedState(), redirectToSignIn()

### Community 13 - "Community 13"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 14 - "Community 14"
Cohesion: 0.28
Nodes (3): deriveTasteSignalWeights(), normalize(), rankRecommendations()

### Community 16 - "Community 16"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

## Knowledge Gaps
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getMessages()` connect `Community 1` to `Community 2`, `Community 11`?**
  _High betweenness centrality (0.157) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 2` to `Community 8`, `Community 10`, `Community 11`, `Community 12`?**
  _High betweenness centrality (0.126) - this node is a cross-community bridge._
- **Why does `BggGameNotFoundError` connect `Community 4` to `Community 2`, `Community 3`, `Community 5`?**
  _High betweenness centrality (0.126) - this node is a cross-community bridge._
- **Are the 40 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 34 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 34 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 15 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 5 INFERRED edges - model-reasoned connections that need verification._