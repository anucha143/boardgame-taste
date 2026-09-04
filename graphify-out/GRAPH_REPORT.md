# Graph Report - Boardgame  (2026-09-04)

## Corpus Check
- 414 files · ~730,777 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1722 nodes · 3546 edges · 89 communities detected
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 418 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `29513aba`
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
- [[_COMMUNITY_Community 73|Community 73]]
- [[_COMMUNITY_Community 74|Community 74]]
- [[_COMMUNITY_Community 75|Community 75]]
- [[_COMMUNITY_Community 76|Community 76]]
- [[_COMMUNITY_Community 77|Community 77]]
- [[_COMMUNITY_Community 78|Community 78]]
- [[_COMMUNITY_Community 79|Community 79]]
- [[_COMMUNITY_Community 80|Community 80]]
- [[_COMMUNITY_Community 81|Community 81]]
- [[_COMMUNITY_Community 82|Community 82]]
- [[_COMMUNITY_Community 83|Community 83]]
- [[_COMMUNITY_Community 84|Community 84]]
- [[_COMMUNITY_Community 85|Community 85]]
- [[_COMMUNITY_Community 86|Community 86]]
- [[_COMMUNITY_Community 88|Community 88]]
- [[_COMMUNITY_Community 89|Community 89]]
- [[_COMMUNITY_Community 90|Community 90]]

