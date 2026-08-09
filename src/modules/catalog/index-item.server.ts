import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.generated";

import { assertServerOnly } from "./server-only-guard";

assertServerOnly("catalog/index-item.server");

type AdminClient = SupabaseClient<Database>;

export interface CatalogIndexGame {
  bggId: number;
  primaryName: string;
  gameRank: number | null;
  averageRating: number | null;
  sourceFetchedAt: string;
}

export async function getActiveCatalogIndexGame(
  admin: AdminClient,
  bggId: number,
): Promise<CatalogIndexGame | null> {
  const snapshot = await admin
    .from("bgg_catalog_snapshots")
    .select("id")
    .eq("status", "active")
    .maybeSingle();
  if (snapshot.error) {
    throw new Error(
      `Active catalog snapshot lookup failed: ${snapshot.error.code}`,
    );
  }
  if (!snapshot.data) return null;

  const item = await admin
    .from("bgg_catalog_items")
    .select("bgg_id,primary_name,game_rank,average_rating,source_fetched_at")
    .eq("snapshot_id", snapshot.data.id)
    .eq("bgg_id", bggId)
    .maybeSingle();
  if (item.error) {
    throw new Error(`Catalog index item lookup failed: ${item.error.code}`);
  }
  if (!item.data) return null;

  return {
    bggId: Number(item.data.bgg_id),
    primaryName: item.data.primary_name,
    gameRank: item.data.game_rank === null ? null : Number(item.data.game_rank),
    averageRating:
      item.data.average_rating === null
        ? null
        : Number(item.data.average_rating),
    sourceFetchedAt: item.data.source_fetched_at,
  };
}
