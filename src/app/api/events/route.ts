import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { consumeRateLimit } from "@/lib/rate-limit.server";
import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";

const BodySchema = z
  .object({
    eventName: z.enum([
      "onboarding_completed",
      "search_completed",
      "game_detail_viewed",
      "library_status_changed",
      "play_logged",
      "recommendation_impression",
      "recommendation_feedback",
      "profile_shared",
    ]),
    properties: z
      .record(
        z.string().max(80),
        z.union([z.string().max(500), z.number().finite(), z.boolean(), z.null()]),
      )
      .default({}),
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
      "product-event",
      300,
      60 * 60 * 1_000,
    );
  } catch {
    return NextResponse.json(
      { error: { code: "EVENT_RATE_LIMIT_UNAVAILABLE" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  if (!allowed) {
    return NextResponse.json(
      { error: { code: "EVENT_RATE_LIMITED" } },
      {
        status: 429,
        headers: { "cache-control": "no-store", "retry-after": "3600" },
      },
    );
  }
  const parsed = BodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "EVENT_INPUT_INVALID" } }, { status: 400 });
  }
  const result = await admin.from("product_events").insert({
    user_id: auth.user.id,
    event_name: parsed.data.eventName,
    properties: parsed.data.properties,
  });
  return result.error
    ? NextResponse.json({ error: { code: "EVENT_SAVE_FAILED" } }, { status: 503 })
    : new NextResponse(null, { status: 204 });
}
