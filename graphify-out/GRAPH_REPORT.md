# Graph Report - Boardgame  (2026-08-13)

## Corpus Check
- 285 files · ~282,778 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 890 nodes · 1608 edges · 43 communities detected
- Extraction: 80% EXTRACTED · 20% INFERRED · 0% AMBIGUOUS · INFERRED: 322 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `b49332bd`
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
- [[_COMMUNITY_Community 26|Community 26]]
- [[_COMMUNITY_Community 27|Community 27]]
- [[_COMMUNITY_Community 28|Community 28]]
- [[_COMMUNITY_Community 29|Community 29]]
- [[_COMMUNITY_Community 30|Community 30]]
- [[_COMMUNITY_Community 31|Community 31]]
- [[_COMMUNITY_Community 32|Community 32]]
- [[_COMMUNITY_Community 33|Community 33]]
- [[_COMMUNITY_Community 34|Community 34]]
- [[_COMMUNITY_Community 35|Community 35]]
- [[_COMMUNITY_Community 36|Community 36]]
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 40|Community 40]]
- [[_COMMUNITY_Community 41|Community 41]]
- [[_COMMUNITY_Community 45|Community 45]]

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 48 edges
2. `getMessages()` - 37 edges
3. `isSameOriginMutation()` - 32 edges
4. `createAdminClient()` - 28 edges
5. `useDemoStore()` - 27 edges
6. `NotFound()` - 23 edges
7. `consumeRateLimit()` - 20 edges
8. `getAuthenticatedUser()` - 19 edges
9. `buildPublicMetadata()` - 18 edges
10. `assertServerOnly()` - 18 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `getActiveCatalogIndexGame()`  [INFERRED]
  src/app/api/catalog/games/[bggId]/route.ts → src/modules/catalog/index-item.server.ts
- `POST()` --calls--> `createBinaryBlob()`  [INFERRED]
  src/app/api/me/avatar/route.ts → src/lib/binary-upload.server.ts
- `StoreHarness()` --calls--> `useDemoStore()`  [INFERRED]
  src/modules/demo/store.test.tsx → src/modules/demo/store.tsx
- `refreshSupabaseSession()` --calls--> `Boolean()`  [INFERRED]
  src/proxy.ts → src/app/[locale]/plays/new/play-form.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts

## Communities (93 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (59): generateMetadata(), GuidelinesPage(), AuthLayout(), Brand(), OfflineStatus(), SkipLink(), getLegalDocuments(), generateMetadata() (+51 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (32): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch(), MotionReveal(), setBlock(), copy(), downloadPng() (+24 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (20): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+12 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (33): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), isTransientBatchError(), makeRowWriter(), normalizeCatalogName() (+25 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (27): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+19 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (19): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), normalizeBggText(), numberValue(), optionalObject() (+11 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (7): MemoryCatalogCache, DemoCatalogSource, toSummary(), createSearchCacheKey(), CatalogService, SingleFlight, write()

### Community 7 - "Community 7"
Cohesion: 0.18
Nodes (24): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+16 more)

### Community 8 - "Community 8"
Cohesion: 0.16
Nodes (10): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment() (+2 more)

### Community 9 - "Community 9"
Cohesion: 0.19
Nodes (16): canvasToWebp(), chooseFile(), clearEditor(), clearPreview(), cropAvatar(), handleCropPointerMove(), handleDrop(), prepareAvatar() (+8 more)

### Community 10 - "Community 10"
Cohesion: 0.16
Nodes (9): POST(), isProviderAvailable(), POST(), safeNext(), POST(), safeNext(), createClient(), createRouteClient() (+1 more)

### Community 11 - "Community 11"
Cohesion: 0.18
Nodes (10): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), clearFilters() (+2 more)

### Community 12 - "Community 12"
Cohesion: 0.23
Nodes (7): useCatalogGames(), DeletePlayDialog(), RecommendationCard(), requestLibraryHydration(), StatusButton(), useDemoStore(), usePersonalizedRecommendations()

### Community 13 - "Community 13"
Cohesion: 0.13
Nodes (5): insertSnapshot(), runSerializedRace(), sleep(), sourceSha(), waitForAdvisoryWait()

### Community 14 - "Community 14"
Cohesion: 0.22
Nodes (7): GameCover(), StatCard(), getLocaleTag(), formatDate(), formatDuration(), formatNumber(), formatRelativeDate()

