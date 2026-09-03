# Graph Report - Boardgame  (2026-09-03)

## Corpus Check
- 398 files · ~726,952 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 1701 nodes · 3479 edges · 74 communities detected
- Extraction: 89% EXTRACTED · 11% INFERRED · 0% AMBIGUOUS · INFERRED: 384 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `096bff11`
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

## God Nodes (most connected - your core abstractions)
1. `isSameOriginMutation()` - 55 edges
2. `useDemoStore()` - 55 edges
3. `isLocale()` - 49 edges
4. `getMessages()` - 46 edges
5. `assertServerOnly()` - 32 edges
6. `GameCover()` - 30 edges
7. `createAdminClient()` - 30 edges
8. `cn()` - 29 edges
9. `useCatalogGames()` - 28 edges
10. `supabaseRequest()` - 27 edges

## Surprising Connections (you probably didn't know these)
- `handleThinCatalogCover()` --calls--> `catalogCoverResponse()`  [INFERRED]
  cloudflare-free-gateway.ts → src/modules/catalog/cover-image.ts
- `handleThinAccountDeletion()` --calls--> `permanentRetryId()`  [INFERRED]
  cloudflare-free-gateway.ts → src/modules/account/purge.ts
- `handleThinAccountDeletion()` --calls--> `isPermanentConfirmation()`  [INFERRED]
  cloudflare-free-gateway.ts → src/modules/account/purge.ts
- `handleThinAccountDeletion()` --calls--> `purgeAccount()`  [INFERRED]
  cloudflare-free-gateway.ts → src/modules/account/purge.ts
- `GET()` --calls--> `isOAuthProvider()`  [INFERRED]
  src/app/[locale]/auth/callback/route.ts → src/modules/auth/oauth-consent.server.ts

## Communities (167 total, 21 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (95): checked(), isPermanentConfirmation(), permanentRetryId(), purgeAccount(), sweepAccountStorage(), userPrefix(), DELETE(), GET() (+87 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (41): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, defaultSleep(), discardResponse(), normalizedRandom() (+33 more)

### Community 2 - "Community 2"
Cohesion: 0.02
Nodes (84): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+76 more)

### Community 3 - "Community 3"
Cohesion: 0.05
Nodes (56): signOutToLocalizedLanding(), load(), memberDestination(), mfaUrl(), recoveryAuthUrl(), restoreAccount(), retryDeletion(), signInUrl() (+48 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (36): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+28 more)

### Community 5 - "Community 5"
Cohesion: 0.1
Nodes (36): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+28 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (33): buildCloudflareStaticClients(), createBuildProvenance(), injectBuildMarker(), normalizeCommitSha(), resolveSourceCommit(), resolveSourceTreeState(), assertBuildMarker(), assertStaticOutputProviderIndependent() (+25 more)

### Community 7 - "Community 7"
Cohesion: 0.07
Nodes (20): isOAuthProvider(), issueOAuthConsentTicket(), signature(), signingSecret(), verifyOAuthConsentTicket(), normalizeBggText(), listIndexedGames(), mapIndexedGame() (+12 more)

### Community 8 - "Community 8"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 9 - "Community 9"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 10 - "Community 10"
Cohesion: 0.05
Nodes (42): AbortController, Blob, ByteLengthQueuingStrategy, CloseEvent, CompileError, CompressionStream, CountQueuingStrategy, CustomEvent (+34 more)

### Community 11 - "Community 11"
Cohesion: 0.09
Nodes (22): AccountDirectReadError, loadAccountStateDirect(), loadAccountStateDirectOnce(), runtimeTimeZone(), assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState() (+14 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (28): cloudflareImageRuntime(), imageStream(), normalizedFormat(), normalizeWebpForImageResponse(), sanitizeAvatarImage(), canonicalProfile(), cardProfile(), downloadProfileSocialArtifact() (+20 more)

### Community 13 - "Community 13"
Cohesion: 0.12
Nodes (11): getComplexityBand(), ComplexityBadge(), GameCover(), formatNumber(), StatusButton(), getLocaleTag(), getTextDirection(), formatDate() (+3 more)

### Community 15 - "Community 15"
Cohesion: 0.16
Nodes (12): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), mapPublicProfileRpc(), proxy(), refreshSupabaseSession(), getProtectedAccess() (+4 more)

