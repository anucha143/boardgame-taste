# Graph Report - boardgametaste-cloudflare-free-discover  (2026-08-21)

## Corpus Check
- 269 files · ~307,141 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1236 nodes · 2502 edges · 66 communities detected
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 285 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a5d1ab05`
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
- [[_COMMUNITY_Community 42|Community 42]]
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 50|Community 50]]
- [[_COMMUNITY_Community 51|Community 51]]
- [[_COMMUNITY_Community 52|Community 52]]
- [[_COMMUNITY_Community 53|Community 53]]
- [[_COMMUNITY_Community 54|Community 54]]
- [[_COMMUNITY_Community 55|Community 55]]
- [[_COMMUNITY_Community 56|Community 56]]
- [[_COMMUNITY_Community 57|Community 57]]
- [[_COMMUNITY_Community 58|Community 58]]
- [[_COMMUNITY_Community 59|Community 59]]
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 61|Community 61]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 63|Community 63]]
- [[_COMMUNITY_Community 64|Community 64]]
- [[_COMMUNITY_Community 65|Community 65]]

## God Nodes (most connected - your core abstractions)
1. `isSameOriginMutation()` - 48 edges
2. `isLocale()` - 46 edges
3. `useDemoStore()` - 46 edges
4. `getMessages()` - 38 edges
5. `assertServerOnly()` - 29 edges
6. `GameCover()` - 26 edges
7. `cn()` - 26 edges
8. `createAdminClient()` - 26 edges
9. `isServerSupabaseConfigured()` - 25 edges
10. `NotFound()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `middleware()` --calls--> `isLocale()`  [INFERRED]
  src/middleware.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/request-security.ts
- `POST()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/rate-limit.server.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/oauth/route.ts → src/lib/request-security.ts
- `POST()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/auth/oauth/route.ts → src/lib/rate-limit.server.ts

## Communities (142 total, 20 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.02
Nodes (84): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+76 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (38): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), context(), request(), cancelEnrollment(), refreshFactors() (+30 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (39): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), context() (+31 more)

### Community 3 - "Community 3"
Cohesion: 0.1
Nodes (36): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+28 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (33): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+25 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 6 - "Community 6"
Cohesion: 0.12
Nodes (21): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), toCanonicalIsoDateTime() (+13 more)

### Community 7 - "Community 7"
Cohesion: 0.13
Nodes (19): getDemoGame(), addParticipant(), Boolean(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit() (+11 more)

### Community 8 - "Community 8"
Cohesion: 0.23
Nodes (25): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+17 more)

### Community 9 - "Community 9"
Cohesion: 0.16
Nodes (11): BggProductionAdapter, boundedInteger(), ConcurrencyGate, defaultSleep(), discardResponse(), normalizedRandom(), parseBaseUrl(), parseRetryAfter() (+3 more)

### Community 10 - "Community 10"
Cohesion: 0.13
Nodes (13): EditPlayPage(), generateMetadata(), getMessages(), generateMetadata(), LibraryPage(), ModerationPage(), generateMetadata(), NewPlayPage() (+5 more)

### Community 11 - "Community 11"
Cohesion: 0.16
Nodes (9): formatNumber(), StatCard(), getLocaleTag(), getTextDirection(), formatDate(), formatDuration(), formatNumber(), formatRelativeDate() (+1 more)

### Community 12 - "Community 12"
Cohesion: 0.11
Nodes (8): BggAttribution(), isActive(), MotionReveal(), toggle(), clamp(), cn(), getInitials(), generateMetadata()

### Community 13 - "Community 13"
Cohesion: 0.17
Nodes (7): useCatalogGames(), DeletePlayDialog(), setBlock(), RecommendationCard(), useDemoStore(), cn(), usePersonalizedRecommendations()

### Community 14 - "Community 14"
Cohesion: 0.14
Nodes (10): fixture(), BggAcceptedPendingError, BggHttpError, BggInvalidResponseError, BggMalformedXmlError, BggNetworkError, BggRateLimitedError, BggResponseTooLargeError (+2 more)

### Community 15 - "Community 15"
Cohesion: 0.12
Nodes (8): generateMetadata(), parseBggId(), scheduleDetailHydration(), getComplexityBand(), CatalogFreshness(), CatalogHydrationRefresh(), ComplexityBadge(), GameViewTracker()

### Community 16 - "Community 16"
Cohesion: 0.19
Nodes (13): GET(), scheduleDetailHydration(), request(), BggGameNotFoundError, getCatalogErrorTelemetry(), calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand() (+5 more)

### Community 17 - "Community 17"
Cohesion: 0.22
Nodes (13): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), applySavedLayout() (+5 more)

### Community 18 - "Community 18"
Cohesion: 0.28
Nodes (17): activate(), assertActiveCount(), assertLocalDatabase(), cleanupSnapshots(), databaseUrl(), insertSnapshot(), itemsForBase(), itemsForCandidateA() (+9 more)

### Community 19 - "Community 19"
Cohesion: 0.14
Nodes (7): Brand(), generateMetadata(), OnboardingPage(), ReportPage(), ReportForm(), generateMetadata(), PublicProfilePage()

### Community 20 - "Community 20"
Cohesion: 0.29
Nodes (13): asArray(), attribute(), integerValue(), isObject(), numberValue(), optionalObject(), requiredPositiveInteger(), requireObject() (+5 more)

