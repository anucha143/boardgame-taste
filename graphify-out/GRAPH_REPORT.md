# Graph Report - boardgametaste-cloudflare  (2026-08-20)

## Corpus Check
- 256 files · ~245,458 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1062 nodes · 2190 edges · 49 communities detected
- Extraction: 87% EXTRACTED · 13% INFERRED · 0% AMBIGUOUS · INFERRED: 285 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fd8b0081`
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
- [[_COMMUNITY_Community 43|Community 43]]
- [[_COMMUNITY_Community 44|Community 44]]
- [[_COMMUNITY_Community 45|Community 45]]
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]

## God Nodes (most connected - your core abstractions)
1. `isSameOriginMutation()` - 47 edges
2. `isLocale()` - 46 edges
3. `useDemoStore()` - 43 edges
4. `getMessages()` - 38 edges
5. `assertServerOnly()` - 29 edges
6. `GameCover()` - 26 edges
7. `createAdminClient()` - 26 edges
8. `cn()` - 25 edges
9. `NotFound()` - 24 edges
10. `useCatalogGames()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `deleteAccount()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/settings/settings-client.tsx → src/i18n/index.ts
- `signOut()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/settings/settings-client.tsx → src/i18n/index.ts
- `middleware()` --calls--> `isLocale()`  [INFERRED]
  src/middleware.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/request-security.ts
