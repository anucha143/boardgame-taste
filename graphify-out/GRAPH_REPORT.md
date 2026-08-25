# Graph Report - Boardgame  (2026-08-25)

## Corpus Check
- 279 files · ~540,774 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1271 nodes · 2616 edges · 75 communities detected
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 294 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c8156d0d`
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
- [[_COMMUNITY_Community 66|Community 66]]
- [[_COMMUNITY_Community 67|Community 67]]
- [[_COMMUNITY_Community 68|Community 68]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 71|Community 71]]
- [[_COMMUNITY_Community 72|Community 72]]
- [[_COMMUNITY_Community 73|Community 73]]
- [[_COMMUNITY_Community 74|Community 74]]

## God Nodes (most connected - your core abstractions)
1. `isSameOriginMutation()` - 50 edges
2. `useDemoStore()` - 47 edges
3. `isLocale()` - 46 edges
4. `getMessages()` - 40 edges
5. `assertServerOnly()` - 30 edges
6. `createAdminClient()` - 27 edges
7. `GameCover()` - 26 edges
8. `cn()` - 26 edges
9. `isServerSupabaseConfigured()` - 25 edges
10. `NotFound()` - 24 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `isOAuthProvider()`  [INFERRED]
  src/app/[locale]/auth/callback/route.ts → src/modules/auth/oauth-consent.server.ts
- `middleware()` --calls--> `isLocale()`  [INFERRED]
  src/middleware.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/request-security.ts
- `POST()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/rate-limit.server.ts
- `POST()` --calls--> `isServerSupabaseConfigured()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/supabase/server.ts

## Communities (152 total, 23 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (38): GET(), scheduleDetailHydration(), request(), BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate (+30 more)

### Community 1 - "Community 1"
Cohesion: 0.07
Nodes (36): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+28 more)

### Community 2 - "Community 2"
Cohesion: 0.1
Nodes (36): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+28 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (23): generateMetadata(), parseBggId(), scheduleDetailHydration(), getComplexityBand(), appendText(), boundedInteger(), boundedText(), enumValue() (+15 more)

### Community 4 - "Community 4"
Cohesion: 0.1
Nodes (22): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), normalizeBggText(), numberValue(), optionalObject() (+14 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 7 - "Community 7"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 8 - "Community 8"
Cohesion: 0.15
Nodes (9): useCatalogGames(), DeletePlayDialog(), setBlock(), RecommendationCard(), requestLibraryHydration(), StatusButton(), useDemoStore(), cn() (+1 more)

### Community 9 - "Community 9"
Cohesion: 0.16
Nodes (12): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), mapPublicProfileRpc(), proxy(), refreshSupabaseSession(), getProtectedAccess() (+4 more)

### Community 10 - "Community 10"
Cohesion: 0.11
Nodes (13): isActive(), MotionReveal(), TaxonomyPreferencePicker(), toggle(), clamp(), cn(), getInitials(), cn() (+5 more)

### Community 11 - "Community 11"
Cohesion: 0.23
Nodes (25): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+17 more)

### Community 12 - "Community 12"
Cohesion: 0.15
Nodes (16): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), toCanonicalIsoDateTime() (+8 more)

### Community 13 - "Community 13"
Cohesion: 0.18
Nodes (9): GameCover(), formatNumber(), StatCard(), getLocaleTag(), getTextDirection(), formatDate(), formatDuration(), formatNumber() (+1 more)

### Community 14 - "Community 14"
Cohesion: 0.12
Nodes (15): createFreeGateway(), isDynamicGatewayPath(), parseDynamicOrigin(), rewriteResponseHeaders(), stripBackendCookieDomain(), createFreeGateway(), isDynamicGatewayPath(), parseDynamicOrigin() (+7 more)

### Community 15 - "Community 15"
Cohesion: 0.15
Nodes (8): DELETE(), POST(), POST(), POST(), response(), isSameOriginMutation(), POST(), POST()

### Community 16 - "Community 16"
Cohesion: 0.28
Nodes (17): activate(), assertActiveCount(), assertLocalDatabase(), cleanupSnapshots(), databaseUrl(), insertSnapshot(), itemsForBase(), itemsForCandidateA() (+9 more)

### Community 17 - "Community 17"
Cohesion: 0.14
Nodes (7): Brand(), generateMetadata(), OnboardingPage(), ReportPage(), ReportForm(), generateMetadata(), PublicProfilePage()

### Community 18 - "Community 18"
Cohesion: 0.24
Nodes (12): cloudflareImageRuntime(), imageStream(), normalizedFormat(), normalizeWebpForImageResponse(), sanitizeAvatarImage(), errorResponse(), GET(), imageDataUrl() (+4 more)

### Community 19 - "Community 19"
Cohesion: 0.18
Nodes (6): GuidelinesPage(), getLegalDocuments(), SourcesPage(), NotFound(), PrivacyPage(), TermsPage()

### Community 20 - "Community 20"
Cohesion: 0.17
Nodes (10): getMessages(), generateMetadata(), LibraryPage(), generateMetadata(), NewPlayPage(), generateMetadata(), RecommendationsPage(), generateMetadata() (+2 more)

### Community 21 - "Community 21"
Cohesion: 0.18
Nodes (8): getDemoGame(), projectPublicProfile(), deriveTasteSignalWeights(), normalize(), overlapValues(), rangesOverlap(), rankRecommendations(), weightedOverlap()

### Community 22 - "Community 22"
Cohesion: 0.18
Nodes (7): OfflineStatus(), Providers(), SkipLink(), DemoProvider(), generateMetadata(), generateStaticParams(), LocaleLayout()

### Community 23 - "Community 23"
Cohesion: 0.22
Nodes (10): copy(), downloadPng(), nativeShare(), trackShare(), trackProductEvent(), finish(), goToStep(), next() (+2 more)

### Community 24 - "Community 24"
Cohesion: 0.28
Nodes (11): avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), GET(), GET() (+3 more)

### Community 25 - "Community 25"
Cohesion: 0.29
Nodes (13): authCallbackUrl(), safeAuthNext(), authHref(), callbackUrl(), clearError(), fixtureDestination(), providerValue(), requestEmail() (+5 more)

### Community 26 - "Community 26"
Cohesion: 0.19
Nodes (6): POST(), request(), POST(), safeNext(), request(), createRouteClient()

### Community 27 - "Community 27"
Cohesion: 0.22
Nodes (9): cancelEnrollment(), refreshFactors(), removeFactor(), startEnrollment(), verifyEnrollment(), Boolean(), signOut(), verify() (+1 more)

### Community 28 - "Community 28"
Cohesion: 0.27
Nodes (11): buildCloudflareStaticClients(), filesUnder(), injectStaticClient(), optionalSupabaseOrigin(), packageCloudflareStaticShell(), redirects(), relocateStaticAssets(), routeOutputPath() (+3 more)

### Community 29 - "Community 29"
Cohesion: 0.19
Nodes (5): GET(), DemoCatalogSource, syntheticTaxonomyId(), toSummary(), getCatalogService()

### Community 30 - "Community 30"
Cohesion: 0.4
Nodes (11): addParticipant(), Boolean(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone() (+3 more)

### Community 31 - "Community 31"
Cohesion: 0.31
Nodes (7): generateMetadata(), HomePage(), getMessage(), isLocale(), localizedPath(), resolveLocale(), translate()

### Community 34 - "Community 34"
Cohesion: 0.35
Nodes (7): buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview(), toPreview(), GET()

### Community 35 - "Community 35"
Cohesion: 0.2
Nodes (6): ModerationPage(), generateMetadata(), PlaysPage(), generateMetadata(), ProfilePage(), requireProtectedPage()

### Community 36 - "Community 36"
Cohesion: 0.23
Nodes (5): AuthLayout(), generateMetadata(), MfaPage(), generateMetadata(), SignUpPage()

### Community 37 - "Community 37"
Cohesion: 0.33
Nodes (5): matchingNames(), normalize(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 39 - "Community 39"
Cohesion: 0.27
Nodes (6): isOAuthProvider(), issueOAuthConsentTicket(), signature(), signingSecret(), verifyOAuthConsentTicket(), POST()

### Community 40 - "Community 40"
Cohesion: 0.58
Nodes (7): canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar(), remove(), updateUrl(), upload()

### Community 41 - "Community 41"
Cohesion: 0.47
Nodes (5): patchHistory(), subscribe(), useLocationHref(), usePathname(), useSearchParams()

### Community 42 - "Community 42"
Cohesion: 0.42
Nodes (5): callbackUrl(), json(), POST(), safeNext(), request()

### Community 43 - "Community 43"
Cohesion: 0.31
Nodes (3): createReportReference(), secureRandom(), POST()

### Community 44 - "Community 44"
Cohesion: 0.36
Nodes (4): GET(), secretsMatch(), hydrateDiscoveryCatalog(), selectDiscoveryBatches()

### Community 45 - "Community 45"
Cohesion: 0.43
Nodes (4): isProviderAvailable(), POST(), safeNext(), request()

### Community 46 - "Community 46"
Cohesion: 0.43
Nodes (6): cleanupE2EModerationArtifacts(), createCompletedUser(), localEnvironment(), readAccount(), signInExistingUser(), waitForMagicLink()

### Community 47 - "Community 47"
Cohesion: 0.67
Nodes (5): context(), DELETE(), GET(), mutate(), POST()

### Community 48 - "Community 48"
Cohesion: 0.4
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

### Community 49 - "Community 49"
Cohesion: 0.53
Nodes (4): accountState(), jsonResponse(), renderHydratedStore(), StoreHarness()

### Community 50 - "Community 50"
Cohesion: 0.67
Nodes (4): listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies()

### Community 51 - "Community 51"
Cohesion: 0.8
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 53 - "Community 53"
Cohesion: 0.6
Nodes (3): hostedEnv(), loadEnvironment(), replaceManagedEnv()

### Community 54 - "Community 54"
Cohesion: 0.8
Nodes (3): clientKey(), consumeRateLimit(), hashClientKey()

### Community 55 - "Community 55"
Cohesion: 0.8
Nodes (3): GET(), moderatorContext(), PATCH()

## Knowledge Gaps
- **42 isolated node(s):** `DOMException`, `CompileError`, `RuntimeError`, `Global`, `Instance` (+37 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **23 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 0` to `Community 1`, `Community 4`, `Community 39`, `Community 9`, `Community 12`, `Community 44`, `Community 50`, `Community 54`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 8` to `Community 3`, `Community 40`, `Community 10`, `Community 12`, `Community 13`, `Community 49`, `Community 23`, `Community 30`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Why does `isLocale()` connect `Community 31` to `Community 3`, `Community 36`, `Community 35`, `Community 9`, `Community 48`, `Community 17`, `Community 19`, `Community 20`, `Community 22`, `Community 58`, `Community 59`, `Community 60`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Are the 17 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 17 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 41 inferred relationships involving `isLocale()` (e.g. with `middleware()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 41 INFERRED edges - model-reasoned connections that need verification._
- **Are the 36 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 36 INFERRED edges - model-reasoned connections that need verification._