import { NextRequest } from "next/server";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { catalogCoverResponse } from "@/modules/catalog/cover-image";
import { getDemoGame } from "@/modules/demo/data";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ bggId: string }> },
) {
  const { bggId } = await params;
  if (!/^\d{1,9}$/.test(bggId) || Number(bggId) < 1)
    return new Response(null, { status: 400 });
  try {
    if (!(await consumeRateLimit(request, "catalog-cover", 120, 60_000)))
      return new Response(null, { status: 429 });
    const admin = createAdminClient();
    if (!admin) {
      const game = getDemoGame(Number(bggId));
      return catalogCoverResponse(game?.imageUrl ?? game?.thumbnailUrl);
    }
    const { data, error } = await admin
      .from("games")
      .select("thumbnail_url,image_url")
      .eq("bgg_id", Number(bggId))
      .maybeSingle();
    if (error) return new Response(null, { status: 503 });
    return catalogCoverResponse(data?.image_url ?? data?.thumbnail_url);
  } catch {
    return new Response(null, { status: 503 });
  }
}
