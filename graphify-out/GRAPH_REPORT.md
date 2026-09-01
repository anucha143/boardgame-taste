# Graph Report - Boardgame  (2026-09-01)

## Corpus Check
- 356 files · ~643,552 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1591 nodes · 3286 edges · 78 communities detected
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 355 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a0cec038`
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
- [[_COMMUNITY_Community 68|Community 68]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 71|Community 71]]
- [[_COMMUNITY_Community 72|Community 72]]
- [[_COMMUNITY_Community 73|Community 73]]
- [[_COMMUNITY_Community 74|Community 74]]
- [[_COMMUNITY_Community 75|Community 75]]
- [[_COMMUNITY_Community 77|Community 77]]
- [[_COMMUNITY_Community 78|Community 78]]
- [[_COMMUNITY_Community 79|Community 79]]

## God Nodes (most connected - your core abstractions)
1. `isSameOriginMutation()` - 54 edges
2. `useDemoStore()` - 54 edges
3. `isLocale()` - 49 edges
4. `getMessages()` - 46 edges
5. `assertServerOnly()` - 31 edges
6. `GameCover()` - 30 edges
7. `createAdminClient()` - 30 edges
8. `cn()` - 29 edges
9. `NotFound()` - 27 edges
10. `useCatalogGames()` - 26 edges

## Surprising Connections (you probably didn't know these)
- `PreferenceSaveHarness()` --calls--> `useDemoStore()`  [INFERRED]
  src/modules/demo/store.test.tsx → src/modules/demo/store.tsx
- `middleware()` --calls--> `isLocale()`  [INFERRED]
  src/middleware.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/request-security.ts
- `POST()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/rate-limit.server.ts
- `POST()` --calls--> `isServerSupabaseConfigured()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/supabase/server.ts

## Communities (163 total, 20 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (85): acceptedSameOriginMutation(), authenticatedUser(), base64UrlToBytes(), bearerToken(), boundedInteger(), bytesToBase64Url(), bytesToHex(), byteStream() (+77 more)

### Community 1 - "Community 1"
Cohesion: 0.02
Nodes (84): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+76 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (36): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+28 more)

### Community 3 - "Community 3"
Cohesion: 0.1
Nodes (36): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+28 more)

### Community 4 - "Community 4"
Cohesion: 0.09
Nodes (33): buildCloudflareStaticClients(), createBuildProvenance(), injectBuildMarker(), normalizeCommitSha(), resolveSourceCommit(), resolveSourceTreeState(), assertBuildMarker(), assertStaticOutputProviderIndependent() (+25 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (28): signOutToLocalizedLanding(), canvasToWebp(), choosePreset(), clearPreview(), handleDrop(), prepareAvatar(), remove(), updateUrl() (+20 more)

### Community 6 - "Community 6"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 7 - "Community 7"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 8 - "Community 8"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 9 - "Community 9"
Cohesion: 0.09
Nodes (21): AccountDirectReadError, loadAccountStateDirect(), loadAccountStateDirectOnce(), assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame() (+13 more)

### Community 10 - "Community 10"
Cohesion: 0.12
Nodes (28): cloudflareImageRuntime(), imageStream(), normalizedFormat(), normalizeWebpForImageResponse(), sanitizeAvatarImage(), canonicalProfile(), cardProfile(), downloadProfileSocialArtifact() (+20 more)

### Community 11 - "Community 11"
Cohesion: 0.12
Nodes (19): getDemoGame(), addParticipant(), Boolean(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit() (+11 more)

### Community 12 - "Community 12"
Cohesion: 0.13
Nodes (9): useCatalogGames(), DeletePlayDialog(), setBlock(), RecommendationCard(), requestLibraryHydration(), StatusButton(), useDemoStore(), cn() (+1 more)

### Community 13 - "Community 13"
Cohesion: 0.09
Nodes (12): Brand(), PublicProfileClient(), SiteHeader(), generateMetadata(), OnboardingPage(), ReportPage(), ReportForm(), ReportPageClient() (+4 more)

### Community 14 - "Community 14"
Cohesion: 0.13
Nodes (14): DELETE(), context(), DELETE(), GET(), mutate(), POST(), POST(), POST() (+6 more)

### Community 15 - "Community 15"
Cohesion: 0.16
Nodes (10): GameCover(), MotionReveal(), formatNumber(), StatCard(), getLocaleTag(), getTextDirection(), formatDate(), formatDuration() (+2 more)

### Community 16 - "Community 16"
Cohesion: 0.1
Nodes (9): generateMetadata(), parseBggId(), scheduleDetailHydration(), getComplexityBand(), CatalogFreshness(), CatalogHydrationRefresh(), ComplexityBadge(), GameViewTracker() (+1 more)

### Community 17 - "Community 17"
Cohesion: 0.23
Nodes (25): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+17 more)

### Community 18 - "Community 18"
Cohesion: 0.18
Nodes (11): getFreshAuthenticatorAssurance(), requiresMfa(), mapPublicProfileRpc(), proxy(), refreshSupabaseSession(), getAuthenticatedUser(), getProtectedAccess(), redirectPath() (+3 more)

### Community 19 - "Community 19"
Cohesion: 0.13
Nodes (10): normalizeBggText(), listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), getActiveCatalogIndexGame(), assertServerOnly(), dates() (+2 more)

### Community 20 - "Community 20"
Cohesion: 0.2
Nodes (14): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), BggAttribution() (+6 more)

### Community 21 - "Community 21"
Cohesion: 0.12
Nodes (7): OfflineStatus(), Providers(), SkipLink(), DemoProvider(), generateMetadata(), generateStaticParams(), LocaleLayout()

### Community 22 - "Community 22"
Cohesion: 0.14
Nodes (12): isOAuthProvider(), issueOAuthConsentTicket(), signature(), signingSecret(), verifyOAuthConsentTicket(), GET(), safeDestination(), context() (+4 more)

### Community 23 - "Community 23"
Cohesion: 0.15
Nodes (6): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, BggFixtureNotFoundError, CatalogInputError, parseCatalogInput()

### Community 24 - "Community 24"
Cohesion: 0.16
Nodes (11): boundedInteger(), ConcurrencyGate, defaultSleep(), discardResponse(), normalizedRandom(), parseBaseUrl(), parseRetryAfter(), readResponseText() (+3 more)

### Community 25 - "Community 25"
Cohesion: 0.13
Nodes (11): MemberStaticPlaceholder(), generateMetadata(), HomePage(), ModerationPage(), generateMetadata(), PlaysPage(), generateMetadata(), ProfilePage() (+3 more)

### Community 26 - "Community 26"
Cohesion: 0.21
Nodes (15): authCallbackUrl(), safeAuthNext(), AuthCallbackClient(), callbackFailureUrl(), authHref(), callbackUrl(), clearError(), fixtureDestination() (+7 more)

### Community 27 - "Community 27"
Cohesion: 0.12
Nodes (6): isActive(), ProtectedSessionBoundary(), toggle(), clamp(), cn(), getInitials()

### Community 28 - "Community 28"
Cohesion: 0.16
Nodes (7): AppStaticShell(), GuidelinesPage(), getLegalDocuments(), SourcesPage(), NotFound(), PrivacyPage(), TermsPage()

### Community 29 - "Community 29"
Cohesion: 0.28
Nodes (17): activate(), assertActiveCount(), assertLocalDatabase(), cleanupSnapshots(), databaseUrl(), insertSnapshot(), itemsForBase(), itemsForCandidateA() (+9 more)

### Community 30 - "Community 30"
Cohesion: 0.16
Nodes (7): fixture(), BggConfigurationError, BggMalformedXmlError, BggNetworkError, BggResponseTooLargeError, BggUnsafeXmlError, CatalogError

### Community 31 - "Community 31"
Cohesion: 0.29
Nodes (13): asArray(), attribute(), integerValue(), isObject(), numberValue(), optionalObject(), requiredPositiveInteger(), requireObject() (+5 more)

### Community 32 - "Community 32"
Cohesion: 0.15
Nodes (8): TaxonomyPreferencePicker(), mergeMechanicRanking(), goToStep(), next(), toggleGame(), update(), onboardingStepKey(), readOnboardingStep()

### Community 33 - "Community 33"
Cohesion: 0.17
Nodes (10): EditPlayPage(), generateMetadata(), getMessages(), generateMetadata(), LibraryPage(), generateMetadata(), NewPlayPage(), generateMetadata() (+2 more)

### Community 34 - "Community 34"
Cohesion: 0.2
Nodes (9): cancelEnrollment(), refreshFactors(), removeFactor(), startEnrollment(), verifyEnrollment(), Boolean(), signOut(), verify() (+1 more)

### Community 35 - "Community 35"
Cohesion: 0.27
Nodes (9): getCatalogErrorTelemetry(), buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview(), toPreview(), GET() (+1 more)

### Community 36 - "Community 36"
Cohesion: 0.16
Nodes (7): AuthCallbackStaticShell(), AuthLayout(), isPhase3PresentationEnabled(), generateMetadata(), MfaStaticShell(), generateMetadata(), SignUpPage()

### Community 37 - "Community 37"
Cohesion: 0.27
Nodes (10): avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), GET(), GET() (+2 more)

### Community 38 - "Community 38"
Cohesion: 0.17
Nodes (5): GET(), DemoCatalogSource, syntheticTaxonomyId(), toSummary(), getCatalogService()

### Community 39 - "Community 39"
Cohesion: 0.2
Nodes (3): CatalogService, load(), write()

### Community 40 - "Community 40"
Cohesion: 0.31
Nodes (7): getMessage(), isLocale(), localizedPath(), resolveLocale(), translate(), generateMetadata(), MfaPage()

### Community 41 - "Community 41"
Cohesion: 0.23
Nodes (6): POST(), response(), clientKey(), consumeRateLimit(), hashClientKey(), POST()

### Community 43 - "Community 43"
Cohesion: 0.33
Nodes (5): matchingNames(), normalize(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 45 - "Community 45"
Cohesion: 0.47
Nodes (5): patchHistory(), subscribe(), useLocationHref(), usePathname(), useSearchParams()

### Community 46 - "Community 46"
Cohesion: 0.31
Nodes (3): createReportReference(), secureRandom(), POST()

### Community 47 - "Community 47"
Cohesion: 0.42
Nodes (5): callbackUrl(), json(), POST(), safeNext(), request()

### Community 48 - "Community 48"
Cohesion: 0.33
Nodes (4): GET(), scheduleDetailHydration(), request(), BggGameNotFoundError

### Community 49 - "Community 49"
Cohesion: 0.56
Nodes (7): calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand(), isValidBggId(), processCatalogHydrationQueue(), processGameDetailBatch(), settleJob()

### Community 51 - "Community 51"
Cohesion: 0.43
Nodes (4): isProviderAvailable(), POST(), safeNext(), request()

### Community 53 - "Community 53"
Cohesion: 0.36
Nodes (4): GET(), secretsMatch(), hydrateDiscoveryCatalog(), selectDiscoveryBatches()

### Community 54 - "Community 54"
Cohesion: 0.43
Nodes (6): cleanupE2EModerationArtifacts(), createCompletedUser(), localEnvironment(), readAccount(), signInExistingUser(), waitForMagicLink()

### Community 55 - "Community 55"
Cohesion: 0.43
Nodes (3): POST(), safeNext(), request()

### Community 56 - "Community 56"
Cohesion: 0.43
Nodes (5): accountState(), jsonResponse(), PreferenceSaveHarness(), renderHydratedStore(), StoreHarness()

### Community 57 - "Community 57"
Cohesion: 0.4
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

### Community 58 - "Community 58"
Cohesion: 0.47
Nodes (3): BggRateLimitedError, adminWithJobs(), job()

### Community 59 - "Community 59"
Cohesion: 0.47
Nodes (4): clearRetry(), requestGame(), scheduleRetry(), toDisplayGame()

### Community 60 - "Community 60"
Cohesion: 0.8
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 61 - "Community 61"
Cohesion: 0.6
Nodes (3): hostedEnv(), loadEnvironment(), replaceManagedEnv()

## Knowledge Gaps
- **126 isolated node(s):** `DOMException`, `CompileError`, `RuntimeError`, `Global`, `Instance` (+121 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 19` to `Community 2`, `Community 41`, `Community 9`, `Community 10`, `Community 49`, `Community 18`, `Community 53`, `Community 22`, `Community 24`, `Community 30`?**
  _High betweenness centrality (0.077) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 33` to `Community 32`, `Community 65`, `Community 36`, `Community 40`, `Community 12`, `Community 13`, `Community 16`, `Community 50`, `Community 20`, `Community 21`, `Community 57`, `Community 26`, `Community 28`, `Community 25`?**
  _High betweenness centrality (0.058) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 12` to `Community 32`, `Community 5`, `Community 9`, `Community 11`, `Community 15`, `Community 50`, `Community 20`, `Community 56`, `Community 27`?**
  _High betweenness centrality (0.052) - this node is a cross-community bridge._
- **Are the 19 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 19 INFERRED edges - model-reasoned connections that need verification._
- **Are the 8 inferred relationships involving `useDemoStore()` (e.g. with `AccountMenu()` and `DeletePlayDialog()`) actually correct?**
  _`useDemoStore()` has 8 INFERRED edges - model-reasoned connections that need verification._
- **Are the 44 inferred relationships involving `isLocale()` (e.g. with `middleware()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 44 INFERRED edges - model-reasoned connections that need verification._
- **Are the 42 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 42 INFERRED edges - model-reasoned connections that need verification._