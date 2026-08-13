# Graph Report - Boardgame  (2026-08-14)

## Corpus Check
- 298 files · ~432,827 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 917 nodes · 1653 edges · 50 communities detected
- Extraction: 80% EXTRACTED · 20% INFERRED · 0% AMBIGUOUS · INFERRED: 333 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `07591999`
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
- [[_COMMUNITY_Community 46|Community 46]]
- [[_COMMUNITY_Community 47|Community 47]]
- [[_COMMUNITY_Community 48|Community 48]]
- [[_COMMUNITY_Community 49|Community 49]]
- [[_COMMUNITY_Community 52|Community 52]]

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 50 edges
2. `getMessages()` - 39 edges
3. `isSameOriginMutation()` - 32 edges
4. `useDemoStore()` - 29 edges
5. `createAdminClient()` - 28 edges
6. `NotFound()` - 24 edges
7. `consumeRateLimit()` - 20 edges
8. `buildPublicMetadata()` - 20 edges
9. `getAuthenticatedUser()` - 19 edges
10. `assertServerOnly()` - 18 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `getActiveCatalogIndexGame()`  [INFERRED]
  src/app/api/catalog/games/[bggId]/route.ts → src/modules/catalog/index-item.server.ts
- `POST()` --calls--> `createBinaryBlob()`  [INFERRED]
  src/app/api/me/avatar/route.ts → src/lib/binary-upload.server.ts
- `refreshSupabaseSession()` --calls--> `Boolean()`  [INFERRED]
  src/proxy.ts → src/app/[locale]/plays/new/play-form.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts
- `robots()` --calls--> `getSiteUrl()`  [INFERRED]
  src/app/robots.ts → src/lib/seo.ts

## Communities (104 total, 9 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.06
Nodes (35): GET(), secretsMatch(), GET(), scheduleDetailHydration(), GET(), listIndexedGames(), mapIndexedGame(), nullableNumber() (+27 more)

### Community 1 - "Community 1"
Cohesion: 0.08
Nodes (33): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), isTransientBatchError(), makeRowWriter(), normalizeCatalogName() (+25 more)

### Community 2 - "Community 2"
Cohesion: 0.07
Nodes (26): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+18 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (19): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), normalizeBggText(), numberValue(), optionalObject() (+11 more)

### Community 4 - "Community 4"
Cohesion: 0.06
Nodes (7): MemoryCatalogCache, DemoCatalogSource, toSummary(), createSearchCacheKey(), CatalogService, SingleFlight, write()

### Community 5 - "Community 5"
Cohesion: 0.11
Nodes (11): GET(), POST(), isProviderAvailable(), POST(), safeNext(), POST(), safeNext(), POST() (+3 more)

### Community 6 - "Community 6"
Cohesion: 0.17
Nodes (19): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), GET() (+11 more)

### Community 7 - "Community 7"
Cohesion: 0.12
Nodes (18): EditPlayPage(), generateMetadata(), getMessages(), generateMetadata(), LibraryPage(), NotFound(), generateMetadata(), ModerationPage() (+10 more)

### Community 8 - "Community 8"
Cohesion: 0.18
Nodes (24): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+16 more)

### Community 9 - "Community 9"
Cohesion: 0.11
Nodes (12): robots(), sitemap(), OfflineStatus(), Providers(), SkipLink(), DemoProvider(), GET(), getSiteUrl() (+4 more)

### Community 10 - "Community 10"
Cohesion: 0.13
Nodes (16): AuthLayout(), generateMetadata(), HomePage(), getMessage(), isLocale(), resolveLocale(), translate(), generateMetadata() (+8 more)

### Community 11 - "Community 11"
Cohesion: 0.12
Nodes (7): AccountMenu(), Brand(), CurrentUserAvatar(), GameCover(), MotionReveal(), cn(), getInitials()

### Community 12 - "Community 12"
Cohesion: 0.17
Nodes (8): useCatalogGames(), DeletePlayDialog(), RecommendationCard(), requestLibraryHydration(), StatusButton(), StoreHarness(), useDemoStore(), usePersonalizedRecommendations()

### Community 13 - "Community 13"
Cohesion: 0.19
Nodes (17): canvasToWebp(), chooseFile(), choosePreset(), clearEditor(), clearPreview(), cropAvatar(), handleCropPointerMove(), handleDrop() (+9 more)

### Community 14 - "Community 14"
Cohesion: 0.14
Nodes (14): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), parseAccountState() (+6 more)

### Community 15 - "Community 15"
Cohesion: 0.18
Nodes (10): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment() (+2 more)

### Community 16 - "Community 16"
Cohesion: 0.16
Nodes (8): CatalogFreshness(), StatCard(), getLocaleTag(), formatDate(), formatDuration(), formatNumber(), formatRelativeDate(), calculatePlayStatistics()

