# Graph Report - Boardgame  (2026-08-09)

## Corpus Check
- 236 files · ~168,270 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 759 nodes · 1336 edges · 30 communities detected
- Extraction: 81% EXTRACTED · 19% INFERRED · 0% AMBIGUOUS · INFERRED: 257 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d77ed8eb`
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

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 43 edges
2. `getMessages()` - 36 edges
3. `isSameOriginMutation()` - 30 edges
4. `useDemoStore()` - 25 edges
5. `NotFound()` - 23 edges
6. `createAdminClient()` - 20 edges
7. `consumeRateLimit()` - 19 edges
8. `getAuthenticatedUser()` - 19 edges
9. `main()` - 16 edges
10. `BggXmlMapper` - 14 edges

## Surprising Connections (you probably didn't know these)
- `verify()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/auth/mfa/mfa-challenge-form.tsx → src/i18n/index.ts
- `signOut()` --calls--> `localizedPath()`  [INFERRED]
  src/app/[locale]/auth/mfa/mfa-challenge-form.tsx → src/i18n/index.ts
- `StoreHarness()` --calls--> `useDemoStore()`  [INFERRED]
  src/modules/demo/store.test.tsx → src/modules/demo/store.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/sign-out/route.ts → src/lib/request-security.ts

## Communities (74 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (50): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), context() (+42 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (48): GuidelinesPage(), AuthLayout(), Brand(), OfflineStatus(), SkipLink(), getLegalDocuments(), SourcesPage(), DiscoverPage() (+40 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (21): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+13 more)

### Community 3 - "Community 3"
Cohesion: 0.09
Nodes (31): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+23 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (26): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+18 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (22): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), GET() (+14 more)

### Community 6 - "Community 6"
Cohesion: 0.06
Nodes (12): GET(), secretsMatch(), listIndexedGames(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), MemoryCatalogCache, hydrateDiscoveryCatalog() (+4 more)

### Community 7 - "Community 7"
Cohesion: 0.13
Nodes (15): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), numberValue(), optionalObject(), requiredPositiveInteger() (+7 more)

### Community 8 - "Community 8"
Cohesion: 0.11
Nodes (14): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment() (+6 more)

### Community 9 - "Community 9"
Cohesion: 0.18
Nodes (24): addSample(), assertLocalDatabaseUrl(), beginFreshRateLimitWindow(), collectDeepRpcLatency(), collectWarmLatencySamples(), deepRpcLatencySummary(), enforceLatencyThresholds(), latencySummary() (+16 more)

### Community 10 - "Community 10"
Cohesion: 0.12
Nodes (16): setBlock(), getMessage(), localizedPath(), resolveLocale(), translate(), deleteAccount(), signOut(), authHref() (+8 more)

### Community 11 - "Community 11"
Cohesion: 0.15
Nodes (9): generateMetadata(), parseBggId(), getComplexityBand(), BggAttribution(), ComplexityBadge(), GameCover(), GameViewTracker(), formatDuration() (+1 more)

### Community 12 - "Community 12"
Cohesion: 0.12
Nodes (8): parseAccountState(), Providers(), AccountSyncError, currentLocale(), DemoProvider(), parsePersistedState(), redirectToSignIn(), StoreHarness()

### Community 13 - "Community 13"
Cohesion: 0.13
Nodes (5): insertSnapshot(), runSerializedRace(), sleep(), sourceSha(), waitForAdvisoryWait()

### Community 14 - "Community 14"
Cohesion: 0.24
Nodes (5): useCatalogGames(), RecommendationCard(), StatusButton(), useDemoStore(), usePersonalizedRecommendations()

### Community 15 - "Community 15"
Cohesion: 0.32
Nodes (4): normalizeBggText(), dates(), requireSuccess(), SupabaseCatalogCache

### Community 16 - "Community 16"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 17 - "Community 17"
Cohesion: 0.2
Nodes (4): TaxonomyPreferencePicker(), finish(), goToStep(), next()

### Community 18 - "Community 18"
Cohesion: 0.22
Nodes (4): getDemoGame(), clearFilters(), resetSearch(), projectPublicProfile()

### Community 19 - "Community 19"
Cohesion: 0.22
Nodes (3): MotionReveal(), cn(), getInitials()

### Community 20 - "Community 20"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 21 - "Community 21"
Cohesion: 0.28
Nodes (3): deriveTasteSignalWeights(), normalize(), rankRecommendations()

### Community 22 - "Community 22"
Cohesion: 0.33
Nodes (4): CatalogFreshness(), getLocaleTag(), formatDate(), formatRelativeDate()

### Community 23 - "Community 23"
Cohesion: 0.5
Nodes (7): canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar(), remove(), updateUrl(), upload()

### Community 24 - "Community 24"
Cohesion: 0.36
Nodes (4): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 25 - "Community 25"
Cohesion: 0.25
Nodes (3): DeletePlayDialog(), StatCard(), calculatePlayStatistics()

### Community 27 - "Community 27"
Cohesion: 0.57
Nodes (5): copy(), downloadPng(), nativeShare(), trackShare(), trackProductEvent()

### Community 29 - "Community 29"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

## Knowledge Gaps
- **1 isolated node(s):** `DumpInspectionError`
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 2` to `Community 0`, `Community 4`, `Community 5`, `Community 6`, `Community 8`, `Community 15`?**
  _High betweenness centrality (0.147) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 1` to `Community 10`, `Community 11`, `Community 14`, `Community 17`, `Community 22`, `Community 25`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 14` to `Community 10`, `Community 12`, `Community 16`, `Community 17`, `Community 18`, `Community 19`, `Community 23`, `Community 25`, `Community 27`?**
  _High betweenness centrality (0.090) - this node is a cross-community bridge._
- **Are the 40 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 34 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 34 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 15 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 5 INFERRED edges - model-reasoned connections that need verification._