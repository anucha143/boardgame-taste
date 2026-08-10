# Graph Report - Boardgame  (2026-08-10)

## Corpus Check
- 270 files · ~194,552 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 849 nodes · 1504 edges · 38 communities detected
- Extraction: 81% EXTRACTED · 19% INFERRED · 0% AMBIGUOUS · INFERRED: 290 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `66d1fa82`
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
- [[_COMMUNITY_Community 37|Community 37]]
- [[_COMMUNITY_Community 39|Community 39]]

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 43 edges
2. `getMessages()` - 36 edges
3. `isSameOriginMutation()` - 32 edges
4. `createAdminClient()` - 25 edges
5. `useDemoStore()` - 25 edges
6. `NotFound()` - 23 edges
7. `consumeRateLimit()` - 20 edges
8. `getAuthenticatedUser()` - 19 edges
9. `assertServerOnly()` - 17 edges
10. `main()` - 16 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `getActiveCatalogIndexGame()`  [INFERRED]
  src/app/api/catalog/games/[bggId]/route.ts → src/modules/catalog/index-item.server.ts
- `deleteAccount()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/settings/settings-client.tsx → src/i18n/index.ts
- `signOut()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/settings/settings-client.tsx → src/i18n/index.ts
- `StoreHarness()` --calls--> `useDemoStore()`  [INFERRED]
  src/modules/demo/store.test.tsx → src/modules/demo/store.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts

## Communities (87 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (44): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), GET() (+36 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (20): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+12 more)

### Community 2 - "Community 2"
Cohesion: 0.08
Nodes (34): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), context() (+26 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (24): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment() (+16 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (31): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+23 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (26): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+18 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (8): MemoryCatalogCache, DemoCatalogSource, toSummary(), hydrateDiscoveryCatalog(), createSearchCacheKey(), CatalogService, SingleFlight, write()

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (19): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch(), canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar() (+11 more)

### Community 8 - "Community 8"
Cohesion: 0.13
Nodes (15): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), numberValue(), optionalObject(), requiredPositiveInteger() (+7 more)

### Community 9 - "Community 9"
Cohesion: 0.12
Nodes (20): setBlock(), copy(), downloadPng(), nativeShare(), trackShare(), localizedPath(), trackProductEvent(), signOut() (+12 more)

### Community 10 - "Community 10"
Cohesion: 0.18
Nodes (24): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+16 more)

### Community 11 - "Community 11"
Cohesion: 0.14
Nodes (10): normalizeBggText(), listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), getActiveCatalogIndexGame(), assertServerOnly(), dates() (+2 more)

### Community 12 - "Community 12"
Cohesion: 0.13
Nodes (14): EditPlayPage(), generateMetadata(), getMessages(), generateMetadata(), LibraryPage(), generateMetadata(), generateMetadata(), NewPlayPage() (+6 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (8): parseAccountState(), Providers(), AccountSyncError, currentLocale(), DemoProvider(), parsePersistedState(), redirectToSignIn(), StoreHarness()

### Community 14 - "Community 14"
Cohesion: 0.18
Nodes (10): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), clearFilters() (+2 more)

### Community 15 - "Community 15"
Cohesion: 0.13
Nodes (5): insertSnapshot(), runSerializedRace(), sleep(), sourceSha(), waitForAdvisoryWait()

### Community 16 - "Community 16"
Cohesion: 0.19
Nodes (10): generateMetadata(), HomePage(), getMessage(), isLocale(), resolveLocale(), translate(), generateMetadata(), MfaPage() (+2 more)

### Community 17 - "Community 17"
Cohesion: 0.24
Nodes (8): evaluateLogLines(), percentile(), assertSafeTarget(), percentile(), requestJson(), run(), startLocalServer(), waitForServer()

### Community 18 - "Community 18"
Cohesion: 0.22
Nodes (7): GuidelinesPage(), getLegalDocuments(), SourcesPage(), NotFound(), ModerationPage(), PrivacyPage(), TermsPage()

### Community 19 - "Community 19"
Cohesion: 0.31
Nodes (5): useCatalogGames(), DeletePlayDialog(), RecommendationCard(), useDemoStore(), usePersonalizedRecommendations()

### Community 20 - "Community 20"
Cohesion: 0.25
Nodes (6): StatCard(), getLocaleTag(), formatDate(), formatDuration(), formatNumber(), formatRelativeDate()

### Community 21 - "Community 21"
Cohesion: 0.18
Nodes (5): getDemoGame(), projectPublicProfile(), deriveTasteSignalWeights(), normalize(), rankRecommendations()

### Community 22 - "Community 22"
Cohesion: 0.17
Nodes (3): getComplexityBand(), CatalogFreshness(), ComplexityBadge()

### Community 23 - "Community 23"
Cohesion: 0.18
Nodes (7): AuthLayout(), Brand(), generateMetadata(), SignInPage(), SignInForm(), generateMetadata(), SignUpPage()

### Community 24 - "Community 24"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 25 - "Community 25"
Cohesion: 0.2
Nodes (5): generateMetadata(), parseBggId(), BggAttribution(), CatalogHydrationRefresh(), GameViewTracker()

### Community 26 - "Community 26"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 27 - "Community 27"
Cohesion: 0.25
Nodes (4): OfflineStatus(), SkipLink(), generateMetadata(), LocaleLayout()

### Community 29 - "Community 29"
Cohesion: 0.33
Nodes (3): buildProfileShareDescription(), generateMetadata(), PublicProfilePage()

### Community 30 - "Community 30"
Cohesion: 0.38
Nodes (3): GameCover(), requestLibraryHydration(), StatusButton()

### Community 33 - "Community 33"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 34 - "Community 34"
Cohesion: 0.67
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

## Knowledge Gaps
- **1 isolated node(s):** `DumpInspectionError`
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 11` to `Community 0`, `Community 1`, `Community 2`, `Community 3`, `Community 5`, `Community 6`?**
  _High betweenness centrality (0.140) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 12` to `Community 34`, `Community 35`, `Community 37`, `Community 7`, `Community 16`, `Community 18`, `Community 19`, `Community 22`, `Community 23`, `Community 25`, `Community 27`, `Community 30`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Why does `BggGameNotFoundError` connect `Community 0` to `Community 8`, `Community 25`, `Community 1`, `Community 6`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Are the 40 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 34 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 34 INFERRED edges - model-reasoned connections that need verification._
- **Are the 16 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 24 inferred relationships involving `createAdminClient()` (e.g. with `GET()` and `GET()`) actually correct?**
  _`createAdminClient()` has 24 INFERRED edges - model-reasoned connections that need verification._