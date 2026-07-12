import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { CatalogError } from "@/modules/catalog/errors";
import { getCatalogService } from "@/modules/catalog/runtime.server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (query.length < 2 || query.length > 100) {
    return NextResponse.json(
      { error: { code: "CATALOG_INPUT_INVALID", message: "Query must contain 2–100 characters." }, requestId },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }

  const startedAt = performance.now();
  try {
    const result = await getCatalogService().search({ query, exact: false });
    logger.info("catalog.search.completed", {
      requestId,
      route: "/api/catalog/search",
      durationMs: Math.round(performance.now() - startedAt),
      cache: result.cache,
    });
    return NextResponse.json(
      { ...result, requestId },
      { headers: { "cache-control": "private, no-store", "x-request-id": requestId } },
    );
  } catch (error) {
    const code = error instanceof CatalogError ? error.code : "CATALOG_UNAVAILABLE";
    logger.error("catalog.search.failed", { requestId, route: "/api/catalog/search", code });
    return NextResponse.json(
      { error: { code, message: "Game search is temporarily unavailable." }, requestId },
      { status: 503, headers: { "cache-control": "no-store", "x-request-id": requestId } },
    );
  }
}
