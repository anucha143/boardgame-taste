# Graph Report - Boardgame  (2026-08-05)

## Corpus Check
- 236 files · ~166,060 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 749 nodes · 1308 edges · 22 communities detected
- Extraction: 80% EXTRACTED · 20% INFERRED · 0% AMBIGUOUS · INFERRED: 257 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `435eb2ca`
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

## God Nodes (most connected - your core abstractions)
1. `isLocale()` - 43 edges
2. `getMessages()` - 36 edges
3. `isSameOriginMutation()` - 30 edges
4. `useDemoStore()` - 25 edges
5. `NotFound()` - 23 edges
6. `createAdminClient()` - 20 edges
7. `consumeRateLimit()` - 19 edges
8. `getAuthenticatedUser()` - 19 edges
9. `BggXmlMapper` - 14 edges
10. `cn()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `refreshSupabaseSession()` --calls--> `Boolean()`  [INFERRED]
  src/proxy.ts → src/app/[locale]/plays/new/play-form.tsx
- `proxy()` --calls--> `isLocale()`  [INFERRED]
  src/proxy.ts → src/i18n/index.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/request-security.ts
- `POST()` --calls--> `consumeRateLimit()`  [INFERRED]
  src/app/api/auth/magic-link/route.ts → src/lib/rate-limit.server.ts
- `POST()` --calls--> `isSameOriginMutation()`  [INFERRED]
  src/app/api/auth/oauth/route.ts → src/lib/request-security.ts

## Communities (66 total, 2 thin omitted)

### Community 0 - "Community 0"
Cohesion: 0.05
Nodes (51): GuidelinesPage(), AuthLayout(), Brand(), OfflineStatus(), SkipLink(), getLegalDocuments(), SourcesPage(), DiscoverPage() (+43 more)

### Community 1 - "Community 1"
Cohesion: 0.05
Nodes (29): generateMetadata(), parseBggId(), getComplexityBand(), useCatalogGames(), BggAttribution(), CatalogFreshness(), ComplexityBadge(), DeletePlayDialog() (+21 more)

### Community 2 - "Community 2"
Cohesion: 0.06
Nodes (42): DELETE(), avatarPath(), DELETE(), errorResponse(), GET(), POST(), signedAvatarUrl(), GET() (+34 more)

### Community 3 - "Community 3"
Cohesion: 0.06
Nodes (20): BggFixtureAdapter, normalizeFixtureSearchKey(), BggProductionAdapter, boundedInteger(), ConcurrencyGate, discardResponse(), normalizedRandom(), parseBaseUrl() (+12 more)

### Community 4 - "Community 4"
Cohesion: 0.07
Nodes (23): getFreshAuthenticatorAssurance(), requiresMfa(), GET(), safeDestination(), cancelEnrollment(), refreshFactors(), removeFactor(), verifyEnrollment() (+15 more)

### Community 5 - "Community 5"
Cohesion: 0.09
Nodes (31): applySnapshot(), boundedNumber(), createCatalogItem(), createTempJsonlPath(), insertBatches(), makeRowWriter(), normalizeCatalogName(), parseArgs() (+23 more)

### Community 6 - "Community 6"
Cohesion: 0.07
Nodes (26): normalizeCatalogName(), normalizeCatalogDiscoveryRequest(), assertLifetime(), canonicalPayload(), CatalogDiscoveryCursorError, createDiscoveryQueryFingerprint(), cursorSecret(), decodeDiscoveryCursor() (+18 more)

### Community 7 - "Community 7"
Cohesion: 0.09
Nodes (22): assertResult(), ensureCatalogGames(), ensurePreferenceTaxonomies(), loadAccountState(), persistCatalogGame(), persistTaxonomies(), prepareAccountStateCatalog(), GET() (+14 more)

### Community 8 - "Community 8"
Cohesion: 0.08
Nodes (19): canvasToWebp(), clearPreview(), handleDrop(), prepareAvatar(), remove(), updateUrl(), upload(), MotionReveal() (+11 more)

### Community 9 - "Community 9"
Cohesion: 0.13
Nodes (15): asArray(), attribute(), BggXmlMapper, integerValue(), isObject(), numberValue(), optionalObject(), requiredPositiveInteger() (+7 more)

### Community 10 - "Community 10"
Cohesion: 0.11
Nodes (16): setBlock(), localizedPath(), signOut(), verify(), deleteAccount(), signOut(), authHref(), clearError() (+8 more)

### Community 11 - "Community 11"
Cohesion: 0.09
Nodes (5): MemoryCatalogCache, createSearchCacheKey(), CatalogService, SingleFlight, write()

### Community 12 - "Community 12"
Cohesion: 0.18
Nodes (8): normalizeBggText(), mapIndexedGame(), nullableNumber(), selectTaxonomies(), assertServerOnly(), dates(), requireSuccess(), SupabaseCatalogCache

### Community 13 - "Community 13"
Cohesion: 0.13
Nodes (5): insertSnapshot(), runSerializedRace(), sleep(), sourceSha(), waitForAdvisoryWait()

### Community 14 - "Community 14"
Cohesion: 0.24
Nodes (13): addSample(), assertLocalDatabaseUrl(), latencySummary(), localSupabaseStatus(), main(), readExpectedIds(), readSnapshot(), requestDiscovery() (+5 more)

### Community 15 - "Community 15"
Cohesion: 0.16
Nodes (7): parseAccountState(), Providers(), AccountSyncError, currentLocale(), DemoProvider(), parsePersistedState(), redirectToSignIn()

### Community 16 - "Community 16"
Cohesion: 0.35
Nodes (10): addParticipant(), discardDraft(), draftKey(), initialDraft(), removeParticipant(), submit(), todayInTimeZone(), update() (+2 more)

### Community 17 - "Community 17"
Cohesion: 0.33
Nodes (5): errorResponse(), GET(), imageDataUrl(), isAllowedImageUrl(), renderCard()

### Community 18 - "Community 18"
Cohesion: 0.36
Nodes (4): matchingNames(), rangesOverlap(), rankGamesForPreferences(), scorePreferenceMatch()

### Community 21 - "Community 21"
Cohesion: 0.83
Nodes (3): createTimeoutSignal(), readJson(), requestJson()

## Knowledge Gaps
- **1 isolated node(s):** `DumpInspectionError`
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `assertServerOnly()` connect `Community 12` to `Community 2`, `Community 3`, `Community 4`, `Community 6`, `Community 7`?**
  _High betweenness centrality (0.151) - this node is a cross-community bridge._
- **Why does `getMessages()` connect `Community 0` to `Community 8`, `Community 1`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Why does `useDemoStore()` connect `Community 1` to `Community 8`, `Community 16`, `Community 10`, `Community 15`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Are the 40 inferred relationships involving `isLocale()` (e.g. with `proxy()` and `generateMetadata()`) actually correct?**
  _`isLocale()` has 40 INFERRED edges - model-reasoned connections that need verification._
- **Are the 34 inferred relationships involving `getMessages()` (e.g. with `generateMetadata()` and `LocaleLayout()`) actually correct?**
  _`getMessages()` has 34 INFERRED edges - model-reasoned connections that need verification._
- **Are the 15 inferred relationships involving `isSameOriginMutation()` (e.g. with `POST()` and `POST()`) actually correct?**
  _`isSameOriginMutation()` has 15 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `useDemoStore()` (e.g. with `DeletePlayDialog()` and `RecommendationCard()`) actually correct?**
  _`useDemoStore()` has 5 INFERRED edges - model-reasoned connections that need verification._