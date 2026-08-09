import { after, NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import type { CatalogGameDetail } from "@/modules/catalog/dto";
import { getCatalogErrorTelemetry } from "@/modules/catalog/errors";
import { fulfillCatalogHydrationDemand } from "@/modules/catalog/hydration-queue.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";
import {
  buildPreviewResult,
  DISCOVERY_ENRICHMENT_LIMIT,
  rankSearchResults,
} from "@/modules/catalog/search-preview";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 100) {
    return NextResponse.json(
      {
        error: {
          code: "CATALOG_INPUT_INVALID",
          message: "Query must contain 2–100 characters.",
        },
        requestId,
      },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }

  try {
    if (!(await consumeRateLimit(request, "catalog-search", 60, 60_000))) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many searches. Try again shortly.",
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
          message: "Game search is temporarily unavailable.",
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
    const result = await service.search({ query, exact: false });
    const ranked = rankSearchResults(result.data.games, query).slice(0, 50);
    const hydrationIds = ranked
      .slice(0, DISCOVERY_ENRICHMENT_LIMIT)
      .map((game) => game.bggId);
    const admin = createAdminClient();
    let details: CatalogGameDetail[] = [];
    try {
      if (admin) {
        details = (
          await service.getCachedGames(hydrationIds.map((bggId) => ({ bggId })))
        ).map((cached) => cached.data);
        after(async () => {
          try {
            await fulfillCatalogHydrationDemand({
              admin,
              service,
              bggIds: hydrationIds,
              source: "discover_first_page",
            });
          } catch (error) {
            logger.warn("catalog.search.background_hydration_failed", {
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
      const telemetry = getCatalogErrorTelemetry(error);
      logger.warn("catalog.search.enrichment_failed", {
        requestId,
        route: "/api/catalog/search",
        ...telemetry,
      });
    }
    const data = buildPreviewResult(ranked, details);
    logger.info("catalog.search.completed", {
      requestId,
      route: "/api/catalog/search",
      durationMs: Math.round(performance.now() - startedAt),
      cache: result.cache,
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
    logger.error("catalog.search.failed", {
      requestId,
      route: "/api/catalog/search",
      durationMs: Math.round(performance.now() - startedAt),
      ...telemetry,
    });
    return NextResponse.json(
      {
        error: {
          code: telemetry.code,
          message: "Game search is temporarily unavailable.",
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
