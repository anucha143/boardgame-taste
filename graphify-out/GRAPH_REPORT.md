# Graph Report - Boardgame  (2026-08-14)

## Corpus Check
- 306 files · ~435,449 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 935 nodes · 1684 edges · 40 communities detected
- Extraction: 80% EXTRACTED · 20% INFERRED · 0% AMBIGUOUS · INFERRED: 340 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fc43d2a3`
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
- [[_COMMUNITY_Community 38|Community 38]]
- [[_COMMUNITY_Community 39|Community 39]]
- [[_COMMUNITY_Community 41|Community 41]]

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 50 edges
2. `getMessages()` - 39 edges
3. `isSameOriginMutation()` - 32 edges
4. `createAdminClient()` - 30 edges
5. `useDemoStore()` - 29 edges
6. `NotFound()` - 24 edges
7. `consumeRateLimit()` - 20 edges
8. `buildPublicMetadata()` - 20 edges
9. `getAuthenticatedUser()` - 19 edges
10. `assertServerOnly()` - 19 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `getActiveCatalogIndexGame()`  [INFERRED]
  src/app/api/catalog/games/[bggId]/route.ts → src/modules/catalog/index-item.server.ts
- `POST()` --calls--> `createBinaryBlob()`  [INFERRED]
  src/app/api/me/avatar/route.ts → src/lib/binary-upload.server.ts
- `StoreHarness()` --calls--> `useDemoStore()`  [INFERRED]
  src/modules/demo/store.test.tsx → src/modules/demo/store.tsx
- `refreshSupabaseSession()` --calls--> `Boolean()`  [INFERRED]
  src/proxy.ts → src/app/[locale]/plays/new/play-form.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts

## Communities (96 total, 6 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (50): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), loadActiveProfile(), POST(), signedAvatarUrl() (+42 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (23): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+15 more)

### Community 2 - "Community 2"
Cohesion: 0.05
Nodes (27): setBlock(), copy(), downloadPng(), nativeShare(), trackShare(), TaxonomyPreferencePicker(), localizedPath(), trackProductEvent() (+19 more)

### Community 3 - "Community 3"
Cohesion: 0.08
Nodes (33): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), isTransientBatchError(), makeRowWriter(), normalizeCatalogName() (+25 more)

### Community 4 - "Community 4"
Cohesion: 0.05
Nodes (14): MemoryCatalogCache, DemoCatalogSource, toSummary(), BggGameNotFoundError, calculateHydrationRetryAt(), enqueueCatalogDetailHydration(), fulfillCatalogHydrationDemand(), processCatalogHydrationQueue() (+6 more)

### Community 5 - "Community 5"
Cohesion: 0.07
Nodes (26): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+18 more)

### Community 6 - "Community 6"
Cohesion: 0.09
Nodes (19): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), normalizeBggText(), numberValue(), optionalObject() (+11 more)

### Community 7 - "Community 7"
Cohesion: 0.11
Nodes (21): GET(), scheduleDetailHydration(), getCatalogDiscoveryRepository(), CatalogError, getCatalogErrorTelemetry(), getCatalogFeatureSetting(), isCatalogFeatureEnabled(), resolveCatalogFeatureSetting() (+13 more)

### Community 8 - "Community 8"
Cohesion: 0.12
Nodes (15): getFreshAuthenticatorAssurance(), requiresMfa(), isOAuthProvider(), issueOAuthConsentTicket(), signature(), signingSecret(), verifyOAuthConsentTicket(), GET() (+7 more)

### Community 9 - "Community 9"
Cohesion: 0.12
Nodes (18): EditPlayPage(), generateMetadata(), getMessages(), generateMetadata(), LibraryPage(), NotFound(), generateMetadata(), ModerationPage() (+10 more)

### Community 10 - "Community 10"
Cohesion: 0.18
Nodes (24): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+16 more)

### Community 11 - "Community 11"
Cohesion: 0.13
Nodes (15): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), parseAccountState() (+7 more)

### Community 12 - "Community 12"
Cohesion: 0.11
Nodes (14): purgeAccountIdentity(), GET(), secretsMatch(), listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), hydrateDiscoveryCatalog() (+6 more)

### Community 13 - "Community 13"
Cohesion: 0.19
Nodes (17): canvasToWebp(), chooseFile(), choosePreset(), clearEditor(), clearPreview(), cropAvatar(), handleCropPointerMove(), handleDrop() (+9 more)

### Community 14 - "Community 14"
Cohesion: 0.16
Nodes (12): generateMetadata(), parseBggId(), CatalogHydrationRefresh(), GameViewTracker(), JsonLd(), DiscoverPage(), generateMetadata(), safeTaxonomy() (+4 more)

### Community 15 - "Community 15"
Cohesion: 0.12
Nodes (4): BggAttribution(), GameCover(), getDemoGame(), projectPublicProfile()

### Community 16 - "Community 16"
Cohesion: 0.15
Nodes (6): AccountMenu(), Brand(), CurrentUserAvatar(), MotionReveal(), cn(), getInitials()

### Community 17 - "Community 17"
Cohesion: 0.18
Nodes (10): appendText(), boundedInteger(), boundedText(), enumValue(), parseCatalogDiscoveryUrlState(), toCatalogDiscoveryRequestSearchParams(), toCatalogDiscoveryUrlSearchParams(), clearFilters() (+2 more)

### Community 18 - "Community 18"
Cohesion: 0.13
Nodes (5): insertSnapshot(), runSerializedRace(), sleep(), sourceSha(), waitForAdvisoryWait()

### Community 19 - "Community 19"
Cohesion: 0.27
Nodes (6): useCatalogGames(), DeletePlayDialog(), RecommendationCard(), StatCard(), useDemoStore(), usePersonalizedRecommendations()

### Community 20 - "Community 20"
Cohesion: 0.19
Nodes (10): generateMetadata(), OwnedCollectionPage(), generateMetadata(), HomePage(), getMessage(), isLocale(), resolveLocale(), translate() (+2 more)

### Community 21 - "Community 21"
Cohesion: 0.24
Nodes (8): evaluateLogLines(), percentile(), assertSafeTarget(), percentile(), requestJson(), run(), startLocalServer(), waitForServer()

### Community 22 - "Community 22"
Cohesion: 0.22
Nodes (6): robots(), sitemap(), GET(), getSiteUrl(), GET(), GET()

### Community 23 - "Community 23"
Cohesion: 0.23
Nodes (9): generateMetadata(), GuidelinesPage(), getLegalDocuments(), generateMetadata(), SourcesPage(), generateMetadata(), PrivacyPage(), generateMetadata() (+1 more)

### Community 24 - "Community 24"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 25 - "Community 25"
Cohesion: 0.27
Nodes (5): CatalogFreshness(), getLocaleTag(), formatDate(), formatDuration(), formatRelativeDate()

### Community 26 - "Community 26"
Cohesion: 0.18
Nodes (8): AuthLayout(), generateMetadata(), MfaPage(), generateMetadata(), SignInPage(), SignInForm(), generateMetadata(), SignUpPage()

### Community 27 - "Community 27"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 28 - "Community 28"
Cohesion: 0.32
Nodes (3): deriveTasteSignalWeights(), normalize(), rankRecommendations()

### Community 29 - "Community 29"
Cohesion: 0.25
Nodes (4): OfflineStatus(), SkipLink(), generateMetadata(), LocaleLayout()

### Community 30 - "Community 30"
Cohesion: 0.39
Nodes (4): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 32 - "Community 32"
Cohesion: 0.38
Nodes (3): getComplexityBand(), ComplexityBadge(), formatNumber()

### Community 33 - "Community 33"
Cohesion: 0.33
Nodes (3): buildProfileShareDescription(), generateMetadata(), PublicProfilePage()

### Community 38 - "Community 38"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

## Knowledge Gaps
- **1 isolated node(s):** `DumpInspectionError`
  These have ≤1 connection - possible missing edges or undocumented components.
- **6 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 1` to `Community 0`, `Community 4`, `Community 5`, `Community 6`, `Community 7`, `Community 8`, `Community 11`, `Community 12`?**
  _High betweenness centrality (0.127) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 19` to `Community 2`, `Community 35`, `Community 36`, `Community 11`, `Community 13`, `Community 16`, `Community 24`?**
  _High betweenness centrality (0.094) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 9` to `Community 2`, `Community 35`, `Community 39`, `Community 14`, `Community 15`, `Community 16`, `Community 19`, `Community 20`, `Community 25`, `Community 26`, `Community 29`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Are the 47 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 47 INFERRED edges - model-reasoned connections that need verification._
- **Are the 37 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 37 INFERRED edges - model-reasoned connections that need verification._
- **Are the 16 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 16 INFERRED edges - model-reasoned connections that need verification._
- **Are the 29 inferred relationships involving `createAdminClient()` (e.g. with `GET()` and `GET()`) actually correct?**
  _`createAdminClient()` has 29 INFERRED edges - model-reasoned connections that need verification._