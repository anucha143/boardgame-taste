import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { fulfillCatalogHydrationDemand } from "@/modules/catalog/hydration-queue.server";
import { isCatalogFeatureEnabled } from "@/modules/catalog/rollout.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";

export const runtime = "nodejs";
export const maxDuration = 30;

const HydrationRequestSchema = z
  .object({
    bggId: z.number().int().positive().safe(),
    source: z.literal("library"),
  })
  .strict();

export async function POST(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (!isSameOriginMutation(request)) {
    return response("HYDRATION_ORIGIN_REJECTED", 403, requestId);
  }
  if (!isCatalogFeatureEnabled("catalog_demand_hydration")) {
    return response("CATALOG_HYDRATION_DISABLED", 404, requestId);
  }

  try {
    if (!(await consumeRateLimit(request, "catalog-hydration", 30, 60_000))) {
      return NextResponse.json(
        { error: { code: "RATE_LIMITED" }, requestId },
        {
          status: 429,
          headers: {
            "cache-control": "no-store",
            "retry-after": "60",
            "x-request-id": requestId,
          },
        },
      );
    }
  } catch {
    return response("RATE_LIMIT_UNAVAILABLE", 503, requestId);
  }

  const parsed = HydrationRequestSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success) {
    return response("CATALOG_INPUT_INVALID", 400, requestId);
  }

  const admin = createAdminClient();
  if (admin) {
    after(async () => {
      try {
        const hydration = await fulfillCatalogHydrationDemand({
          admin,
          service: getCatalogService(),
          bggIds: [parsed.data.bggId],
          source: "library",
        });
        logger.info("catalog.library.background_hydration", {
          requestId,
          queued: hydration.queued,
          claimed: hydration.worker?.claimed ?? 0,
          succeeded: hydration.worker?.succeeded ?? 0,
          retryable: hydration.worker?.retryable ?? 0,
          failed: hydration.worker?.failed ?? 0,
          freshCacheHits: hydration.worker?.freshCacheHits ?? 0,
          refreshedDetails: hydration.worker?.refreshedDetails ?? 0,
          staleFallbacks: hydration.worker?.staleFallbacks ?? 0,
        });
      } catch (error) {
        logger.warn("catalog.library.background_hydration_failed", {
          requestId,
          code: error instanceof Error ? error.name : "unknown",
        });
      }
    });
  }

  return NextResponse.json(
    { accepted: true, requestId },
    {
      status: 202,
      headers: { "cache-control": "no-store", "x-request-id": requestId },
    },
  );
}

function response(code: string, status: number, requestId: string) {
  return NextResponse.json(
    { error: { code }, requestId },
    {
      status,
      headers: { "cache-control": "no-store", "x-request-id": requestId },
    },
  );
}
