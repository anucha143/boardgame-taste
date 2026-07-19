import { createHash } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";

const BodySchema = z
  .object({
    items: z
      .array(
        z
          .object({
            gameId: z.number().int().positive(),
            score: z.number().min(0).max(100),
            scoreComponents: z.record(z.string(), z.number().finite()),
            reasonCodes: z.array(z.string().max(200)).max(5),
          })
          .strict(),
      )
      .max(50),
  })
  .strict();

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      { error: { code: "ORIGIN_REJECTED" } },
      { status: 403 },
    );
  }
  const auth = await getAuthenticatedUser();
  const admin = createAdminClient();
  if (!auth || !admin) {
    return NextResponse.json(
      { error: { code: "AUTH_REQUIRED" } },
      { status: 401 },
    );
  }
  let allowed = false;
  try {
    allowed = await consumeRateLimit(
      request,
      "recommendation-snapshot",
      30,
      60 * 60 * 1_000,
    );
  } catch {
    return NextResponse.json(
      { error: { code: "RECOMMENDATION_RATE_LIMIT_UNAVAILABLE" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  if (!allowed) {
    return NextResponse.json(
      { error: { code: "RECOMMENDATION_RATE_LIMITED" } },
      {
        status: 429,
        headers: { "cache-control": "no-store", "retry-after": "3600" },
      },
    );
  }
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "RECOMMENDATION_INPUT_INVALID" } },
      { status: 400 },
    );
  }
  const bggIds = [...new Set(parsed.data.items.map((item) => item.gameId))];
  let games = bggIds.length
    ? await admin.from("games").select("id,bgg_id").in("bgg_id", bggIds)
    : { data: [], error: null };
  if (games.error) {
    logger.error("recommendation.snapshot_game_lookup_failed", {
      code: games.error.code,
      requestedCount: bggIds.length,
    });
    return NextResponse.json(
      { error: { code: "RECOMMENDATION_SAVE_FAILED" } },
      { status: 503 },
    );
  }
  const existingIds = new Set(
    (games.data ?? []).map((game) => Number(game.bgg_id)),
  );
  const missingIds = bggIds.filter((bggId) => !existingIds.has(bggId));
  if (missingIds.length > 0) {
    await Promise.allSettled(
      missingIds.map((bggId) => getCatalogService().getGame({ bggId })),
    );
    games = await admin.from("games").select("id,bgg_id").in("bgg_id", bggIds);
    if (games.error) {
      logger.error("recommendation.snapshot_game_refresh_failed", {
        code: games.error.code,
        requestedCount: bggIds.length,
      });
      return NextResponse.json(
        { error: { code: "RECOMMENDATION_SAVE_FAILED" } },
        { status: 503 },
      );
    }
  }
  const gameIds = new Map(
    (games.data ?? []).map((game) => [Number(game.bgg_id), game.id as string]),
  );
  const usable = parsed.data.items.filter((item) => gameIds.has(item.gameId));
  if (usable.length !== parsed.data.items.length) {
    logger.warn("recommendation.snapshot_games_missing", {
      requestedCount: parsed.data.items.length,
      resolvedCount: usable.length,
    });
  }
  const fingerprint = createHash("sha256")
    .update(
      JSON.stringify(
        usable.map((item) => ({
          gameId: item.gameId,
          score: item.score,
          scoreComponents: Object.fromEntries(
            Object.entries(item.scoreComponents).sort(([left], [right]) =>
              left.localeCompare(right),
            ),
          ),
          reasonCodes: item.reasonCodes,
        })),
      ),
    )
    .digest("hex");
  const recent = await admin
    .from("recommendation_runs")
    .select("id")
    .eq("user_id", auth.user.id)
    .eq("algorithm_version", "deterministic-v1")
    .contains("context", { fingerprint })
    .gte("created_at", new Date(Date.now() - 15 * 60_000).toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (recent.error) {
    logger.error("recommendation.snapshot_recent_lookup_failed", {
      code: recent.error.code,
    });
    return NextResponse.json(
      { error: { code: "RECOMMENDATION_SAVE_FAILED" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  if (recent.data) {
    return NextResponse.json(
      { data: { runId: recent.data.id, reused: true } },
      { headers: { "cache-control": "no-store" } },
    );
  }
  const run = await admin
    .from("recommendation_runs")
    .insert({
      user_id: auth.user.id,
      algorithm_version: "deterministic-v1",
      context: { candidateCount: parsed.data.items.length, fingerprint },
    })
    .select("id")
    .single();
  if (run.error || !run.data) {
    logger.error("recommendation.snapshot_run_failed", {
      code: run.error?.code,
    });
    return NextResponse.json(
      { error: { code: "RECOMMENDATION_SAVE_FAILED" } },
      { status: 503 },
    );
  }
  if (usable.length > 0) {
    const items = await admin.from("recommendation_items").insert(
      usable.map((item, index) => ({
        run_id: run.data.id,
        game_id: gameIds.get(item.gameId)!,
        rank: index + 1,
        score: item.score,
        score_components: item.scoreComponents,
        reason_codes: item.reasonCodes,
      })),
    );
    if (items.error) {
      logger.error("recommendation.snapshot_items_failed", {
        code: items.error.code,
        itemCount: usable.length,
      });
      await admin.from("recommendation_runs").delete().eq("id", run.data.id);
      return NextResponse.json(
        { error: { code: "RECOMMENDATION_SAVE_FAILED" } },
        { status: 503 },
      );
    }
  }
  await admin.from("product_events").insert({
    user_id: auth.user.id,
    event_name: "recommendation_impression",
    properties: { runId: run.data.id, count: usable.length },
  });
  return NextResponse.json(
    { data: { runId: run.data.id } },
    { status: 201, headers: { "cache-control": "no-store" } },
  );
}
