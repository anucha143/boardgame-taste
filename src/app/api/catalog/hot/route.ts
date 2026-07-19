import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { getCatalogErrorTelemetry } from "@/modules/catalog/errors";
import { getCatalogService } from "@/modules/catalog/runtime.server";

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
    const result = await getCatalogService().hot({ type: "boardgame" });
    logger.info("catalog.hot.completed", {
      requestId,
      route: "/api/catalog/hot",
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