### Community 17 - "Community 17"
Cohesion: 0.16
Nodes (11): generateMetadata(), parseBggId(), generateMetadata(), OwnedCollectionPage(), CatalogHydrationRefresh(), GameViewTracker(), JsonLd(), absoluteUrl() (+3 more)

### Community 18 - "Community 18"
Cohesion: 0.18
Nodes (10): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), clearFilters() (+2 more)

### Community 19 - "Community 19"
Cohesion: 0.13
Nodes (5): insertSnapshot(), runSerializedRace(), sleep(), sourceSha(), waitForAdvisoryWait()

### Community 20 - "Community 20"
Cohesion: 0.13
Nodes (8): setBlock(), localizedPath(), signOut(), verify(), deleteAccount(), signOut(), authHref(), createClient()

### Community 21 - "Community 21"
Cohesion: 0.13
Nodes (7): BggAcceptedPendingError, BggGameNotFoundError, BggHttpError, BggNetworkError, BggResponseTooLargeError, BggTimeoutError, CatalogInputError

### Community 22 - "Community 22"
Cohesion: 0.24
Nodes (8): evaluateLogLines(), percentile(), assertSafeTarget(), percentile(), requestJson(), run(), startLocalServer(), waitForServer()

### Community 23 - "Community 23"
Cohesion: 0.23
Nodes (9): generateMetadata(), GuidelinesPage(), getLegalDocuments(), generateMetadata(), SourcesPage(), generateMetadata(), PrivacyPage(), generateMetadata() (+1 more)

### Community 24 - "Community 24"
Cohesion: 0.16
Nodes (5): getDemoGame(), projectPublicProfile(), deriveTasteSignalWeights(), normalize(), rankRecommendations()

### Community 25 - "Community 25"
Cohesion: 0.32
Nodes (8): clearError(), fixtureDestination(), providerValue(), requestEmail(), requestPassword(), startOAuth(), submit(), validateEmailAndConsent()

### Community 26 - "Community 26"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 28 - "Community 28"
Cohesion: 0.22
Nodes (3): BggFixtureAdapter, normalizeFixtureSearchKey(), BggFixtureNotFoundError

### Community 29 - "Community 29"
Cohesion: 0.27
Nodes (6): boundedInteger(), discardResponse(), normalizedRandom(), parseBaseUrl(), parseRetryAfter(), readResponseText()

### Community 30 - "Community 30"
Cohesion: 0.2
Nodes (4): BggConfigurationError, getActiveCatalogIndexGame(), assertServerOnly(), createBinaryBlob()

### Community 31 - "Community 31"
Cohesion: 0.31
Nodes (6): POST(), response(), clientKey(), consumeRateLimit(), hashClientKey(), Boolean()

### Community 32 - "Community 32"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 33 - "Community 33"
Cohesion: 0.25
Nodes (3): finish(), goToStep(), next()

### Community 35 - "Community 35"
Cohesion: 0.46
Nodes (6): calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand(), processCatalogHydrationQueue(), processGameDetailBatch(), settleJob()

### Community 37 - "Community 37"
Cohesion: 0.43
Nodes (4): callbackUrl(), json(), POST(), safeNext()

### Community 38 - "Community 38"
Cohesion: 0.33
Nodes (3): buildProfileShareDescription(), generateMetadata(), PublicProfilePage()

### Community 39 - "Community 39"
Cohesion: 0.57
Nodes (5): copy(), downloadPng(), nativeShare(), trackShare(), trackProductEvent()

### Community 41 - "Community 41"
Cohesion: 0.43
Nodes (4): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 43 - "Community 43"
Cohesion: 0.6
Nodes (5): context(), DELETE(), GET(), mutate(), POST()

### Community 47 - "Community 47"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

### Community 48 - "Community 48"
Cohesion: 0.67
Nodes (3): DiscoverPage(), generateMetadata(), safeTaxonomy()

## Knowledge Gaps
- **1 isolated node(s):** `DumpInspectionError`
  These have ≤1 connection - possible missing edges or undocumented components.
- **9 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 30` to `Community 0`, `Community 2`, `Community 35`, `Community 3`, `Community 5`, `Community 14`, `Community 29`, `Community 31`?**
  _High betweenness centrality (0.131) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 7` to `Community 40`, `Community 9`, `Community 10`, `Community 11`, `Community 12`, `Community 48`, `Community 17`, `Community 49`, `Community 16`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 12` to `Community 33`, `Community 39`, `Community 11`, `Community 13`, `Community 14`, `Community 16`, `Community 20`, `Community 24`, `Community 26`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **Are the 47 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 47 INFERRED edges - model-reasoned connections that need verification._
- **Are the 37 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 37 INFERRED edges - model-reasoned connections that need verification._
- **Are the 16 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `useDemoStore()` (e.g. with `AccountMenu()` and `DeletePlayDialog()`) actually correct?**
  _`useDemoStore()` has 6 INFERRED edges - model-reasoned connections that need verification._