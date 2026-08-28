# Graph Report - Boardgame  (2026-08-28)

## Corpus Check
- 317 files · ~569,680 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1502 nodes · 3123 edges · 72 communities detected
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 338 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `de989e5f`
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
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 71|Community 71]]
- [[_COMMUNITY_Community 72|Community 72]]

## God Nodes (most connected - your core abstractions)
1. `isSameOriginMutation()` - 54 edges
2. `isLocale()` - 49 edges
3. `useDemoStore()` - 48 edges
4. `getMessages()` - 45 edges
5. `assertServerOnly()` - 31 edges
6. `createAdminClient()` - 30 edges
7. `NotFound()` - 27 edges
8. `GameCover()` - 27 edges
9. `cn()` - 26 edges
10. `supabaseRequest()` - 25 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `isOAuthProvider()`  [INFERRED]
  src/app/[locale]/auth/callback/route.ts → src/modules/auth/oauth-consent.server.ts
- `PreferenceSaveHarness()` --calls--> `useDemoStore()`  [INFERRED]
  src/modules/demo/store.test.tsx → src/modules/demo/store.tsx
- `middleware()` --calls--> `isLocale()`  [INFERRED]
  src/middleware.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/request-security.ts
- `POST()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/rate-limit.server.ts

## Communities (152 total, 17 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (41): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, defaultSleep(), discardResponse(), normalizedRandom() (+33 more)

### Community 1 - "Community 1"
Cohesion: 0.06
Nodes (85): acceptedSameOriginMutation(), authenticatedUser(), base64UrlToBytes(), bearerToken(), boundedInteger(), bytesToBase64Url(), bytesToHex(), byteStream() (+77 more)

### Community 2 - "Community 2"
Cohesion: 0.02
Nodes (84): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+76 more)

### Community 3 - "Community 3"
Cohesion: 0.07
Nodes (36): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+28 more)

### Community 4 - "Community 4"
Cohesion: 0.1
Nodes (36): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+28 more)

### Community 5 - "Community 5"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 7 - "Community 7"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 8 - "Community 8"
Cohesion: 0.09
Nodes (21): AccountDirectReadError, loadAccountStateDirect(), loadAccountStateDirectOnce(), assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame() (+13 more)

### Community 9 - "Community 9"
Cohesion: 0.12
Nodes (28): cloudflareImageRuntime(), imageStream(), normalizedFormat(), normalizeWebpForImageResponse(), sanitizeAvatarImage(), canonicalProfile(), cardProfile(), downloadProfileSocialArtifact() (+20 more)

### Community 10 - "Community 10"
Cohesion: 0.11
Nodes (17): AppStaticShell(), MemberStaticPlaceholder(), EditPlayPage(), generateMetadata(), generateMetadata(), HomePage(), isLocale(), generateMetadata() (+9 more)

### Community 11 - "Community 11"
Cohesion: 0.11
Nodes (15): isOAuthProvider(), issueOAuthConsentTicket(), signature(), signingSecret(), verifyOAuthConsentTicket(), normalizeBggText(), listIndexedGames(), mapIndexedGame() (+7 more)

### Community 12 - "Community 12"
Cohesion: 0.11
Nodes (12): DELETE(), POST(), POST(), POST(), response(), isSameOriginMutation(), POST(), GET() (+4 more)

### Community 13 - "Community 13"
Cohesion: 0.13
Nodes (19): getDemoGame(), addParticipant(), Boolean(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit() (+11 more)

### Community 14 - "Community 14"
Cohesion: 0.18
Nodes (13): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), mapPublicProfileRpc(), proxy(), refreshSupabaseSession(), getAuthenticatedUser() (+5 more)

### Community 15 - "Community 15"
Cohesion: 0.17
Nodes (15): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), BggAttribution() (+7 more)

### Community 16 - "Community 16"
Cohesion: 0.23
Nodes (25): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+17 more)

### Community 17 - "Community 17"
Cohesion: 0.15
Nodes (17): canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar(), remove(), updateUrl(), upload(), unblock() (+9 more)

### Community 18 - "Community 18"
Cohesion: 0.12
Nodes (10): OfflineStatus(), Providers(), PublicProfileClient(), SkipLink(), DemoProvider(), generateMetadata(), generateStaticParams(), LocaleLayout() (+2 more)

### Community 19 - "Community 19"
Cohesion: 0.11
Nodes (5): createSearchCacheKey(), CatalogService, SingleFlight, load(), write()

### Community 20 - "Community 20"
Cohesion: 0.13
Nodes (6): getComplexityBand(), ComplexityBadge(), GameViewTracker(), requestLibraryHydration(), StatusButton(), formatNumber()

### Community 21 - "Community 21"
Cohesion: 0.22
Nodes (6): useCatalogGames(), setBlock(), RecommendationCard(), useDemoStore(), cn(), usePersonalizedRecommendations()

### Community 22 - "Community 22"
Cohesion: 0.21
Nodes (15): authCallbackUrl(), safeAuthNext(), AuthCallbackClient(), callbackFailureUrl(), authHref(), callbackUrl(), clearError(), fixtureDestination() (+7 more)

### Community 23 - "Community 23"
Cohesion: 0.12
Nodes (10): AuthCallbackStaticShell(), AuthLayout(), generateMetadata(), MfaPage(), MfaStaticShell(), generateMetadata(), SignInPage(), SignInForm() (+2 more)

### Community 24 - "Community 24"
Cohesion: 0.13
Nodes (8): Brand(), generateMetadata(), OnboardingPage(), ReportPage(), ReportForm(), ReportPageClient(), generateMetadata(), PublicProfilePage()

### Community 25 - "Community 25"
Cohesion: 0.19
Nodes (8): CatalogFreshness(), GameCover(), formatNumber(), getLocaleTag(), getTextDirection(), formatDate(), formatDuration(), formatRelativeDate()

### Community 26 - "Community 26"
Cohesion: 0.28
Nodes (17): activate(), assertActiveCount(), assertLocalDatabase(), cleanupSnapshots(), databaseUrl(), insertSnapshot(), itemsForBase(), itemsForCandidateA() (+9 more)

### Community 27 - "Community 27"
Cohesion: 0.24
Nodes (13): buildCloudflareStaticClients(), filesUnder(), injectStaticClient(), optionalSupabaseOrigin(), packageCloudflareStaticShell(), redirects(), relocateStaticAssets(), routeOutputPath() (+5 more)

### Community 28 - "Community 28"
Cohesion: 0.16
Nodes (6): POST(), request(), POST(), safeNext(), request(), createRouteClient()

### Community 29 - "Community 29"
Cohesion: 0.18
Nodes (6): GuidelinesPage(), getLegalDocuments(), SourcesPage(), NotFound(), PrivacyPage(), TermsPage()

### Community 30 - "Community 30"
Cohesion: 0.2
Nodes (9): cancelEnrollment(), refreshFactors(), removeFactor(), startEnrollment(), verifyEnrollment(), Boolean(), signOut(), verify() (+1 more)

### Community 31 - "Community 31"
Cohesion: 0.27
Nodes (9): getCatalogErrorTelemetry(), buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview(), toPreview(), GET() (+1 more)

### Community 32 - "Community 32"
Cohesion: 0.27
Nodes (10): avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), GET(), GET() (+2 more)

### Community 33 - "Community 33"
Cohesion: 0.19
Nodes (5): isActive(), MotionReveal(), clamp(), cn(), getInitials()

### Community 34 - "Community 34"
Cohesion: 0.19
Nodes (5): GET(), DemoCatalogSource, syntheticTaxonomyId(), toSummary(), getCatalogService()

### Community 35 - "Community 35"
Cohesion: 0.29
Nodes (7): getMessage(), getMessages(), localizedPath(), resolveLocale(), translate(), generateMetadata(), SettingsPage()

### Community 36 - "Community 36"
Cohesion: 0.18
Nodes (3): DeletePlayDialog(), StatCard(), calculatePlayStatistics()

### Community 38 - "Community 38"
Cohesion: 0.24
Nodes (6): TaxonomyPreferencePicker(), toggle(), goToStep(), next(), toggleGame(), update()

### Community 39 - "Community 39"
Cohesion: 0.33
Nodes (5): matchingNames(), normalize(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 40 - "Community 40"
Cohesion: 0.31
Nodes (5): clientKey(), consumeRateLimit(), hashClientKey(), errorResponse(), POST()

### Community 41 - "Community 41"
Cohesion: 0.38
Nodes (8): blobToBase64(), cn(), deleteAccount(), downloadJson(), exportData(), save(), signOut(), update()

### Community 42 - "Community 42"
Cohesion: 0.42
Nodes (5): callbackUrl(), json(), POST(), safeNext(), request()

### Community 43 - "Community 43"
Cohesion: 0.31
Nodes (3): createReportReference(), secureRandom(), POST()

### Community 44 - "Community 44"
Cohesion: 0.33
Nodes (4): GET(), scheduleDetailHydration(), request(), BggGameNotFoundError

### Community 45 - "Community 45"
Cohesion: 0.33
Nodes (5): generateMetadata(), parseBggId(), scheduleDetailHydration(), CatalogHydrationRefresh(), useRouter()

### Community 46 - "Community 46"
Cohesion: 0.56
Nodes (7): calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand(), isValidBggId(), processCatalogHydrationQueue(), processGameDetailBatch(), settleJob()

### Community 47 - "Community 47"
Cohesion: 0.47
Nodes (5): patchHistory(), subscribe(), useLocationHref(), usePathname(), useSearchParams()

### Community 48 - "Community 48"
Cohesion: 0.43
Nodes (4): isProviderAvailable(), POST(), safeNext(), request()

### Community 49 - "Community 49"
Cohesion: 0.36
Nodes (4): GET(), secretsMatch(), hydrateDiscoveryCatalog(), selectDiscoveryBatches()

### Community 50 - "Community 50"
Cohesion: 0.43
Nodes (6): cleanupE2EModerationArtifacts(), createCompletedUser(), localEnvironment(), readAccount(), signInExistingUser(), waitForMagicLink()

### Community 51 - "Community 51"
Cohesion: 0.67
Nodes (5): context(), DELETE(), GET(), mutate(), POST()

### Community 52 - "Community 52"
Cohesion: 0.43
Nodes (5): accountState(), jsonResponse(), PreferenceSaveHarness(), renderHydratedStore(), StoreHarness()

### Community 53 - "Community 53"
Cohesion: 0.4
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

### Community 54 - "Community 54"
Cohesion: 0.8
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 55 - "Community 55"
Cohesion: 0.6
Nodes (3): hostedEnv(), loadEnvironment(), replaceManagedEnv()

## Knowledge Gaps
- **126 isolated node(s):** `DOMException`, `CompileError`, `RuntimeError`, `Global`, `Instance` (+121 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `useDemoStore()` connect `Community 21` to `Community 33`, `Community 36`, `Community 38`, `Community 8`, `Community 41`, `Community 13`, `Community 15`, `Community 17`, `Community 20`, `Community 52`?**
  _High betweenness centrality (0.073) - this node is a cross-community bridge._
- **Why does `assertServerOnly()` connect `Community 11` to `Community 0`, `Community 3`, `Community 40`, `Community 8`, `Community 9`, `Community 46`, `Community 14`, `Community 49`?**
  _High betweenness centrality (0.072) - this node is a cross-community bridge._
- **Why does `BggGameNotFoundError` connect `Community 44` to `Community 0`, `Community 34`, `Community 45`, `Community 46`?**
  _High betweenness centrality (0.051) - this node is a cross-community bridge._
- **Are the 19 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 19 INFERRED edges - model-reasoned connections that need verification._
- **Are the 44 inferred relationships involving `isLocale()` (e.g. with `middleware()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 44 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Are the 41 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 41 INFERRED edges - model-reasoned connections that need verification._