- `POST()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/rate-limit.server.ts

## Communities (123 total, 14 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (41): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, defaultSleep(), discardResponse(), normalizedRandom() (+33 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (32): generateMetadata(), parseBggId(), scheduleDetailHydration(), getComplexityBand(), requestGame(), toDisplayGame(), useCatalogGames(), BggAttribution() (+24 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (30): matchingNames(), normalize(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch(), canvasToWebp(), clearPreview(), handleDrop() (+22 more)

### Community 3 - "Community 3"
Cohesion: 0.1
Nodes (36): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+28 more)

### Community 4 - "Community 4"
Cohesion: 0.08
Nodes (33): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+25 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 6 - "Community 6"
Cohesion: 0.1
Nodes (14): GET(), secretsMatch(), normalizeBggText(), listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), hydrateDiscoveryCatalog() (+6 more)

### Community 7 - "Community 7"
Cohesion: 0.12
Nodes (21): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), toCanonicalIsoDateTime() (+13 more)

### Community 8 - "Community 8"
Cohesion: 0.13
Nodes (22): EditPlayPage(), generateMetadata(), generateMetadata(), HomePage(), getMessages(), isLocale(), generateMetadata(), LibraryPage() (+14 more)

### Community 9 - "Community 9"
Cohesion: 0.13
Nodes (19): getDemoGame(), addParticipant(), Boolean(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit() (+11 more)

### Community 10 - "Community 10"
Cohesion: 0.23
Nodes (25): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+17 more)

### Community 11 - "Community 11"
Cohesion: 0.13
Nodes (11): DELETE(), POST(), POST(), POST(), response(), isSameOriginMutation(), GET(), moderatorContext() (+3 more)

### Community 12 - "Community 12"
Cohesion: 0.18
Nodes (9): getFreshAuthenticatorAssurance(), requiresMfa(), mapPublicProfileRpc(), proxy(), refreshSupabaseSession(), getProtectedAccess(), redirectPath(), createClient() (+1 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (9): AuthLayout(), Brand(), generateMetadata(), MfaPage(), ReportPage(), ReportForm(), generateMetadata(), SignInPage() (+1 more)

### Community 14 - "Community 14"
Cohesion: 0.22
Nodes (13): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), applySavedLayout() (+5 more)

### Community 15 - "Community 15"
Cohesion: 0.16
Nodes (6): GET(), safeDestination(), POST(), POST(), safeNext(), createRouteClient()

### Community 16 - "Community 16"
Cohesion: 0.21
Nodes (13): avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), GET(), GET() (+5 more)

### Community 17 - "Community 17"
Cohesion: 0.22
Nodes (17): activate(), assertActiveCount(), assertLocalDatabase(), cleanupSnapshots(), databaseUrl(), insertSnapshot(), itemsForBase(), itemsForCandidateA() (+9 more)

### Community 18 - "Community 18"
Cohesion: 0.18
Nodes (6): GuidelinesPage(), getLegalDocuments(), SourcesPage(), NotFound(), PrivacyPage(), TermsPage()

### Community 19 - "Community 19"
Cohesion: 0.22
Nodes (10): cloudflareImageRuntime(), imageStream(), normalizedFormat(), normalizeWebpForImageResponse(), sanitizeAvatarImage(), errorResponse(), GET(), imageDataUrl() (+2 more)

### Community 20 - "Community 20"
Cohesion: 0.24
Nodes (9): cancelEnrollment(), refreshFactors(), removeFactor(), startEnrollment(), verifyEnrollment(), Boolean(), signOut(), verify() (+1 more)

### Community 21 - "Community 21"
Cohesion: 0.19
Nodes (5): GET(), DemoCatalogSource, syntheticTaxonomyId(), toSummary(), getCatalogService()

### Community 22 - "Community 22"
Cohesion: 0.2
Nodes (6): OfflineStatus(), Providers(), SkipLink(), generateMetadata(), generateStaticParams(), LocaleLayout()

### Community 23 - "Community 23"
Cohesion: 0.35
Nodes (7): buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview(), toPreview(), GET()

### Community 26 - "Community 26"
Cohesion: 0.27
Nodes (5): GET(), scheduleDetailHydration(), BggGameNotFoundError, getCatalogErrorTelemetry(), GET()

### Community 27 - "Community 27"
Cohesion: 0.42
Nodes (10): authHref(), clearError(), fixtureDestination(), providerValue(), requestEmail(), requestPassword(), resendConfirmation(), startOAuth() (+2 more)

### Community 28 - "Community 28"
Cohesion: 0.29
Nodes (5): GET(), requestIdFrom(), clientKey(), consumeRateLimit(), hashClientKey()

### Community 30 - "Community 30"
Cohesion: 0.31
Nodes (3): createReportReference(), secureRandom(), POST()

### Community 31 - "Community 31"
Cohesion: 0.56
Nodes (7): calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand(), isValidBggId(), processCatalogHydrationQueue(), processGameDetailBatch(), settleJob()

### Community 32 - "Community 32"
Cohesion: 0.46
Nodes (4): getMessage(), localizedPath(), resolveLocale(), translate()

### Community 33 - "Community 33"
Cohesion: 0.46
Nodes (4): callbackUrl(), json(), POST(), safeNext()

### Community 34 - "Community 34"
Cohesion: 0.48
Nodes (3): isProviderAvailable(), POST(), safeNext()

### Community 35 - "Community 35"
Cohesion: 0.67
Nodes (5): context(), DELETE(), GET(), mutate(), POST()

### Community 37 - "Community 37"
Cohesion: 0.8
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 38 - "Community 38"
Cohesion: 0.5
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

## Knowledge Gaps
- **42 isolated node(s):** `DOMException`, `CompileError`, `RuntimeError`, `Global`, `Instance` (+37 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 6` to `Community 0`, `Community 4`, `Community 7`, `Community 12`, `Community 28`, `Community 31`?**
  _High betweenness centrality (0.119) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 1` to `Community 9`, `Community 2`, `Community 7`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 8` to `Community 32`, `Community 1`, `Community 2`, `Community 38`, `Community 40`, `Community 13`, `Community 18`, `Community 22`?**
  _High betweenness centrality (0.084) - this node is a cross-community bridge._
- **Are the 16 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 41 inferred relationships involving `isLocale()` (e.g. with `middleware()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 41 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 34 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 34 INFERRED edges - model-reasoned connections that need verification._