### Community 16 - "Community 16"
Cohesion: 0.16
Nodes (15): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), BggAttribution() (+7 more)

### Community 17 - "Community 17"
Cohesion: 0.15
Nodes (8): useCatalogGames(), DeletePlayDialog(), ProtectedSessionBoundary(), RecommendationCard(), StatCard(), useDemoStore(), cn(), usePersonalizedRecommendations()

### Community 18 - "Community 18"
Cohesion: 0.13
Nodes (13): context(), DELETE(), GET(), mutate(), POST(), POST(), POST(), isSameOriginMutation() (+5 more)

### Community 19 - "Community 19"
Cohesion: 0.23
Nodes (25): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+17 more)

### Community 20 - "Community 20"
Cohesion: 0.09
Nodes (9): TaxonomyPreferencePicker(), toggle(), mergeMechanicRanking(), goToStep(), next(), toggleGame(), update(), onboardingStepKey() (+1 more)

### Community 21 - "Community 21"
Cohesion: 0.11
Nodes (13): AppStaticShell(), MemberStaticPlaceholder(), generateMetadata(), LibraryPage(), NotFound(), ModerationPage(), generateMetadata(), NewPlayPage() (+5 more)

### Community 22 - "Community 22"
Cohesion: 0.11
Nodes (9): Brand(), SiteHeader(), generateMetadata(), OnboardingPage(), ReportPage(), ReportForm(), ReportPageClient(), generateMetadata() (+1 more)

### Community 23 - "Community 23"
Cohesion: 0.11
Nodes (10): AuthCallbackClient(), OfflineStatus(), Providers(), PublicProfileClient(), SkipLink(), generateMetadata(), generateStaticParams(), LocaleLayout() (+2 more)

### Community 24 - "Community 24"
Cohesion: 0.14
Nodes (10): POST(), request(), isProviderAvailable(), POST(), safeNext(), request(), POST(), safeNext() (+2 more)

### Community 25 - "Community 25"
Cohesion: 0.12
Nodes (10): AuthCallbackStaticShell(), AuthLayout(), isPhase3PresentationEnabled(), generateMetadata(), getMfaMessages(), generateMetadata(), MfaPage(), MfaStaticShell() (+2 more)

