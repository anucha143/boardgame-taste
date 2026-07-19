import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";

const BodySchema = z
  .object({
    gameId: z.number().int().positive(),
    feedback: z.enum(["not_interested", "save_for_later", "undo_not_interested"]),
  })
  .strict();

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json({ error: { code: "ORIGIN_REJECTED" } }, { status: 403 });
  }
  const auth = await getAuthenticatedUser();
  const admin = createAdminClient();
  if (!auth || !admin) {
    return NextResponse.json({ error: { code: "AUTH_REQUIRED" } }, { status: 401 });
  }
  let allowed = false;
  try {
    allowed = await consumeRateLimit(
      request,
      "recommendation-feedback",
      120,
      60 * 60 * 1_000,
    );
  } catch {
    return NextResponse.json(
      { error: { code: "FEEDBACK_RATE_LIMIT_UNAVAILABLE" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  if (!allowed) {
    return NextResponse.json(
      { error: { code: "FEEDBACK_RATE_LIMITED" } },
      {
        status: 429,
        headers: { "cache-control": "no-store", "retry-after": "3600" },
      },
    );
  }
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "FEEDBACK_INPUT_INVALID" } }, { status: 400 });
  }
  const game = await admin
    .from("games")
    .select("id")
    .eq("bgg_id", parsed.data.gameId)
    .maybeSingle();
  if (game.error || !game.data) {
    return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
  }
  const item = await admin
    .from("recommendation_items")
    .select("id,recommendation_runs!inner(user_id,created_at)")
    .eq("game_id", game.data.id)
    .eq("recommendation_runs.user_id", auth.user.id)
    .order("created_at", {
      referencedTable: "recommendation_runs",
      ascending: false,
    })
    .limit(1)
    .maybeSingle();
  if (item.error) {
    return NextResponse.json(
      { error: { code: "FEEDBACK_SAVE_FAILED" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  if (item.data) {
    const feedback = await admin.from("recommendation_feedback").insert({
      user_id: auth.user.id,
      recommendation_item_id: item.data.id,
      feedback: parsed.data.feedback,
    });
    if (feedback.error) {
      return NextResponse.json(
        { error: { code: "FEEDBACK_SAVE_FAILED" } },
        { status: 503, headers: { "cache-control": "no-store" } },
      );
    }
  }
  const event = await admin.from("product_events").insert({
    user_id: auth.user.id,
    event_name: "recommendation_feedback",
    properties: { gameId: parsed.data.gameId, feedback: parsed.data.feedback },
  });
  if (event.error) {
    logger.warn("recommendation.feedback_event_failed", {
      userId: auth.user.id,
      code: event.error.code,
    });
  }
  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
