import { after, NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { listIndexedGames } from "@/modules/catalog/browse.server";
import { LEGACY_CATALOG_RESPONSE_HEADERS } from "@/modules/catalog/compatibility";
import { DemoCatalogSource } from "@/modules/catalog/demo-source";
import { hydrateDiscoveryCatalog } from "@/modules/catalog/discovery-index.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";
import { toPreview } from "@/modules/catalog/search-preview";
import { bucketCatalogResultCount } from "@/modules/catalog/telemetry";
import { DEMO_GAMES } from "@/modules/demo/data";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  try {
    if (!(await consumeRateLimit(request, "catalog-browse", 60, 60_000))) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many browse requests. Try again shortly.",
          },
          requestId,
        },
        {
          status: 429,
          headers: {
            ...LEGACY_CATALOG_RESPONSE_HEADERS,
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
          message: "Game browsing is temporarily unavailable.",
        },
        requestId,
      },
      {
        status: 503,
        headers: {
          ...LEGACY_CATALOG_RESPONSE_HEADERS,
          "cache-control": "no-store",
          "x-request-id": requestId,
        },
      },
    );
  }

  const startedAt = performance.now();
  try {
    let games;
    let fetchedAt;
    let expanding = false;
    if (env.APP_DATA_MODE === "supabase") {
      const admin = createAdminClient();
      if (!admin) throw new Error("Supabase catalog index is not configured.");
      const indexed = await listIndexedGames(admin);
      if (indexed.games.length < 120) {
        expanding = true;
        const existingIds = new Set(indexed.games.map((game) => game.bggId));
        after(async () => {
          const hydration = await hydrateDiscoveryCatalog(
            getCatalogService(),
            existingIds,
            2,
          );
          logger.info("catalog.browse.background_hydration", {
            requestId,
            ...hydration,
          });
        });
      }
      games = indexed.games;
      fetchedAt = indexed.fetchedAt;
    } else {
      const source = new DemoCatalogSource();
      const details = await source.getGames(
        DEMO_GAMES.map((game) => ({ bggId: game.bggId })),
      );
      games = details.map((game) => toPreview(game, game));
      fetchedAt = new Date().toISOString();
    }

    logger.info("catalog.browse.completed", {
      requestId,
      route: "/api/catalog/browse",
      resultCountBucket: bucketCatalogResultCount(games.length),
      noResults: games.length === 0,
      compatibility: "legacy",
      durationMs: Math.round(performance.now() - startedAt),
    });
    return NextResponse.json(
      {
        data: { games, expanding },
        cache: "indexed",
        fetchedAt,
        requestId,
      },
      {
        headers: {
          ...LEGACY_CATALOG_RESPONSE_HEADERS,
          "cache-control": "private, no-store",
          "x-request-id": requestId,
        },
      },
    );
  } catch (error) {
    logger.error("catalog.browse.failed", {
      requestId,
      route: "/api/catalog/browse",
      durationMs: Math.round(performance.now() - startedAt),
      compatibility: "legacy",
      code: error instanceof Error ? error.name : "unknown",
    });
    return NextResponse.json(
      {
        error: {
          code: "CATALOG_BROWSE_UNAVAILABLE",
          message: "Game browsing is temporarily unavailable.",
        },
        requestId,
      },
      {
        status: 503,
        headers: {
          ...LEGACY_CATALOG_RESPONSE_HEADERS,
          "cache-control": "no-store",
          "x-request-id": requestId,
        },
      },
    );
  }
}
