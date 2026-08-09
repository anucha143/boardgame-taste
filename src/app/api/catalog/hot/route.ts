import { after, NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import type { CatalogGameDetail } from "@/modules/catalog/dto";
import { getCatalogErrorTelemetry } from "@/modules/catalog/errors";
import { fulfillCatalogHydrationDemand } from "@/modules/catalog/hydration-queue.server";
import { isCatalogFeatureEnabled } from "@/modules/catalog/rollout.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";
import {
  DISCOVERY_ENRICHMENT_LIMIT,
  toHotPreview,
} from "@/modules/catalog/search-preview";
import { bucketCatalogResultCount } from "@/modules/catalog/telemetry";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  try {
    if (!(await consumeRateLimit(request, "catalog-hot", 30, 60_000))) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many requests. Try again shortly.",
          },
          requestId,
        },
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
    return NextResponse.json(
      {
        error: {
          code: "RATE_LIMIT_UNAVAILABLE",
          message: "Trending games are temporarily unavailable.",
        },
        requestId,
      },
      {
        status: 503,
        headers: { "cache-control": "no-store", "x-request-id": requestId },
      },
    );
  }
  const startedAt = performance.now();
  try {
    const service = getCatalogService();
    const result = await service.hot({ type: "boardgame" });
    const hydrationIds = result.data.games
      .slice(0, DISCOVERY_ENRICHMENT_LIMIT)
      .map((game) => game.bggId);
    const admin = createAdminClient();
    let details: CatalogGameDetail[] = [];
    try {
      if (admin && isCatalogFeatureEnabled("catalog_demand_hydration")) {
        details = (
          await service.getCachedGames(hydrationIds.map((bggId) => ({ bggId })))
        ).map((cached) => cached.data);
        after(async () => {
          try {
            const hydration = await fulfillCatalogHydrationDemand({
              admin,
              service,
              bggIds: hydrationIds,
              source: "hot",
            });
            logger.info("catalog.hot.background_hydration", {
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
            logger.warn("catalog.hot.background_hydration_failed", {
              requestId,
              code: error instanceof Error ? error.name : "unknown",
            });
          }
        });
      } else {
        details = await service.getGames(
          hydrationIds.map((bggId) => ({ bggId })),
        );
      }
    } catch (error) {
      logger.warn("catalog.hot.enrichment_failed", {
        requestId,
        route: "/api/catalog/hot",
        ...getCatalogErrorTelemetry(error),
      });
    }
    const detailById = new Map(details.map((game) => [game.bggId, game]));
    const data = {
      games: result.data.games.map((game) =>
        toHotPreview(game, detailById.get(game.bggId)),
      ),
    };
    logger.info("catalog.hot.completed", {
      requestId,
      route: "/api/catalog/hot",
      durationMs: Math.round(performance.now() - startedAt),
      cache: result.cache,
      resultCountBucket: bucketCatalogResultCount(data.games.length),
      noResults: data.games.length === 0,
    });
    return NextResponse.json(
      { ...result, data, requestId },
      {
        headers: {
          "cache-control": "private, no-store",
          "x-request-id": requestId,
        },
      },
    );
  } catch (error) {
    const telemetry = getCatalogErrorTelemetry(error);
    logger.error("catalog.hot.failed", {
      requestId,
      route: "/api/catalog/hot",
      durationMs: Math.round(performance.now() - startedAt),
      ...telemetry,
    });
    return NextResponse.json(
      {
        error: {
          code: telemetry.code,
          message: "Trending games are temporarily unavailable.",
        },
        requestId,
      },
      {
        status: 503,
        headers: { "cache-control": "no-store", "x-request-id": requestId },
      },
    );
  }
}
