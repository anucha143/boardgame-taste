# Graph Report - Boardgame  (2026-09-03)

## Corpus Check
- 401 files · ~727,297 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1705 nodes · 3505 edges · 70 communities detected
- Extraction: 88% EXTRACTED · 12% INFERRED · 0% AMBIGUOUS · INFERRED: 408 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `c1e151e0`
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
- [[_COMMUNITY_Community 60|Community 60]]
- [[_COMMUNITY_Community 61|Community 61]]
- [[_COMMUNITY_Community 62|Community 62]]
- [[_COMMUNITY_Community 63|Community 63]]
- [[_COMMUNITY_Community 64|Community 64]]
- [[_COMMUNITY_Community 65|Community 65]]
- [[_COMMUNITY_Community 66|Community 66]]
- [[_COMMUNITY_Community 67|Community 67]]
- [[_COMMUNITY_Community 69|Community 69]]
- [[_COMMUNITY_Community 70|Community 70]]
- [[_COMMUNITY_Community 71|Community 71]]

## God Nodes (most connected - your core abstractions)
1. `isSameOriginMutation()` - 55 edges
2. `useDemoStore()` - 55 edges
3. `isLocale()` - 49 edges
4. `getMessages()` - 46 edges
5. `assertServerOnly()` - 32 edges
6. `GameCover()` - 30 edges
7. `createAdminClient()` - 30 edges
8. `cn()` - 29 edges
9. `supabaseRequest()` - 28 edges
10. `useCatalogGames()` - 28 edges

## Surprising Connections (you probably didn't know these)
- `accountAdminRequest()` --calls--> `fetch()`  [INFERRED]
  src/modules/account/purge.server.ts → output/releases/avatar-covers-invites-20260903/cover-probe.ts
- `handleThinAccountDeletion()` --calls--> `permanentRetryId()`  [INFERRED]
  cloudflare-free-gateway.ts → src/modules/account/purge.ts
- `handleThinAccountDeletion()` --calls--> `isPermanentConfirmation()`  [INFERRED]
  cloudflare-free-gateway.ts → src/modules/account/purge.ts
- `handleThinAccountDeletion()` --calls--> `purgeAccount()`  [INFERRED]
  cloudflare-free-gateway.ts → src/modules/account/purge.ts
- `inspectUrl()` --calls--> `fetch()`  [INFERRED]
  scripts/inspect-bgg-catalog-dump.mjs → output/releases/avatar-covers-invites-20260903/cover-probe.ts

## Communities (162 total, 20 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (92): check(), fetch(), acceptedSameOriginMutation(), authenticatedUser(), base64UrlToBytes(), bearerToken(), boundedInteger(), bytesToBase64Url() (+84 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (41): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, defaultSleep(), discardResponse(), normalizedRandom() (+33 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (55): getFreshAuthenticatorAssurance(), requiresMfa(), isOAuthProvider(), issueOAuthConsentTicket(), signature(), signingSecret(), verifyOAuthConsentTicket(), authCallbackUrl() (+47 more)

### Community 3 - "Community 3"
Cohesion: 0.02
Nodes (84): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+76 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (36): signOutToLocalizedLanding(), adjustPhoto(), AvatarUploader(), canvasToWebp(), choosePreset(), clearPreview(), handleDrop(), prepareAvatar() (+28 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (36): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+28 more)

### Community 6 - "Community 6"
Cohesion: 0.1
Nodes (36): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+28 more)

### Community 7 - "Community 7"
Cohesion: 0.06
Nodes (24): accountAdminRequest(), normalizeBggText(), listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), catalogText(), getActiveCatalogIndexGame() (+16 more)

### Community 8 - "Community 8"
Cohesion: 0.09
Nodes (33): buildCloudflareStaticClients(), createBuildProvenance(), injectBuildMarker(), normalizeCommitSha(), resolveSourceCommit(), resolveSourceTreeState(), assertBuildMarker(), assertStaticOutputProviderIndependent() (+25 more)

