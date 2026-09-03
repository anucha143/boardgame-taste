import { catalogText } from "@/modules/catalog/catalog-text";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.generated";

import {
  CatalogGameDetailSchema,
  CatalogHotResultSchema,
  CatalogSearchResultSchema,
  type CatalogGameDetail,
  type CatalogGameType,
} from "./dto";
import { normalizeBggText } from "./bgg-xml-mapper";
import type { CatalogCacheEntry, CatalogCachePort } from "./ports";
import { assertServerOnly } from "./server-only-guard";

assertServerOnly("catalog/supabase-cache.server");

function requireSuccess(
  result: { error: { message: string } | null },
  operation: string,
) {
  if (result.error) throw new Error(`${operation}: ${result.error.message}`);
}

function dates<T>(row: {
  response_payload?: T;
  source_fetched_at: string;
  fresh_until: string;
  stale_until: string;
}) {
  return {
    fetchedAt: new Date(row.source_fetched_at),
    freshUntil: new Date(row.fresh_until),
    staleUntil: new Date(row.stale_until),
  };
}

export class SupabaseCatalogCache implements CatalogCachePort {
  constructor(private readonly admin: SupabaseClient<Database>) {}

  async getSearch(queryKey: string) {
    const result = await this.admin
      .from("bgg_search_cache")
      .select("response_payload,source_fetched_at,fresh_until,stale_until")
      .eq("query_key", queryKey)
      .maybeSingle();
    requireSuccess(result, "load search cache");
    if (!result.data) return null;
    return {
      value: CatalogSearchResultSchema.parse(result.data.response_payload),
      ...dates(result.data),
    };
  }

  async putSearch(
    queryKey: string,
    entry: CatalogCacheEntry<
      ReturnType<typeof CatalogSearchResultSchema.parse>
    >,
  ) {
    const result = await this.admin.from("bgg_search_cache").upsert({
      query_key: queryKey,
      normalized_query: queryKey.split("|exact=")[0] ?? queryKey,
      response_payload: entry.value,
      source_fetched_at: entry.fetchedAt.toISOString(),
      fresh_until: entry.freshUntil.toISOString(),
      stale_until: entry.staleUntil.toISOString(),
    });
    requireSuccess(result, "save search cache");
  }

  async getGame(bggId: number) {
    const result = await this.admin
      .from("games")
      .select(
        "*,game_names(name,name_type),game_taxonomies(taxonomies(bgg_id,name,taxonomy_type))",
      )
      .eq("bgg_id", bggId)
      .maybeSingle();
    requireSuccess(result, "load game cache");
    if (!result.data) return null;
    const row = result.data;
    const taxonomyRows = (row.game_taxonomies ?? [])
      .map((link: { taxonomies: unknown }) =>
        Array.isArray(link.taxonomies) ? link.taxonomies[0] : link.taxonomies,
      )
      .filter(Boolean) as Array<{
      bgg_id: number;
      name: string;
      taxonomy_type: "category" | "mechanic";
    }>;
    const value = CatalogGameDetailSchema.parse({
      bggId: row.bgg_id,
      type: row.game_type,
      primaryName: catalogText(row.primary_name),
      yearPublished: row.year_published,
      thumbnailUrl: row.thumbnail_url,
      bggUrl: `https://boardgamegeek.com/boardgame/${row.bgg_id}`,
      alternateNames: (row.game_names ?? [])
        .filter((name: { name_type: string }) => name.name_type === "alternate")
        .map((name: { name: string }) => name.name),
      description:
        row.description === null ? null : normalizeBggText(row.description),
      imageUrl: row.image_url,
      minPlayers: row.min_players,
      maxPlayers: row.max_players,
      minPlaytimeMinutes: row.min_playtime_minutes,
      maxPlaytimeMinutes: row.max_playtime_minutes,
      minAge: row.min_age,
      bggRating: row.bgg_rating === null ? null : Number(row.bgg_rating),
      bayesRating: row.bayes_rating === null ? null : Number(row.bayes_rating),
      complexityWeight:
        row.complexity_weight === null ? null : Number(row.complexity_weight),
      categories: taxonomyRows
        .filter((item) => item.taxonomy_type === "category")
        .map((item) => ({ bggId: item.bgg_id, name: item.name })),
      mechanics: taxonomyRows
        .filter((item) => item.taxonomy_type === "mechanic")
        .map((item) => ({ bggId: item.bgg_id, name: item.name })),
    });
    return { value, ...dates(row) };
  }