### Community 21 - "Community 21"
Cohesion: 0.16
Nodes (4): BggFixtureAdapter, normalizeFixtureSearchKey(), BggXmlMapper, BggFixtureNotFoundError

### Community 22 - "Community 22"
Cohesion: 0.24
Nodes (12): cloudflareImageRuntime(), imageStream(), normalizedFormat(), normalizeWebpForImageResponse(), sanitizeAvatarImage(), errorResponse(), GET(), imageDataUrl() (+4 more)

### Community 23 - "Community 23"
Cohesion: 0.18
Nodes (6): GuidelinesPage(), getLegalDocuments(), SourcesPage(), NotFound(), PrivacyPage(), TermsPage()

### Community 24 - "Community 24"
Cohesion: 0.21
Nodes (12): TaxonomyPreferencePicker(), finish(), goToStep(), next(), toggleGame(), update(), cn(), deleteAccount() (+4 more)

### Community 25 - "Community 25"
Cohesion: 0.17
Nodes (10): createFreeGateway(), isDynamicGatewayPath(), parseDynamicOrigin(), rewriteResponseHeaders(), stripBackendCookieDomain(), createFreeGateway(), isDynamicGatewayPath(), parseDynamicOrigin() (+2 more)

### Community 26 - "Community 26"
Cohesion: 0.17
Nodes (8): AuthLayout(), generateMetadata(), MfaPage(), generateMetadata(), SignInPage(), SignInForm(), generateMetadata(), SignUpPage()

### Community 27 - "Community 27"
Cohesion: 0.27
Nodes (11): buildCloudflareStaticClients(), filesUnder(), injectStaticClient(), optionalSupabaseOrigin(), packageCloudflareStaticShell(), redirects(), relocateStaticAssets(), routeOutputPath() (+3 more)

### Community 28 - "Community 28"
Cohesion: 0.19
Nodes (5): GET(), DemoCatalogSource, syntheticTaxonomyId(), toSummary(), getCatalogService()

### Community 31 - "Community 31"
Cohesion: 0.35
Nodes (7): buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview(), toPreview(), GET()

### Community 32 - "Community 32"
Cohesion: 0.32
Nodes (4): normalizeBggText(), dates(), requireSuccess(), SupabaseCatalogCache

### Community 33 - "Community 33"
Cohesion: 0.23
Nodes (5): OfflineStatus(), SkipLink(), generateMetadata(), generateStaticParams(), LocaleLayout()

### Community 34 - "Community 34"
Cohesion: 0.2
Nodes (3): BggConfigurationError, getActiveCatalogIndexGame(), assertServerOnly()

### Community 35 - "Community 35"
Cohesion: 0.42
Nodes (10): authHref(), clearError(), fixtureDestination(), providerValue(), requestEmail(), requestPassword(), resendConfirmation(), startOAuth() (+2 more)

### Community 36 - "Community 36"
Cohesion: 0.33
Nodes (5): matchingNames(), normalize(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 37 - "Community 37"
Cohesion: 0.31
Nodes (3): GameCover(), requestLibraryHydration(), StatusButton()

### Community 39 - "Community 39"
Cohesion: 0.47
Nodes (5): copy(), downloadPng(), nativeShare(), trackShare(), trackProductEvent()

### Community 40 - "Community 40"
Cohesion: 0.5
Nodes (5): getMessage(), isLocale(), localizedPath(), resolveLocale(), translate()

### Community 41 - "Community 41"
Cohesion: 0.58
Nodes (7): canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar(), remove(), updateUrl(), upload()

### Community 42 - "Community 42"
Cohesion: 0.36
Nodes (4): GET(), secretsMatch(), hydrateDiscoveryCatalog(), selectDiscoveryBatches()

### Community 43 - "Community 43"
Cohesion: 0.43
Nodes (6): cleanupE2EModerationArtifacts(), createCompletedUser(), localEnvironment(), readAccount(), signInExistingUser(), waitForMagicLink()

### Community 44 - "Community 44"
Cohesion: 0.48
Nodes (5): patchHistory(), subscribe(), useLocationHref(), usePathname(), useSearchParams()

### Community 45 - "Community 45"
Cohesion: 0.67
Nodes (4): listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies()

### Community 46 - "Community 46"
Cohesion: 0.8
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 47 - "Community 47"
Cohesion: 0.5
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

### Community 48 - "Community 48"
Cohesion: 0.6
Nodes (3): hostedEnv(), loadEnvironment(), replaceManagedEnv()

## Knowledge Gaps
- **84 isolated node(s):** `DOMException`, `CompileError`, `RuntimeError`, `Global`, `Instance` (+79 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 34` to `Community 32`, `Community 1`, `Community 2`, `Community 4`, `Community 6`, `Community 9`, `Community 42`, `Community 45`, `Community 16`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 13` to `Community 37`, `Community 6`, `Community 7`, `Community 39`, `Community 41`, `Community 11`, `Community 12`, `Community 17`, `Community 24`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 10` to `Community 33`, `Community 37`, `Community 40`, `Community 12`, `Community 13`, `Community 47`, `Community 15`, `Community 50`, `Community 19`, `Community 52`, `Community 53`, `Community 23`, `Community 24`, `Community 26`?**
  _High betweenness centrality (0.061) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 41 inferred relationships involving `isLocale()` (e.g. with `middleware()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 41 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 34 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 34 INFERRED edges - model-reasoned connections that need verification._