import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { BggGameNotFoundError, CatalogError } from "@/modules/catalog/errors";
import { getCatalogService } from "@/modules/catalog/runtime.server";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ bggId: string }> },
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const { bggId: rawId } = await params;
  if (!/^\d+$/.test(rawId) || Number(rawId) < 1) {
    return NextResponse.json(
      { error: { code: "CATALOG_INPUT_INVALID", message: "Invalid game ID." }, requestId },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }
  try {
    const result = await getCatalogService().getGame({ bggId: Number(rawId) });
    return NextResponse.json(
      { ...result, requestId },
      { headers: { "cache-control": "private, no-store", "x-request-id": requestId } },
    );
  } catch (error) {
    const notFound = error instanceof BggGameNotFoundError;
    const code = error instanceof CatalogError ? error.code : "CATALOG_UNAVAILABLE";
    logger[notFound ? "warn" : "error"]("catalog.game.failed", {
      requestId,
      route: "/api/catalog/games/[bggId]",
      code,
    });
    return NextResponse.json(
      { error: { code, message: notFound ? "Game not found." : "Game details are temporarily unavailable." }, requestId },
      { status: notFound ? 404 : 503, headers: { "cache-control": "no-store", "x-request-id": requestId } },
    );
  }
}