### Community 26 - "Community 26"
Cohesion: 0.2
Nodes (13): GET(), POST(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl() (+5 more)

### Community 27 - "Community 27"
Cohesion: 0.14
Nodes (6): isActive(), MotionReveal(), requestLibraryHydration(), clamp(), cn(), getInitials()

### Community 28 - "Community 28"
Cohesion: 0.28
Nodes (17): activate(), assertActiveCount(), assertLocalDatabase(), cleanupSnapshots(), databaseUrl(), insertSnapshot(), itemsForBase(), itemsForCandidateA() (+9 more)

### Community 29 - "Community 29"
Cohesion: 0.15
Nodes (5): hydrateDiscoveryCatalog(), selectDiscoveryBatches(), CatalogService, load(), write()

### Community 30 - "Community 30"
Cohesion: 0.16
Nodes (8): POST(), response(), clientKey(), consumeRateLimit(), hashClientKey(), POST(), errorResponse(), POST()

### Community 31 - "Community 31"
Cohesion: 0.2
Nodes (9): cancelEnrollment(), refreshFactors(), removeFactor(), startEnrollment(), verifyEnrollment(), Boolean(), signOut(), verify() (+1 more)

### Community 32 - "Community 32"
Cohesion: 0.27
Nodes (9): getCatalogErrorTelemetry(), buildPreviewResult(), normalize(), rankSearchResults(), relevanceScore(), toHotPreview(), toPreview(), GET() (+1 more)

### Community 33 - "Community 33"
Cohesion: 0.17
Nodes (5): GET(), DemoCatalogSource, syntheticTaxonomyId(), toSummary(), getCatalogService()

### Community 34 - "Community 34"
Cohesion: 0.17
Nodes (7): AvatarUploader(), DemoProvider(), accountState(), jsonResponse(), PreferenceSaveHarness(), renderHydratedStore(), StoreHarness()

### Community 35 - "Community 35"
Cohesion: 0.21
Nodes (5): GuidelinesPage(), getLegalDocuments(), SourcesPage(), PrivacyPage(), TermsPage()

### Community 36 - "Community 36"
Cohesion: 0.22
Nodes (8): EditPlayPage(), generateMetadata(), getMessages(), generateMetadata(), PlaysPage(), generateMetadata(), SignInPage(), SignInForm()

### Community 37 - "Community 37"
Cohesion: 0.4
Nodes (11): addParticipant(), Boolean(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone() (+3 more)

### Community 39 - "Community 39"
Cohesion: 0.22
Nodes (5): GET(), scheduleDetailHydration(), request(), catalogCoverResponse(), BggGameNotFoundError

### Community 40 - "Community 40"
Cohesion: 0.32
Nodes (6): deriveTasteSignalWeights(), normalize(), overlapValues(), rangesOverlap(), rankRecommendations(), weightedOverlap()

### Community 41 - "Community 41"
Cohesion: 0.3
Nodes (6): generateMetadata(), HomePage(), getMessage(), isLocale(), resolveLocale(), translate()

### Community 43 - "Community 43"
Cohesion: 0.27
Nodes (5): generateMetadata(), parseBggId(), scheduleDetailHydration(), CatalogHydrationRefresh(), GameViewTracker()

### Community 44 - "Community 44"
Cohesion: 0.4
Nodes (6): patchHistory(), subscribe(), useLocationHref(), usePathname(), useRouter(), useSearchParams()

### Community 46 - "Community 46"
Cohesion: 0.38
Nodes (5): matchingNames(), normalize(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 47 - "Community 47"
Cohesion: 0.31
Nodes (3): createReportReference(), secureRandom(), POST()

### Community 48 - "Community 48"
Cohesion: 0.42
Nodes (5): callbackUrl(), json(), POST(), safeNext(), request()

### Community 49 - "Community 49"
Cohesion: 0.56
Nodes (7): calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand(), isValidBggId(), processCatalogHydrationQueue(), processGameDetailBatch(), settleJob()

### Community 51 - "Community 51"
Cohesion: 0.43
Nodes (6): cleanupE2EModerationArtifacts(), createCompletedUser(), localEnvironment(), readAccount(), signInExistingUser(), waitForMagicLink()

### Community 52 - "Community 52"
Cohesion: 0.57
Nodes (4): authCallbackUrl(), authStatusCallbackPath(), safeAuthNext(), callbackFailureUrl()

### Community 53 - "Community 53"
Cohesion: 0.47
Nodes (3): getSettingsMessages(), generateMetadata(), SettingsPage()

### Community 54 - "Community 54"
Cohesion: 0.4
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

### Community 56 - "Community 56"
Cohesion: 0.8
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 59 - "Community 59"
Cohesion: 0.6
Nodes (3): refreshOnFocus(), search(), setSearchState()

### Community 60 - "Community 60"
Cohesion: 0.6
Nodes (3): hostedEnv(), loadEnvironment(), replaceManagedEnv()

## Knowledge Gaps
- **126 isolated node(s):** `DOMException`, `CompileError`, `RuntimeError`, `Global`, `Instance` (+121 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **21 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `getMessages()` connect `Community 36` to `Community 41`, `Community 13`, `Community 16`, `Community 17`, `Community 50`, `Community 20`, `Community 21`, `Community 54`, `Community 23`, `Community 22`, `Community 25`, `Community 53`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Why does `assertServerOnly()` connect `Community 7` to `Community 1`, `Community 4`, `Community 11`, `Community 12`, `Community 15`, `Community 49`, `Community 29`, `Community 30`?**
  _High betweenness centrality (0.059) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 17` to `Community 34`, `Community 3`, `Community 37`, `Community 40`, `Community 42`, `Community 11`, `Community 13`, `Community 16`, `Community 50`, `Community 20`, `Community 27`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Are the 20 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 20 INFERRED edges - model-reasoned connections that need verification._
- **Are the 9 inferred relationships involving `useDemoStore()` (e.g. with `AccountMenu()` and `AvatarUploader()`) actually correct?**
  _`useDemoStore()` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 44 inferred relationships involving `isLocale()` (e.g. with `middleware()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 44 INFERRED edges - model-reasoned connections that need verification._
- **Are the 42 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 42 INFERRED edges - model-reasoned connections that need verification._