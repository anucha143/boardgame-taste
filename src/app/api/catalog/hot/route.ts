import { NextRequest, NextResponse } from "next/server";
import { CatalogError } from "@/modules/catalog/errors";
import { getCatalogService } from "@/modules/catalog/runtime.server";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  try {
    const result = await getCatalogService().hot({ type: "boardgame" });
    return NextResponse.json(
      { ...result, requestId },
      { headers: { "cache-control": "private, no-store", "x-request-id": requestId } },
    );
  } catch (error) {
    const code = error instanceof CatalogError ? error.code : "CATALOG_UNAVAILABLE";
    return NextResponse.json(
      { error: { code, message: "Trending games are temporarily unavailable." }, requestId },
      { status: 503, headers: { "cache-control": "no-store", "x-request-id": requestId } },
    );
  }
}
