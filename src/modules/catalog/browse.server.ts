import { catalogText } from "@/modules/catalog/catalog-text";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.generated";

import {
  CatalogPreviewResultSchema,
  type CatalogGamePreview,
  type CatalogTaxonomy,
} from "./dto";
import { assertServerOnly } from "./server-only-guard";

assertServerOnly("catalog/browse.server");

interface IndexedTaxonomyRow {
  bgg_id: number;
  name: string;
  taxonomy_type: "category" | "mechanic";
}

interface IndexedGameRow {
  bgg_id: number;
  game_type: "boardgame" | "boardgameexpansion";
  primary_name: string;
  year_published: number | null;
  thumbnail_url: string | null;
  image_url: string | null;
  min_players: number | null;
  max_players: number | null;
  min_playtime_minutes: number | null;
  max_playtime_minutes: number | null;
  bgg_rating: number | string | null;
  complexity_weight: number | string | null;
  source_fetched_at: string;
  game_taxonomies: Array<{
    taxonomies: IndexedTaxonomyRow | IndexedTaxonomyRow[] | null;
  }> | null;
}

export interface IndexedCatalogResult {
  games: CatalogGamePreview[];
  fetchedAt: string;
}

/**
 * Returns the server-side BGG discovery index accumulated by curated
 * hydration, hot-list refreshes, and title searches. The service-role client
 * never crosses this boundary.
 */
export async function listIndexedGames(
  admin: SupabaseClient<Database>,
  limit = 500,
  suggestionsOnly = false,
): Promise<IndexedCatalogResult> {
  let query = admin
    .from("games")
    .select(
      "bgg_id,game_type,primary_name,year_published,thumbnail_url,image_url,min_players,max_players,min_playtime_minutes,max_playtime_minutes,bgg_rating,complexity_weight,source_fetched_at,game_taxonomies(taxonomies(bgg_id,name,taxonomy_type))",
    )
    .order("bayes_rating", { ascending: false, nullsFirst: false })
    .order("bgg_rating", { ascending: false, nullsFirst: false })
    .limit(limit);
  if (suggestionsOnly)
    query = query.eq("game_type", "boardgame").gt("bgg_rating", 0);
  const result = await query;

  if (result.error) {
    throw new Error(`load indexed games: ${result.error.message}`);
  }

  const rows = (result.data ?? []) as unknown as IndexedGameRow[];
  const games = rows.map(mapIndexedGame);
  return {
    games: CatalogPreviewResultSchema.parse({ games }).games,
    fetchedAt:
      rows
        .map((row) => row.source_fetched_at)
        .sort((left, right) => right.localeCompare(left))[0] ??
      new Date(0).toISOString(),
  };
}

function mapIndexedGame(row: IndexedGameRow): CatalogGamePreview {
  const taxonomies = (row.game_taxonomies ?? [])
    .flatMap((link) =>
      Array.isArray(link.taxonomies)
        ? link.taxonomies
        : link.taxonomies
          ? [link.taxonomies]
          : [],
    )
    .filter(
      (taxonomy, index, values) =>
        values.findIndex(
          (candidate) =>
            candidate.bgg_id === taxonomy.bgg_id &&
            candidate.taxonomy_type === taxonomy.taxonomy_type,
        ) === index,
    );

  return {
    bggId: row.bgg_id,
    type: row.game_type,
    primaryName: catalogText(row.primary_name),
    yearPublished: row.year_published,
    thumbnailUrl: row.thumbnail_url,
    imageUrl: row.image_url,
    bggUrl: `https://boardgamegeek.com/boardgame/${row.bgg_id}`,
    minPlayers: row.min_players,
    maxPlayers: row.max_players,
    minPlaytimeMinutes: row.min_playtime_minutes,
    maxPlaytimeMinutes: row.max_playtime_minutes,
    bggRating: nullableNumber(row.bgg_rating),
    complexityWeight: nullableNumber(row.complexity_weight),
    categories: selectTaxonomies(taxonomies, "category"),
    mechanics: selectTaxonomies(taxonomies, "mechanic"),
  };
}

function selectTaxonomies(
  taxonomies: IndexedTaxonomyRow[],
  type: IndexedTaxonomyRow["taxonomy_type"],
): CatalogTaxonomy[] {
  return taxonomies
    .filter((taxonomy) => taxonomy.taxonomy_type === type)
    .map((taxonomy) => ({
      bggId: taxonomy.bgg_id,
      name: taxonomy.name,
    }));
}

function nullableNumber(value: number | string | null): number | null {
  if (value === null) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}