  async putGame(bggId: number, entry: CatalogCacheEntry<CatalogGameDetail>) {
    const gameResult = await this.admin
      .from("games")
      .upsert(
        {
          bgg_id: bggId,
          game_type: entry.value.type,
          primary_name: entry.value.primaryName,
          year_published: entry.value.yearPublished,
          description: entry.value.description,
          thumbnail_url: entry.value.thumbnailUrl,
          image_url: entry.value.imageUrl,
          min_players: entry.value.minPlayers,
          max_players: entry.value.maxPlayers,
          min_playtime_minutes: entry.value.minPlaytimeMinutes,
          max_playtime_minutes: entry.value.maxPlaytimeMinutes,
          min_age: entry.value.minAge,
          bgg_rating: entry.value.bggRating,
          bayes_rating: entry.value.bayesRating,
          complexity_weight: entry.value.complexityWeight,
          source_fetched_at: entry.fetchedAt.toISOString(),
          fresh_until: entry.freshUntil.toISOString(),
          stale_until: entry.staleUntil.toISOString(),
        },
        { onConflict: "bgg_id" },
      )
      .select("id")
      .single();
    requireSuccess(gameResult, "save game cache");
    const gameId = gameResult.data?.id as string | undefined;
    if (!gameId) throw new Error("save game cache: missing id");

    const names = [
      { game_id: gameId, name: entry.value.primaryName, name_type: "primary" },
      ...entry.value.alternateNames.map((name) => ({
        game_id: gameId,
        name,
        name_type: "alternate",
      })),
    ];
    const namesResult = await this.admin.from("game_names").upsert(names, {
      onConflict: "game_id,name,name_type",
      ignoreDuplicates: true,
    });
    requireSuccess(namesResult, "save game names");

    const taxonomies = [
      ...entry.value.categories.map((item) => ({
        bgg_id: item.bggId,
        name: item.name,
        taxonomy_type: "category",
      })),
      ...entry.value.mechanics.map((item) => ({
        bgg_id: item.bggId,
        name: item.name,
        taxonomy_type: "mechanic",
      })),
    ];
    if (taxonomies.length > 0) {
      const taxonomyResult = await this.admin
        .from("taxonomies")
        .upsert(taxonomies, { onConflict: "taxonomy_type,bgg_id" })
        .select("id");
      requireSuccess(taxonomyResult, "save game taxonomies");
      const clear = await this.admin
        .from("game_taxonomies")
        .delete()
        .eq("game_id", gameId);
      requireSuccess(clear, "replace game taxonomy links");
      const links = (taxonomyResult.data ?? []).map((taxonomy) => ({
        game_id: gameId,
        taxonomy_id: taxonomy.id,
      }));
      if (links.length > 0) {
        const linkResult = await this.admin
          .from("game_taxonomies")
          .upsert(links, {
            onConflict: "game_id,taxonomy_id",
            ignoreDuplicates: true,
          });
        requireSuccess(linkResult, "link game taxonomies");
      }
    }
  }

  async getHot(type: CatalogGameType) {
    const result = await this.admin
      .from("bgg_hot_cache")
      .select("response_payload,source_fetched_at,fresh_until,stale_until")
      .eq("game_type", type)
      .maybeSingle();
    requireSuccess(result, "load hot cache");
    if (!result.data) return null;
    return {
      value: CatalogHotResultSchema.parse(result.data.response_payload),
      ...dates(result.data),
    };
  }

  async putHot(
    type: CatalogGameType,
    entry: CatalogCacheEntry<ReturnType<typeof CatalogHotResultSchema.parse>>,
  ) {
    const result = await this.admin.from("bgg_hot_cache").upsert({
      game_type: type,
      response_payload: entry.value,
      source_fetched_at: entry.fetchedAt.toISOString(),
      fresh_until: entry.freshUntil.toISOString(),
      stale_until: entry.staleUntil.toISOString(),
    });
    requireSuccess(result, "save hot cache");
  }
}