### Community 9 - "Community 9"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 10 - "Community 10"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 11 - "Community 11"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 12 - "Community 12"
Cohesion: 0.09
Nodes (22): AccountDirectReadError, loadAccountStateDirect(), loadAccountStateDirectOnce(), runtimeTimeZone(), assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState() (+14 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (10): useCatalogGames(), DeletePlayDialog(), isActive(), ProtectedSessionBoundary(), RecommendationCard(), requestLibraryHydration(), StatusButton(), useDemoStore() (+2 more)

### Community 14 - "Community 14"
Cohesion: 0.12
Nodes (28): cloudflareImageRuntime(), imageStream(), normalizedFormat(), normalizeWebpForImageResponse(), sanitizeAvatarImage(), canonicalProfile(), cardProfile(), downloadProfileSocialArtifact() (+20 more)

### Community 15 - "Community 15"
Cohesion: 0.13
Nodes (11): BggAttribution(), ComplexityBadge(), GameCover(), formatNumber(), StatCard(), getLocaleTag(), getTextDirection(), formatDate() (+3 more)

### Community 17 - "Community 17"
Cohesion: 0.23
Nodes (25): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+17 more)

### Community 18 - "Community 18"
Cohesion: 0.18
Nodes (14): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), CatalogFreshness() (+6 more)

### Community 19 - "Community 19"
Cohesion: 0.16
Nodes (14): EditPlayPage(), generateMetadata(), getMessage(), getMessages(), isLocale(), resolveLocale(), translate(), generateMetadata() (+6 more)

### Community 20 - "Community 20"
Cohesion: 0.15
Nodes (9): POST(), request(), POST(), safeNext(), request(), authClient(), createClient(), createRouteClient() (+1 more)

### Community 21 - "Community 21"
Cohesion: 0.11
Nodes (8): AuthCallbackClient(), OfflineStatus(), Providers(), SkipLink(), DemoProvider(), generateMetadata(), generateStaticParams(), LocaleLayout()

### Community 22 - "Community 22"
Cohesion: 0.15
Nodes (10): POST(), POST(), POST(), response(), isSameOriginMutation(), GET(), moderatorContext(), PATCH() (+2 more)

### Community 23 - "Community 23"
Cohesion: 0.12
Nodes (9): AppStaticShell(), AuthCallbackStaticShell(), GuidelinesPage(), getLegalDocuments(), SourcesPage(), NotFound(), MfaStaticShell(), PrivacyPage() (+1 more)

### Community 24 - "Community 24"
Cohesion: 0.13
Nodes (11): MemberStaticPlaceholder(), generateMetadata(), HomePage(), generateMetadata(), LibraryPage(), ModerationPage(), generateMetadata(), NewPlayPage() (+3 more)

