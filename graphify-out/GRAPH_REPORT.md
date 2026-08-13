# Graph Report - Boardgame  (2026-08-13)

## Corpus Check
- 294 files · ~411,750 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 905 nodes · 1638 edges · 43 communities detected
- Extraction: 80% EXTRACTED · 20% INFERRED · 0% AMBIGUOUS · INFERRED: 331 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3e8afc17`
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
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 49|Community 49]]

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 50 edges
2. `getMessages()` - 39 edges
3. `isSameOriginMutation()` - 32 edges
4. `useDemoStore()` - 29 edges
5. `createAdminClient()` - 28 edges
6. `NotFound()` - 24 edges
7. `consumeRateLimit()` - 20 edges
8. `buildPublicMetadata()` - 20 edges
9. `getAuthenticatedUser()` - 19 edges
10. `assertServerOnly()` - 18 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `getActiveCatalogIndexGame()`  [INFERRED]
  src/app/api/catalog/games/[bggId]/route.ts → src/modules/catalog/index-item.server.ts
- `POST()` --calls--> `createBinaryBlob()`  [INFERRED]
  src/app/api/me/avatar/route.ts → src/lib/binary-upload.server.ts
- `authHref()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/auth/sign-in/sign-in-form.tsx → src/i18n/index.ts
- `StoreHarness()` --calls--> `useDemoStore()`  [INFERRED]
  src/modules/demo/store.test.tsx → src/modules/demo/store.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts

## Communities (96 total, 7 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (31): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment() (+23 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (33): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), isTransientBatchError(), makeRowWriter(), normalizeCatalogName() (+25 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (13): MemoryCatalogCache, DemoCatalogSource, toSummary(), calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand(), processCatalogHydrationQueue(), processGameDetailBatch() (+5 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (26): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+18 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (20): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), normalizeBggText(), numberValue(), optionalObject() (+12 more)

### Community 5 - "Community 5"
Cohesion: 0.08
Nodes (24): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch(), canvasToWebp(), chooseFile(), choosePreset(), clearEditor() (+16 more)

### Community 6 - "Community 6"
Cohesion: 0.11
Nodes (27): OwnedCollectionPage(), EditPlayPage(), generateMetadata(), generateMetadata(), HomePage(), getMessage(), getMessages(), isLocale() (+19 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (14): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+6 more)

### Community 8 - "Community 8"
Cohesion: 0.18
Nodes (24): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+16 more)

### Community 9 - "Community 9"
Cohesion: 0.11
Nodes (10): GET(), scheduleDetailHydration(), BggAcceptedPendingError, BggGameNotFoundError, BggHttpError, BggRateLimitedError, BggTimeoutError, CatalogError (+2 more)

### Community 10 - "Community 10"
Cohesion: 0.13
Nodes (14): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), parseAccountState() (+6 more)

### Community 11 - "Community 11"
Cohesion: 0.11
Nodes (12): mapIndexedGame(), nullableNumber(), selectTaxonomies(), BggConfigurationError, getActiveCatalogIndexGame(), getCatalogRolloutMetrics(), nullableNumber(), numberOrZero() (+4 more)

### Community 12 - "Community 12"
Cohesion: 0.14
Nodes (11): DELETE(), POST(), POST(), POST(), response(), consumeRateLimit(), isSameOriginMutation(), createReportReference() (+3 more)

### Community 13 - "Community 13"
Cohesion: 0.13
Nodes (10): robots(), sitemap(), OfflineStatus(), SkipLink(), GET(), getSiteUrl(), generateMetadata(), LocaleLayout() (+2 more)

### Community 14 - "Community 14"
Cohesion: 0.19
Nodes (12): buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview(), toPreview(), bucketCatalogQueryLength(), bucketCatalogResultCount() (+4 more)

### Community 15 - "Community 15"
Cohesion: 0.14
Nodes (9): copy(), downloadPng(), nativeShare(), trackShare(), TaxonomyPreferencePicker(), trackProductEvent(), finish(), goToStep() (+1 more)

### Community 16 - "Community 16"
Cohesion: 0.18
Nodes (10): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), clearFilters() (+2 more)