### Community 15 - "Community 15"
Cohesion: 0.19
Nodes (9): DELETE(), POST(), POST(), isSameOriginMutation(), GET(), moderatorContext(), PATCH(), POST() (+1 more)

### Community 16 - "Community 16"
Cohesion: 0.27
Nodes (12): avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), GET(), GET() (+4 more)

### Community 17 - "Community 17"
Cohesion: 0.24
Nodes (8): evaluateLogLines(), percentile(), assertSafeTarget(), percentile(), requestJson(), run(), startLocalServer(), waitForServer()

### Community 18 - "Community 18"
Cohesion: 0.22
Nodes (6): robots(), sitemap(), GET(), getSiteUrl(), GET(), GET()

### Community 19 - "Community 19"
Cohesion: 0.16
Nodes (7): parseAccountState(), Providers(), AccountSyncError, currentLocale(), DemoProvider(), parsePersistedState(), redirectToSignIn()

### Community 20 - "Community 20"
Cohesion: 0.16
Nodes (7): generateMetadata(), parseBggId(), CatalogFreshness(), CatalogHydrationRefresh(), GameViewTracker(), JsonLd(), summarizeForSearch()

### Community 21 - "Community 21"
Cohesion: 0.16
Nodes (5): getDemoGame(), projectPublicProfile(), deriveTasteSignalWeights(), normalize(), rankRecommendations()

### Community 22 - "Community 22"
Cohesion: 0.2
Nodes (7): listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), getActiveCatalogIndexGame(), assertServerOnly(), createBinaryBlob()

### Community 23 - "Community 23"
Cohesion: 0.3
Nodes (6): bucketCatalogQueryLength(), bucketCatalogResultCount(), catalogSnapshotAgeSeconds(), GET(), requestIdFrom(), GET()

### Community 24 - "Community 24"
Cohesion: 0.18
Nodes (3): getComplexityBand(), BggAttribution(), ComplexityBadge()

### Community 25 - "Community 25"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 26 - "Community 26"
Cohesion: 0.31
Nodes (7): buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview(), toPreview(), GET()

### Community 27 - "Community 27"
Cohesion: 0.27
Nodes (6): getCatalogFeatureFlags(), getCatalogFeatureSetting(), isCatalogFeatureEnabled(), resolveCatalogFeatureSetting(), GET(), secretsMatch()

### Community 28 - "Community 28"
Cohesion: 0.24
Nodes (5): GET(), scheduleDetailHydration(), BggGameNotFoundError, CatalogError, getCatalogErrorTelemetry()

### Community 29 - "Community 29"
Cohesion: 0.42
Nodes (8): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), getCatalogService()

### Community 30 - "Community 30"
Cohesion: 0.27
Nodes (6): GET(), secretsMatch(), hydrateDiscoveryCatalog(), getCatalogRolloutMetrics(), nullableNumber(), numberOrZero()

### Community 31 - "Community 31"
Cohesion: 0.31
Nodes (6): GET(), POST(), response(), clientKey(), consumeRateLimit(), hashClientKey()

### Community 32 - "Community 32"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 33 - "Community 33"
Cohesion: 0.46
Nodes (6): calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand(), processCatalogHydrationQueue(), processGameDetailBatch(), settleJob()

### Community 35 - "Community 35"
Cohesion: 0.43
Nodes (4): callbackUrl(), json(), POST(), safeNext()

### Community 36 - "Community 36"
Cohesion: 0.48
Nodes (6): context(), DELETE(), GET(), mutate(), POST(), Boolean()

### Community 41 - "Community 41"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

## Knowledge Gaps
- **1 isolated node(s):** `DumpInspectionError`
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 22` to `Community 33`, `Community 2`, `Community 4`, `Community 5`, `Community 8`, `Community 27`, `Community 29`, `Community 30`, `Community 31`?**
  _High betweenness centrality (0.136) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 12` to `Community 1`, `Community 39`, `Community 40`, `Community 9`, `Community 14`, `Community 19`, `Community 21`, `Community 25`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Why does `BggGameNotFoundError` connect `Community 28` to `Community 33`, `Community 2`, `Community 5`, `Community 6`, `Community 20`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Are the 45 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 45 INFERRED edges - model-reasoned connections that need verification._
- **Are the 35 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 35 INFERRED edges - model-reasoned connections that need verification._
- **Are the 16 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 27 inferred relationships involving `createAdminClient()` (e.g. with `GET()` and `GET()`) actually correct?**
  _`createAdminClient()` has 27 INFERRED edges - model-reasoned connections that need verification._