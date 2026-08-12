# Graph Report - Boardgame  (2026-08-12)

## Corpus Check
- 273 files · ~195,920 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 851 nodes · 1507 edges · 35 communities detected
- Extraction: 81% EXTRACTED · 19% INFERRED · 0% AMBIGUOUS · INFERRED: 290 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a2bde2e7`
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
- `refreshSupabaseSession()` --calls--> `Boolean()`  [INFERRED]
  src/proxy.ts → src/app/[locale]/plays/new/play-form.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/sign-out/route.ts → src/lib/request-security.ts
- `GET()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/catalog/browse/route.ts → src/lib/rate-limit.server.ts
- `GET()` --calls--> `createAdminClient()`  [INFERRED]
  src/app/api/catalog/browse/route.ts → src/lib/supabase/admin.server.ts

## Communities (84 total, 5 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (51): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), GET() (+43 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (47): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), context() (+39 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (20): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+12 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (27): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment() (+19 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (33): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), isTransientBatchError(), makeRowWriter(), normalizeCatalogName() (+25 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (25): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch(), canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar() (+17 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (26): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+18 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (19): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), normalizeBggText(), numberValue(), optionalObject() (+11 more)

### Community 8 - "Community 8"
Cohesion: 0.06
Nodes (7): MemoryCatalogCache, DemoCatalogSource, toSummary(), createSearchCacheKey(), CatalogService, SingleFlight, write()

### Community 9 - "Community 9"
Cohesion: 0.18
Nodes (24): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+16 more)

### Community 10 - "Community 10"
Cohesion: 0.19
Nodes (7): useCatalogGames(), RecommendationCard(), requestLibraryHydration(), StatusButton(), StoreHarness(), useDemoStore(), usePersonalizedRecommendations()

### Community 11 - "Community 11"
Cohesion: 0.18
Nodes (10): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), clearFilters() (+2 more)

### Community 12 - "Community 12"
Cohesion: 0.13
Nodes (5): insertSnapshot(), runSerializedRace(), sleep(), sourceSha(), waitForAdvisoryWait()

### Community 13 - "Community 13"
Cohesion: 0.15
Nodes (12): getMessages(), generateMetadata(), LibraryPage(), generateMetadata(), generateMetadata(), OnboardingPage(), generateMetadata(), PlaysPage() (+4 more)

### Community 14 - "Community 14"
Cohesion: 0.14
Nodes (9): AuthLayout(), Brand(), generateMetadata(), MfaPage(), generateMetadata(), SignInPage(), SignInForm(), generateMetadata() (+1 more)

### Community 15 - "Community 15"
Cohesion: 0.19
Nodes (10): generateMetadata(), HomePage(), getMessage(), isLocale(), resolveLocale(), translate(), generateMetadata(), NewPlayPage() (+2 more)

### Community 16 - "Community 16"
Cohesion: 0.24
Nodes (8): evaluateLogLines(), percentile(), assertSafeTarget(), percentile(), requestJson(), run(), startLocalServer(), waitForServer()

### Community 17 - "Community 17"
Cohesion: 0.16
Nodes (7): parseAccountState(), Providers(), AccountSyncError, currentLocale(), DemoProvider(), parsePersistedState(), redirectToSignIn()

### Community 18 - "Community 18"
Cohesion: 0.22
Nodes (7): GuidelinesPage(), getLegalDocuments(), SourcesPage(), NotFound(), ModerationPage(), PrivacyPage(), TermsPage()

### Community 19 - "Community 19"
Cohesion: 0.23
Nodes (5): getComplexityBand(), ComplexityBadge(), GameCover(), formatDuration(), formatNumber()

### Community 20 - "Community 20"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 21 - "Community 21"
Cohesion: 0.2
Nodes (5): generateMetadata(), parseBggId(), BggAttribution(), CatalogHydrationRefresh(), GameViewTracker()

### Community 23 - "Community 23"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 24 - "Community 24"
Cohesion: 0.33
Nodes (4): CatalogFreshness(), getLocaleTag(), formatDate(), formatRelativeDate()

### Community 25 - "Community 25"
Cohesion: 0.28
Nodes (3): deriveTasteSignalWeights(), normalize(), rankRecommendations()

### Community 26 - "Community 26"
Cohesion: 0.25
Nodes (4): OfflineStatus(), SkipLink(), generateMetadata(), LocaleLayout()

### Community 27 - "Community 27"
Cohesion: 0.25
Nodes (3): DeletePlayDialog(), StatCard(), calculatePlayStatistics()

### Community 29 - "Community 29"
Cohesion: 0.33
Nodes (3): buildProfileShareDescription(), generateMetadata(), PublicProfilePage()

### Community 31 - "Community 31"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 33 - "Community 33"
Cohesion: 0.67
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

## Knowledge Gaps
- **1 isolated node(s):** `DumpInspectionError`
  These have ≤1 connection - possible missing edges or undocumented components.
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 0` to `Community 1`, `Community 2`, `Community 3`, `Community 6`, `Community 7`?**
  _High betweenness centrality (0.139) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 13` to `Community 32`, `Community 33`, `Community 34`, `Community 5`, `Community 10`, `Community 14`, `Community 15`, `Community 18`, `Community 21`, `Community 24`, `Community 26`, `Community 27`?**
  _High betweenness centrality (0.097) - this node is a cross-community bridge._
- **Why does `BggGameNotFoundError` connect `Community 0` to `Community 8`, `Community 2`, `Community 21`, `Community 7`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Are the 40 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 34 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 34 INFERRED edges - model-reasoned connections that need verification._
- **Are the 16 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 24 inferred relationships involving `createAdminClient()` (e.g. with `GET()` and `GET()`) actually correct?**
  _`createAdminClient()` has 24 INFERRED edges - model-reasoned connections that need verification._