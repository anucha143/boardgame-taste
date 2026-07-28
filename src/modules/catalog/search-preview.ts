import {
  CatalogGamePreviewSchema,
  CatalogHotPreviewSchema,
  CatalogPreviewResultSchema,
  type CatalogGameDetail,
  type CatalogGamePreview,
  type CatalogGameSummary,
  type CatalogHotItem,
  type CatalogHotPreview,
  type CatalogPreviewResult,
} from "./dto";

export const DISCOVERY_ENRICHMENT_LIMIT = 12;

export function rankSearchResults(
  games: readonly CatalogGameSummary[],
  query: string,
): CatalogGameSummary[] {
  const needle = normalize(query);
  return [...games].sort((left, right) => {
    const scoreDifference =
      relevanceScore(right, needle) - relevanceScore(left, needle);
    if (scoreDifference !== 0) return scoreDifference;
    return (
      left.primaryName.localeCompare(right.primaryName, "en", {
        sensitivity: "base",
      }) || left.bggId - right.bggId
    );
  });
}

export function buildPreviewResult(
  summaries: readonly CatalogGameSummary[],
  details: readonly CatalogGameDetail[],
): CatalogPreviewResult {
  const detailById = new Map(details.map((detail) => [detail.bggId, detail]));
  return CatalogPreviewResultSchema.parse({
    games: summaries.map((summary) =>
      toPreview(summary, detailById.get(summary.bggId)),
    ),
  });
}

export function toPreview(
  summary: CatalogGameSummary,
  detail?: CatalogGameDetail,
): CatalogGamePreview {
  return CatalogGamePreviewSchema.parse({
    bggId: summary.bggId,
    type: summary.type,
    primaryName: summary.primaryName,
    yearPublished: summary.yearPublished,
    bggUrl: summary.bggUrl,
    thumbnailUrl: detail?.thumbnailUrl ?? summary.thumbnailUrl,
    imageUrl: detail?.imageUrl ?? null,
    minPlayers: detail?.minPlayers ?? null,
    maxPlayers: detail?.maxPlayers ?? null,
    minPlaytimeMinutes: detail?.minPlaytimeMinutes ?? null,
    maxPlaytimeMinutes: detail?.maxPlaytimeMinutes ?? null,
    bggRating: detail?.bggRating ?? null,
    complexityWeight: detail?.complexityWeight ?? null,
    categories: detail?.categories ?? [],
    mechanics: detail?.mechanics ?? [],
  });
}

export function toHotPreview(
  summary: CatalogHotItem,
  detail?: CatalogGameDetail,
): CatalogHotPreview {
  return CatalogHotPreviewSchema.parse({
    ...toPreview(summary, detail),
    rank: summary.rank,
  });
}

function relevanceScore(game: CatalogGameSummary, needle: string): number {
  const name = normalize(game.primaryName);
  let score = 0;
  if (name === needle) score += 1_000;
  else if (name.startsWith(needle)) score += 500;
  else if (name.includes(needle)) score += 200;
  if (game.type === "boardgame") score += 25;
  if (game.yearPublished) score += Math.min(20, game.yearPublished / 1_000);
  return score;
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase("en-US");
}
