import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";
import { prepareAccountPreferenceTaxonomies } from "@/modules/account/repository.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PreferenceRequestSchema = z
  .object({
    favoriteMechanics: z.array(z.string().trim().min(1).max(300)).max(30),
    favoriteCategories: z.array(z.string().trim().min(1).max(300)).max(30),
  })
  .strict();

const responseHeaders = { "cache-control": "no-store, max-age=0" };

function errorResponse(code: string, status: number, requestId: string) {
  return NextResponse.json(
    { error: { code }, requestId },
    {
      status,
      headers: { ...responseHeaders, "x-request-id": requestId },
    },
  );
}

export async function POST(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (!isSameOriginMutation(request)) {
    return errorResponse("ORIGIN_REJECTED", 403, requestId);
  }

  const auth = await getAuthenticatedUser();
  if (!auth) return errorResponse("AUTH_REQUIRED", 401, requestId);

  try {
    if (!(await consumeRateLimit(request, "catalog-preferences", 30, 60_000))) {
      return errorResponse("RATE_LIMITED", 429, requestId);
    }
  } catch {
    return errorResponse("RATE_LIMIT_UNAVAILABLE", 503, requestId);
  }

  const parsed = PreferenceRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return errorResponse("CATALOG_INPUT_INVALID", 400, requestId);
  }

  const admin = createAdminClient();
  if (!admin) return errorResponse("SERVICE_UNAVAILABLE", 503, requestId);

  try {
    await prepareAccountPreferenceTaxonomies(admin, parsed.data);
    return NextResponse.json(
      { prepared: true, requestId },
      { headers: { ...responseHeaders, "x-request-id": requestId } },
    );
  } catch (error) {
    logger.warn("catalog.preferences.prepare_failed", {
      requestId,
      userId: auth.user.id,
      code: error instanceof Error ? error.name : "unknown",
    });
    return errorResponse("CATALOG_PREFERENCES_UNAVAILABLE", 503, requestId);
  }
}