### Community 25 - "Community 25"
Cohesion: 0.2
Nodes (13): GET(), POST(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl() (+5 more)

### Community 26 - "Community 26"
Cohesion: 0.13
Nodes (9): AuthLayout(), SiteHeader(), isPhase3PresentationEnabled(), generateMetadata(), getMfaMessages(), generateMetadata(), MfaPage(), generateMetadata() (+1 more)

### Community 27 - "Community 27"
Cohesion: 0.13
Nodes (8): Brand(), generateMetadata(), OnboardingPage(), ReportPage(), ReportForm(), ReportPageClient(), generateMetadata(), PublicProfilePage()

### Community 28 - "Community 28"
Cohesion: 0.28
Nodes (17): activate(), assertActiveCount(), assertLocalDatabase(), cleanupSnapshots(), databaseUrl(), insertSnapshot(), itemsForBase(), itemsForCandidateA() (+9 more)

### Community 29 - "Community 29"
Cohesion: 0.15
Nodes (5): hydrateDiscoveryCatalog(), selectDiscoveryBatches(), CatalogService, load(), write()

### Community 30 - "Community 30"
Cohesion: 0.16
Nodes (8): getDemoGame(), projectPublicProfile(), deriveTasteSignalWeights(), normalize(), overlapValues(), rangesOverlap(), rankRecommendations(), weightedOverlap()

### Community 31 - "Community 31"
Cohesion: 0.17
Nodes (5): GET(), DemoCatalogSource, syntheticTaxonomyId(), toSummary(), getCatalogService()

### Community 32 - "Community 32"
Cohesion: 0.28
Nodes (9): checked(), isPermanentConfirmation(), permanentRetryId(), purgeAccount(), sweepAccountStorage(), userPrefix(), DELETE(), GET() (+1 more)

### Community 33 - "Community 33"
Cohesion: 0.23
Nodes (8): matchingNames(), normalize(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch(), refreshOnFocus(), search(), setSearchState()

### Community 34 - "Community 34"
Cohesion: 0.2
Nodes (6): clientKey(), consumeRateLimit(), hashClientKey(), POST(), errorResponse(), POST()

### Community 35 - "Community 35"
Cohesion: 0.21
Nodes (7): generateMetadata(), parseBggId(), scheduleDetailHydration(), BggGameNotFoundError, CatalogHydrationRefresh(), GameViewTracker(), useRouter()

### Community 37 - "Community 37"
Cohesion: 0.35
Nodes (7): buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview(), toPreview(), GET()

### Community 38 - "Community 38"
Cohesion: 0.4
Nodes (11): addParticipant(), Boolean(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone() (+3 more)

### Community 39 - "Community 39"
Cohesion: 0.27
Nodes (5): GET(), scheduleDetailHydration(), request(), getCatalogErrorTelemetry(), GET()

### Community 40 - "Community 40"
Cohesion: 0.21
Nodes (6): PublicProfileClient(), getSettingsMessages(), generateMetadata(), SettingsPage(), shell(), standardPage()

### Community 42 - "Community 42"
Cohesion: 0.31
Nodes (3): createReportReference(), secureRandom(), POST()

### Community 43 - "Community 43"
Cohesion: 0.42
Nodes (5): callbackUrl(), json(), POST(), safeNext(), request()

### Community 44 - "Community 44"
Cohesion: 0.56
Nodes (7): calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand(), isValidBggId(), processCatalogHydrationQueue(), processGameDetailBatch(), settleJob()

### Community 45 - "Community 45"
Cohesion: 0.47
Nodes (5): patchHistory(), subscribe(), useLocationHref(), usePathname(), useSearchParams()

### Community 46 - "Community 46"
Cohesion: 0.43
Nodes (4): isProviderAvailable(), POST(), safeNext(), request()

### Community 48 - "Community 48"
Cohesion: 0.43
Nodes (6): cleanupE2EModerationArtifacts(), createCompletedUser(), localEnvironment(), readAccount(), signInExistingUser(), waitForMagicLink()

### Community 49 - "Community 49"
Cohesion: 0.67
Nodes (5): context(), DELETE(), GET(), mutate(), POST()

### Community 50 - "Community 50"
Cohesion: 0.43
Nodes (5): accountState(), jsonResponse(), PreferenceSaveHarness(), renderHydratedStore(), StoreHarness()

### Community 51 - "Community 51"
Cohesion: 0.4
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

### Community 55 - "Community 55"
Cohesion: 0.6
Nodes (3): hostedEnv(), loadEnvironment(), replaceManagedEnv()

### Community 56 - "Community 56"
Cohesion: 0.8
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

## Knowledge Gaps
- **126 isolated node(s):** `DOMException`, `CompileError`, `RuntimeError`, `Global`, `Instance` (+121 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **20 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `fetch()` connect `Community 0` to `Community 33`, `Community 2`, `Community 4`, `Community 6`, `Community 7`, `Community 13`, `Community 46`, `Community 17`, `Community 56`, `Community 29`?**
  _High betweenness centrality (0.116) - this node is a cross-community bridge._
- **Why does `assertServerOnly()` connect `Community 7` to `Community 1`, `Community 34`, `Community 2`, `Community 5`, `Community 12`, `Community 44`, `Community 14`, `Community 29`?**
  _High betweenness centrality (0.076) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 13` to `Community 2`, `Community 4`, `Community 38`, `Community 7`, `Community 12`, `Community 47`, `Community 15`, `Community 18`, `Community 50`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Are the 20 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 20 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `useDemoStore()` (e.g. with `AccountMenu()` and `AvatarUploader()`) actually correct?**
  _`useDemoStore()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 44 inferred relationships involving `isLocale()` (e.g. with `middleware()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 44 INFERRED edges - model-reasoned connections that need verification._
- **Are the 42 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 42 INFERRED edges - model-reasoned connections that need verification._