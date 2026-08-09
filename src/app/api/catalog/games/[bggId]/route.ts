import { after, NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import {
  BggGameNotFoundError,
  getCatalogErrorTelemetry,
} from "@/modules/catalog/errors";
import { fulfillCatalogHydrationDemand } from "@/modules/catalog/hydration-queue.server";
import { getActiveCatalogIndexGame } from "@/modules/catalog/index-item.server";
import { isCatalogFeatureEnabled } from "@/modules/catalog/rollout.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ bggId: string }> },
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const { bggId: rawId } = await params;
  if (!/^\d+$/.test(rawId) || Number(rawId) < 1) {
    return NextResponse.json(
      {
        error: { code: "CATALOG_INPUT_INVALID", message: "Invalid game ID." },
        requestId,
      },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }
  try {
    if (!(await consumeRateLimit(request, "catalog-game", 120, 60_000))) {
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
          message: "Game details are temporarily unavailable.",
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
    const bggId = Number(rawId);
    const service = getCatalogService();
    const admin = createAdminClient();
    const demandHydrationEnabled = isCatalogFeatureEnabled(
      "catalog_demand_hydration",
    );
    const result =
      env.APP_DATA_MODE === "supabase" && demandHydrationEnabled
        ? await service.getCachedGame({ bggId })
        : await service.getGame({ bggId });
    if (!result && admin && demandHydrationEnabled) {
      const game = await getActiveCatalogIndexGame(admin, bggId);
      if (!game) throw new BggGameNotFoundError();
      scheduleDetailHydration(admin, bggId, requestId);
      logger.info("catalog.game.hydration_pending", {
        requestId,
        route: "/api/catalog/games/[bggId]",
        durationMs: Math.round(performance.now() - startedAt),
      });
      return NextResponse.json(
        { status: "hydrating", data: game, requestId },
        {
          status: 202,
          headers: {
            "cache-control": "private, no-store",
            "retry-after": "2",
            "x-request-id": requestId,
          },
        },
      );
    }
    if (!result) throw new Error("Catalog storage is unavailable.");
    if (result.cache === "stale" && admin && demandHydrationEnabled) {
      scheduleDetailHydration(admin, bggId, requestId);
    }
    logger.info("catalog.game.completed", {
      requestId,
      route: "/api/catalog/games/[bggId]",
      durationMs: Math.round(performance.now() - startedAt),
      cache: result.cache,
    });
    return NextResponse.json(
      { ...result, requestId },
      {
        headers: {
          "cache-control": "private, no-store",
          "x-request-id": requestId,
        },
      },
    );
  } catch (error) {
    const notFound = error instanceof BggGameNotFoundError;
    const telemetry = getCatalogErrorTelemetry(error);
    logger[notFound ? "warn" : "error"]("catalog.game.failed", {
      requestId,
      route: "/api/catalog/games/[bggId]",
      durationMs: Math.round(performance.now() - startedAt),
      ...telemetry,
    });
    return NextResponse.json(
      {
        error: {
          code: telemetry.code,
          message: notFound
            ? "Game not found."
            : "Game details are temporarily unavailable.",
        },
        requestId,
      },
      {
        status: notFound ? 404 : 503,
        headers: { "cache-control": "no-store", "x-request-id": requestId },
      },
    );
  }
}

function scheduleDetailHydration(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
  bggId: number,
  requestId: string,
) {
  after(async () => {
    try {
      await fulfillCatalogHydrationDemand({
        admin,
        service: getCatalogService(),
        bggIds: [bggId],
        source: "detail_open",
      });
    } catch (error) {
      logger.warn("catalog.game.background_hydration_failed", {
        requestId,
        code: error instanceof Error ? error.name : "unknown",
      });
    }
  });
}
