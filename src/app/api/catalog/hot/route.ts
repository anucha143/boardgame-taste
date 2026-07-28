import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import type { CatalogGameDetail } from "@/modules/catalog/dto";
import { getCatalogErrorTelemetry } from "@/modules/catalog/errors";
import { getCatalogService } from "@/modules/catalog/runtime.server";
import {
  DISCOVERY_ENRICHMENT_LIMIT,
  toHotPreview,
} from "@/modules/catalog/search-preview";

export const runtime = "nodejs";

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
    let details: CatalogGameDetail[] = [];
    try {
      details = await service.getGames(
        result.data.games
          .slice(0, DISCOVERY_ENRICHMENT_LIMIT)
          .map((game) => ({ bggId: game.bggId })),
      );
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