## God Nodes (most connected - your core abstractions)
1. `useDemoStore()` - 58 edges
2. `isSameOriginMutation()` - 55 edges
3. `isLocale()` - 49 edges
4. `getMessages()` - 49 edges
5. `assertServerOnly()` - 32 edges
6. `GameCover()` - 30 edges
7. `cn()` - 30 edges
8. `createAdminClient()` - 30 edges
9. `useCatalogGames()` - 29 edges
10. `supabaseRequest()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `accountAdminRequest()` --calls--> `fetch()`  [INFERRED]
  src/modules/account/purge.server.ts → output/releases/avatar-covers-invites-20260903/cover-probe.ts
- `prepareCatalogGameForDirectSave()` --calls--> `fetch()`  [INFERRED]
  src/modules/demo/store.tsx → output/releases/avatar-covers-invites-20260903/cover-probe.ts
- `supabaseRequest()` --calls--> `fetch()`  [INFERRED]
  cloudflare-free-gateway.ts → output/releases/avatar-covers-invites-20260903/cover-probe.ts
- `supabaseUserRequest()` --calls--> `fetch()`  [INFERRED]
  cloudflare-free-gateway.ts → output/releases/avatar-covers-invites-20260903/cover-probe.ts
- `supabasePublicRequest()` --calls--> `fetch()`  [INFERRED]
  cloudflare-free-gateway.ts → output/releases/avatar-covers-invites-20260903/cover-probe.ts

## Communities (182 total, 25 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.02
Nodes (84): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+76 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (43): accountAdminRequest(), listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime() (+35 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (30): matchingNames(), normalize(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch(), adjustPhoto(), canvasToWebp(), choosePreset() (+22 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (45): signOutToLocalizedLanding(), load(), memberDestination(), mfaUrl(), recoveryAuthUrl(), restoreAccount(), retryDeletion(), signInUrl() (+37 more)

### Community 4 - "Community 4"
Cohesion: 0.1
Nodes (36): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+28 more)

### Community 5 - "Community 5"
Cohesion: 0.06
Nodes (27): AccountDirectReadError, loadAccountStateDirect(), loadAccountStateDirectOnce(), runtimeTimeZone(), assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState() (+19 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (33): buildCloudflareStaticClients(), createBuildProvenance(), injectBuildMarker(), normalizeCommitSha(), resolveSourceCommit(), resolveSourceTreeState(), assertBuildMarker(), assertStaticOutputProviderIndependent() (+25 more)

### Community 7 - "Community 7"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 8 - "Community 8"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 9 - "Community 9"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 10 - "Community 10"
Cohesion: 0.1
Nodes (31): base64UrlToBytes(), boundedInteger(), bytesToBase64Url(), bytesToHex(), canonicalProfileUrl(), constantEqual(), decodeCursor(), encodeCursor() (+23 more)

### Community 11 - "Community 11"
Cohesion: 0.12
Nodes (28): cloudflareImageRuntime(), imageStream(), normalizedFormat(), normalizeWebpForImageResponse(), sanitizeAvatarImage(), canonicalProfile(), cardProfile(), downloadProfileSocialArtifact() (+20 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (17): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), BggAttribution() (+9 more)

### Community 13 - "Community 13"
Cohesion: 0.13
Nodes (10): useCatalogGames(), DeletePlayDialog(), ProfileQuickEdit(), ProtectedSessionBoundary(), RecommendationCard(), requestLibraryHydration(), StatusButton(), useDemoStore() (+2 more)

### Community 15 - "Community 15"
Cohesion: 0.16
Nodes (12): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), mapPublicProfileRpc(), proxy(), refreshSupabaseSession(), getProtectedAccess() (+4 more)

### Community 16 - "Community 16"
Cohesion: 0.12
Nodes (15): AppStaticShell(), MemberStaticPlaceholder(), generateMetadata(), HomePage(), isLocale(), generateMetadata(), LibraryPage(), ModerationPage() (+7 more)

### Community 17 - "Community 17"
Cohesion: 0.23
Nodes (25): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+17 more)

### Community 18 - "Community 18"
Cohesion: 0.17
Nodes (9): GameCover(), formatNumber(), StatCard(), getLocaleTag(), getTextDirection(), formatDate(), formatDuration(), formatNumber() (+1 more)

### Community 19 - "Community 19"
Cohesion: 0.14
Nodes (12): boundedInteger(), ConcurrencyGate, defaultSleep(), discardResponse(), normalizedRandom(), parseBaseUrl(), parseRetryAfter(), readResponseText() (+4 more)

### Community 20 - "Community 20"
Cohesion: 0.22
Nodes (26): acceptedSameOriginMutation(), consumeThinRateLimit(), deletePendingOAuthUser(), enqueueCatalogHydration(), enqueueThinHydration(), handleOAuthActivation(), handleOAuthConsent(), handleThinBlocks() (+18 more)

### Community 21 - "Community 21"
Cohesion: 0.14
Nodes (10): POST(), POST(), POST(), response(), isSameOriginMutation(), GET(), moderatorContext(), PATCH() (+2 more)

### Community 22 - "Community 22"
Cohesion: 0.11
Nodes (8): mergeMechanicRanking(), finish(), goToStep(), next(), toggleGame(), update(), onboardingStepKey(), readOnboardingStep()

### Community 23 - "Community 23"
Cohesion: 0.12
Nodes (10): AuthCallbackClient(), OfflineStatus(), Providers(), PublicProfileClient(), SkipLink(), generateMetadata(), generateStaticParams(), LocaleLayout() (+2 more)

### Community 24 - "Community 24"
Cohesion: 0.14
Nodes (10): POST(), request(), isProviderAvailable(), POST(), safeNext(), request(), POST(), safeNext() (+2 more)

### Community 25 - "Community 25"
Cohesion: 0.18
Nodes (13): GET(), POST(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl() (+5 more)

### Community 26 - "Community 26"
Cohesion: 0.28
Nodes (17): activate(), assertActiveCount(), assertLocalDatabase(), cleanupSnapshots(), databaseUrl(), insertSnapshot(), itemsForBase(), itemsForCandidateA() (+9 more)

### Community 27 - "Community 27"
Cohesion: 0.16
Nodes (4): BggFixtureAdapter, normalizeFixtureSearchKey(), BggXmlMapper, BggFixtureNotFoundError

### Community 28 - "Community 28"
Cohesion: 0.18
Nodes (6): GuidelinesPage(), getLegalDocuments(), SourcesPage(), NotFound(), PrivacyPage(), TermsPage()

### Community 29 - "Community 29"
Cohesion: 0.21
Nodes (5): normalizeBggText(), catalogText(), dates(), requireSuccess(), SupabaseCatalogCache

### Community 30 - "Community 30"
Cohesion: 0.19
Nodes (7): fixture(), BggConfigurationError, BggInvalidResponseError, BggMalformedXmlError, BggNetworkError, BggResponseTooLargeError, BggUnsafeXmlError

### Community 31 - "Community 31"
Cohesion: 0.35
Nodes (12): asArray(), attribute(), integerValue(), isObject(), numberValue(), optionalObject(), requiredPositiveInteger(), requireObject() (+4 more)

### Community 32 - "Community 32"
Cohesion: 0.2
Nodes (9): cancelEnrollment(), refreshFactors(), removeFactor(), startEnrollment(), verifyEnrollment(), Boolean(), signOut(), verify() (+1 more)

### Community 33 - "Community 33"
Cohesion: 0.2
Nodes (7): GET(), scheduleDetailHydration(), request(), isCatalogPlaceholderFetchedAt(), CatalogError, getCatalogErrorTelemetry(), GET()

### Community 34 - "Community 34"
Cohesion: 0.17
Nodes (8): AuthCallbackStaticShell(), AuthLayout(), getMfaMessages(), generateMetadata(), MfaPage(), MfaStaticShell(), generateMetadata(), SignUpPage()

### Community 35 - "Community 35"
Cohesion: 0.24
Nodes (16): authenticatedUser(), bearerToken(), byteStream(), ensureSocialArtifact(), handleThinAvatar(), handleThinModerationReports(), handleThinProfileShareCard(), handleThinPublicProfile() (+8 more)

### Community 36 - "Community 36"
Cohesion: 0.17
Nodes (5): GET(), DemoCatalogSource, syntheticTaxonomyId(), toSummary(), getCatalogService()

### Community 37 - "Community 37"
Cohesion: 0.16
Nodes (4): PlayStylePicker(), legacyPlayStyleFor(), normalizeProfilePlayStyles(), projectPublicProfile()

### Community 38 - "Community 38"
Cohesion: 0.3
Nodes (10): checked(), isPermanentConfirmation(), permanentRetryId(), purgeAccount(), sweepAccountStorage(), userPrefix(), DELETE(), GET() (+2 more)

### Community 39 - "Community 39"
Cohesion: 0.18
Nodes (3): CatalogService, load(), write()

### Community 40 - "Community 40"
Cohesion: 0.21
Nodes (7): generateMetadata(), parseBggId(), scheduleDetailHydration(), BggGameNotFoundError, CatalogHydrationRefresh(), GameViewTracker(), useRouter()

### Community 41 - "Community 41"
Cohesion: 0.14
Nodes (8): createFreeGateway(), isDynamicGatewayPath(), createFreeGateway(), isDynamicGatewayPath(), parseDynamicOrigin(), createFreeGateway(), isDynamicGatewayPath(), parseDynamicOrigin()

### Community 42 - "Community 42"
Cohesion: 0.27
Nodes (7): getDemoGame(), deriveTasteSignalWeights(), normalize(), overlapValues(), rangesOverlap(), rankRecommendations(), weightedOverlap()

### Community 43 - "Community 43"
Cohesion: 0.4
Nodes (11): addParticipant(), Boolean(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone() (+3 more)

### Community 44 - "Community 44"
Cohesion: 0.27
Nodes (7): getMessage(), getMessages(), resolveLocale(), translate(), generateMetadata(), SignInPage(), SignInForm()

### Community 45 - "Community 45"
Cohesion: 0.35
Nodes (7): buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview(), toPreview(), GET()

### Community 47 - "Community 47"
Cohesion: 0.18
Nodes (5): check(), fetch(), catalogCoverResponse(), get(), waitForServer()

### Community 48 - "Community 48"
Cohesion: 0.35
Nodes (3): BggProductionAdapter, CatalogInputError, parseCatalogInput()

### Community 50 - "Community 50"
Cohesion: 0.31
Nodes (5): clientKey(), consumeRateLimit(), hashClientKey(), errorResponse(), POST()

### Community 51 - "Community 51"
Cohesion: 0.27
Nodes (6): isOAuthProvider(), issueOAuthConsentTicket(), signature(), signingSecret(), verifyOAuthConsentTicket(), POST()

### Community 52 - "Community 52"
Cohesion: 0.56
Nodes (7): calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand(), isValidBggId(), processCatalogHydrationQueue(), processGameDetailBatch(), settleJob()

### Community 53 - "Community 53"
Cohesion: 0.47
Nodes (5): patchHistory(), subscribe(), useLocationHref(), usePathname(), useSearchParams()

### Community 54 - "Community 54"
Cohesion: 0.42
Nodes (5): callbackUrl(), json(), POST(), safeNext(), request()

### Community 55 - "Community 55"
Cohesion: 0.31
Nodes (3): createReportReference(), secureRandom(), POST()

### Community 57 - "Community 57"
Cohesion: 0.32
Nodes (3): ReportPage(), ReportForm(), ReportPageClient()

### Community 58 - "Community 58"
Cohesion: 0.43
Nodes (6): cleanupE2EModerationArtifacts(), createCompletedUser(), localEnvironment(), readAccount(), signInExistingUser(), waitForMagicLink()

### Community 59 - "Community 59"
Cohesion: 0.43
Nodes (5): accountState(), jsonResponse(), PreferenceSaveHarness(), renderHydratedStore(), StoreHarness()

### Community 60 - "Community 60"
Cohesion: 0.67
Nodes (5): context(), DELETE(), GET(), mutate(), POST()

### Community 61 - "Community 61"
Cohesion: 0.57
Nodes (4): authCallbackUrl(), authStatusCallbackPath(), safeAuthNext(), callbackFailureUrl()

### Community 63 - "Community 63"
Cohesion: 0.47
Nodes (4): clearRetry(), requestGame(), scheduleRetry(), toDisplayGame()

### Community 64 - "Community 64"
Cohesion: 0.47
Nodes (3): getSettingsMessages(), generateMetadata(), SettingsPage()

### Community 65 - "Community 65"
Cohesion: 0.4
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

### Community 66 - "Community 66"
Cohesion: 0.8
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 68 - "Community 68"
Cohesion: 0.6
Nodes (3): hostedEnv(), loadEnvironment(), replaceManagedEnv()

### Community 77 - "Community 77"
Cohesion: 0.5
Nodes (4): cachedGame(), mapDiscoveryRow(), nullableNumber(), taxonomyList()

## Knowledge Gaps
- **126 isolated node(s):** `DOMException`, `CompileError`, `RuntimeError`, `Global`, `Instance` (+121 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **25 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `fetch()` connect `Community 47` to `Community 1`, `Community 66`, `Community 35`, `Community 4`, `Community 3`, `Community 2`, `Community 39`, `Community 5`, `Community 13`, `Community 17`, `Community 20`, `Community 24`, `Community 63`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 44` to `Community 64`, `Community 65`, `Community 34`, `Community 3`, `Community 5`, `Community 37`, `Community 74`, `Community 75`, `Community 12`, `Community 13`, `Community 76`, `Community 16`, `Community 23`, `Community 57`, `Community 28`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 13` to `Community 2`, `Community 3`, `Community 5`, `Community 37`, `Community 43`, `Community 12`, `Community 18`, `Community 22`, `Community 59`?**
  _High betweenness centrality (0.060) - this node is a cross-community bridge._
- **Are the 11 inferred relationships involving `useDemoStore()` (e.g. with `ProfileClient()` and `AccountMenu()`) actually correct?**
  _`useDemoStore()` has 11 INFERRED edges - model-reasoned connections that need verification._
- **Are the 20 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 20 INFERRED edges - model-reasoned connections that need verification._
- **Are the 44 inferred relationships involving `isLocale()` (e.g. with `middleware()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 44 INFERRED edges - model-reasoned connections that need verification._
- **Are the 45 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 45 INFERRED edges - model-reasoned connections that need verification._