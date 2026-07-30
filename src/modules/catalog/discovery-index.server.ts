import type { CatalogService } from "./service";
import { assertServerOnly } from "./server-only-guard";

assertServerOnly("catalog/discovery-index.server");

// BGG permits up to 20 IDs per thing request, but a full stats response for
// twenty description-heavy games can exceed our bounded XML safety limit.
// Twelve matches the proven hot-list enrichment size and keeps background
// hydration reliable without weakening the response-size guard.
const DETAIL_BATCH_SIZE = 12;

/**
 * A broad, non-ranked starting shelf spanning gateway, family, party,
 * abstract, cooperative, strategy, thematic, solo, and heavy games.
 * IDs are only lookup keys: names, images, taxonomies, ratings, and all other
 * displayed metadata always come from the approved BGG XML API.
 */
export const DISCOVERY_SEED_GAME_IDS = [
  13, 822, 9209, 30549, 36218, 68448, 167791, 174430, 266192, 224517, 342942,
  312484, 316554, 237182, 220308, 161936, 169786, 233078, 291457, 162886,
  182028, 12333, 115746, 173346, 96848, 187645, 124361, 205637, 183394, 192135,
  295770, 284083, 230802, 295947, 163412, 148228, 204583, 244521, 199792,
  266524, 283155, 336986, 178900, 254640, 225694, 262543, 39856, 92415, 324856,
  171, 188, 194655, 2655, 160477, 98778, 244992, 318977, 191189, 121921, 31260,
  102794, 177736, 193738, 251247, 175914, 120677, 216132, 256960, 185343,
  321608, 366013, 414317, 397598, 347703, 383179, 396790, 329839, 300531,
  276025, 246900, 35677, 73439, 126163, 164928, 126042, 146021, 181279, 155821,
  171623, 28143, 31481, 281259, 341169, 37111, 40692, 2651, 3076, 478, 42, 46,
  12,
] as const;

export interface DiscoveryHydrationResult {
  requested: number;
  loaded: number;
  batches: number;
}

export function selectDiscoveryBatches(
  existingIds: ReadonlySet<number>,
  candidateIds: readonly number[],
  maxBatches: number,
): number[][] {
  const missing = [
    ...new Set(
      candidateIds.filter(
        (id) => Number.isSafeInteger(id) && id > 0 && !existingIds.has(id),
      ),
    ),
  ];
  const batches: number[][] = [];
  for (
    let index = 0;
    index < missing.length && batches.length < Math.max(0, maxBatches);
    index += DETAIL_BATCH_SIZE
  ) {
    batches.push(missing.slice(index, index + DETAIL_BATCH_SIZE));
  }
  return batches;
}

let inFlightHydration: Promise<DiscoveryHydrationResult> | null = null;

export async function hydrateDiscoveryCatalog(
  service: CatalogService,
  existingIds: Set<number>,
  maxBatches = 2,
): Promise<DiscoveryHydrationResult> {
  if (inFlightHydration) return inFlightHydration;

  inFlightHydration = (async () => {
    let hotIds: number[] = [];
    try {
      const hot = await service.hot({ type: "boardgame" });
      hotIds = hot.data.games.map((game) => game.bggId);
    } catch {
      // The stable seed still gives discovery a useful baseline if BGG's hot
      // endpoint is temporarily unavailable.
    }

    const batches = selectDiscoveryBatches(
      existingIds,
      [...hotIds, ...DISCOVERY_SEED_GAME_IDS],
      maxBatches,
    );
    let loaded = 0;
    for (const batch of batches) {
      try {
        const games = await service.getGames(batch.map((bggId) => ({ bggId })));
        loaded += games.length;
        games.forEach((game) => existingIds.add(game.bggId));
      } catch {
        // Browsing keeps serving the durable index when BGG is temporarily
        // slow or rate limited. A later request or cron will retry.
      }
    }
    return {
      requested: batches.reduce((total, batch) => total + batch.length, 0),
      loaded,
      batches: batches.length,
    };
  })().finally(() => {
    inFlightHydration = null;
  });

  return inFlightHydration;
}