### Community 17 - "Community 17"
Cohesion: 0.24
Nodes (7): useCatalogGames(), DeletePlayDialog(), RecommendationCard(), requestLibraryHydration(), StatusButton(), useDemoStore(), usePersonalizedRecommendations()

### Community 18 - "Community 18"
Cohesion: 0.13
Nodes (5): insertSnapshot(), runSerializedRace(), sleep(), sourceSha(), waitForAdvisoryWait()

### Community 19 - "Community 19"
Cohesion: 0.24
Nodes (11): generateMetadata(), generateMetadata(), GuidelinesPage(), getLegalDocuments(), generateMetadata(), SourcesPage(), buildPublicMetadata(), generateMetadata() (+3 more)

### Community 20 - "Community 20"
Cohesion: 0.15
Nodes (9): generateMetadata(), parseBggId(), BggAttribution(), CatalogHydrationRefresh(), GameViewTracker(), JsonLd(), absoluteUrl(), summarizeForSearch() (+1 more)

### Community 21 - "Community 21"
Cohesion: 0.17
Nodes (12): GET(), secretsMatch(), GET(), listIndexedGames(), hydrateDiscoveryCatalog(), getCatalogFeatureFlags(), getCatalogFeatureSetting(), isCatalogFeatureEnabled() (+4 more)

### Community 22 - "Community 22"
Cohesion: 0.24
Nodes (13): avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), GET(), getCatalogDiscoveryRepository() (+5 more)

### Community 23 - "Community 23"
Cohesion: 0.27
Nodes (6): GameCover(), getLocaleTag(), formatDate(), formatDuration(), formatNumber(), formatRelativeDate()

### Community 24 - "Community 24"
Cohesion: 0.24
Nodes (8): evaluateLogLines(), percentile(), assertSafeTarget(), percentile(), requestJson(), run(), startLocalServer(), waitForServer()

### Community 25 - "Community 25"
Cohesion: 0.17
Nodes (3): getComplexityBand(), CatalogFreshness(), ComplexityBadge()

### Community 26 - "Community 26"
Cohesion: 0.18
Nodes (6): Brand(), buildProfileShareDescription(), ReportPage(), ReportForm(), generateMetadata(), PublicProfilePage()

### Community 27 - "Community 27"
Cohesion: 0.17
Nodes (8): AuthLayout(), generateMetadata(), MfaPage(), generateMetadata(), SignInPage(), SignInForm(), generateMetadata(), SignUpPage()

### Community 28 - "Community 28"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 29 - "Community 29"
Cohesion: 0.36
Nodes (9): authHref(), clearError(), fixtureDestination(), providerValue(), requestEmail(), requestPassword(), startOAuth(), submit() (+1 more)

### Community 30 - "Community 30"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 31 - "Community 31"
Cohesion: 0.28
Nodes (3): deriveTasteSignalWeights(), normalize(), rankRecommendations()

### Community 35 - "Community 35"
Cohesion: 0.6
Nodes (5): context(), DELETE(), GET(), mutate(), POST()

### Community 38 - "Community 38"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 39 - "Community 39"
Cohesion: 0.67
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

### Community 40 - "Community 40"
Cohesion: 0.83
Nodes (3): GET(), moderatorContext(), PATCH()

## Knowledge Gaps
- **1 isolated node(s):** `DumpInspectionError`
  These have ≤1 connection - possible missing edges or undocumented components.
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 11` to `Community 0`, `Community 2`, `Community 3`, `Community 4`, `Community 7`, `Community 10`, `Community 21`?**
  _High betweenness centrality (0.133) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 17` to `Community 0`, `Community 33`, `Community 36`, `Community 5`, `Community 37`, `Community 10`, `Community 15`, `Community 23`, `Community 28`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 6` to `Community 33`, `Community 39`, `Community 13`, `Community 15`, `Community 17`, `Community 19`, `Community 20`, `Community 25`, `Community 26`, `Community 27`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Are the 47 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 47 INFERRED edges - model-reasoned connections that need verification._
- **Are the 37 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 37 INFERRED edges - model-reasoned connections that need verification._
- **Are the 16 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `useDemoStore()` (e.g. with `AccountMenu()` and `DeletePlayDialog()`) actually correct?**
  _`useDemoStore()` has 6 INFERRED edges - model-reasoned connections that need verification._