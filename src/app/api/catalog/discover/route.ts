import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import {
  CatalogDiscoveryRequestSchema,
  CatalogDiscoveryResultSchema,
  type CatalogDiscoveryResult,
} from "@/modules/catalog/discovery-contract";
import {
  CatalogDiscoveryUnavailableError,
  getCatalogDiscoveryRepository,
} from "@/modules/catalog/discovery-repository.server";
import { CatalogDiscoveryCursorError } from "@/modules/catalog/discovery-cursor.server";
import type { CatalogGameDetail } from "@/modules/catalog/dto";
import { fulfillCatalogHydrationDemand } from "@/modules/catalog/hydration-queue.server";
import { isCatalogFeatureEnabled } from "@/modules/catalog/rollout.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";
import {
  bucketCatalogQueryLength,
  bucketCatalogResultCount,
  catalogSnapshotAgeSeconds,
} from "@/modules/catalog/telemetry";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const requestStartedAt = performance.now();
  const requestId = requestIdFrom(request);
  if (!isCatalogFeatureEnabled("catalog_v2_search")) {
    logger.info("catalog.discover.disabled", {
      requestId,
      route: "/api/catalog/discover",
    });
    return NextResponse.json(
      {
        error: {
          code: "CATALOG_V2_DISABLED",
          message: "Catalog discovery is not enabled for this deployment.",
        },
        requestId,
      },
      {
        status: 404,
        headers: { "cache-control": "no-store", "x-request-id": requestId },
      },
    );
  }
  const parsedRequest = CatalogDiscoveryRequestSchema.safeParse(
    Object.fromEntries(request.nextUrl.searchParams.entries()),
  );
  if (!parsedRequest.success) {
    const cursorRequest = request.nextUrl.searchParams.has("cursor");
    if (cursorRequest) {
      const rawLimit = Number(request.nextUrl.searchParams.get("limit"));
      const rawSort = request.nextUrl.searchParams.get("sort");
      const safeSort = [
        "relevance",
        "rank",
        "rating",
        "name",
        "year",
        "complexity",
      ].includes(rawSort ?? "")
        ? rawSort
        : "relevance";
      logger.warn("catalog.discover.cursor_rejected", {
        requestId,
        route: "/api/catalog/discover",
        queryLengthBucket: bucketCatalogQueryLength(
          (request.nextUrl.searchParams.get("q") ?? "").length,
        ),
        sort: safeSort ?? "relevance",
        pageType: "cursor-page",
        cacheStrategy: "private-no-store",
        limit:
          Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 48
            ? rawLimit
            : undefined,
        errorCode: "CATALOG_CURSOR_INVALID",
        durationMs: Math.round(performance.now() - requestStartedAt),
      });
    }
    return NextResponse.json(
      {
        error: {
          code: "CATALOG_INPUT_INVALID",
          message: "The catalog discovery query is invalid.",
        },
        requestId,
      },
      {
        status: 400,
        headers: {
          ...(cursorRequest ? { "cache-control": "no-store" } : {}),
          "x-request-id": requestId,
        },
      },
    );
  }

  try {
    if (!(await consumeRateLimit(request, "catalog-discover", 60, 60_000))) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many catalog queries. Try again shortly.",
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
          message: "Catalog discovery is temporarily unavailable.",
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
    const repositoryResult = await getCatalogDiscoveryRepository().discover(
      parsedRequest.data,
    );
    const demandHydrationEnabled = isCatalogFeatureEnabled(
      "catalog_demand_hydration",
    );
    const missingDetailIds = repositoryResult.payload.items
      .filter((item) => !item.detailAvailable)
      .map((item) => item.bggId);
    const hydrationIds = missingDetailIds.slice(0, 12);
    const admin =
      hydrationIds.length > 0 && demandHydrationEnabled
        ? createAdminClient()
        : null;
    let items = repositoryResult.payload.items;
    if (missingDetailIds.length > 0 && !demandHydrationEnabled) {
      const details: CatalogGameDetail[] = [];
      for (let offset = 0; offset < missingDetailIds.length; offset += 20) {
        const batchIds = missingDetailIds.slice(offset, offset + 20);
        try {
          details.push(
            ...(await getCatalogService().getGames(
              batchIds.map((bggId) => ({ bggId })),
            )),
          );
        } catch (error) {
          logger.warn("catalog.discover.synchronous_enrichment_failed", {
            requestId,
            candidateCount: batchIds.length,
            batchNumber: Math.floor(offset / 20) + 1,
            code: error instanceof Error ? error.name : "unknown",
          });
        }
      }
      items = mergeDiscoveryDetails(items, details);
    }
    const response = CatalogDiscoveryResultSchema.parse({
      ...repositoryResult.payload,
      items,
      detailHydration: {
        status: admin ? "scheduled" : "idle",
        candidateIds: admin ? hydrationIds : [],
      },
      requestId,
    });
    logger.info("catalog.discover.completed", {
      requestId,
      route: "/api/catalog/discover",
      queryLengthBucket: bucketCatalogQueryLength(parsedRequest.data.q.length),
      matchMode: parsedRequest.data.q ? "title-search" : "browse",
      sort: parsedRequest.data.sort,
      limit: parsedRequest.data.limit,
      resultCountBucket: bucketCatalogResultCount(response.resultCount),
      noResults: response.resultCount === 0,
      catalogSnapshotId: repositoryResult.snapshotId,
      catalogSnapshotAt: response.catalogSnapshotAt,
      snapshotAgeSeconds: catalogSnapshotAgeSeconds(response.catalogSnapshotAt),
      pageType: repositoryResult.pageType,
      cacheStrategy: repositoryResult.cacheStrategy,
      hydrationScheduled: Boolean(admin),
      durationMs: Math.round(performance.now() - startedAt),
    });
    const cacheControl =
      repositoryResult.pageType === "cursor-page" ||
      admin ||
      missingDetailIds.length > 0
        ? "private, no-store"
        : "public, max-age=0, s-maxage=60, stale-while-revalidate=300";
    if (admin) {
      after(async () => {
        try {
          const hydration = await fulfillCatalogHydrationDemand({
            admin,
            service: getCatalogService(),
            bggIds: hydrationIds,
            source: parsedRequest.data.cursor
              ? "discover_page"
              : "discover_first_page",
          });
          logger.info("catalog.discover.background_hydration", {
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
          logger.warn("catalog.discover.background_hydration_failed", {
            requestId,
            code: error instanceof Error ? error.name : "unknown",
          });
        }
      });
    }
    return NextResponse.json(response, {
      headers: {
        "cache-control": cacheControl,
        "x-request-id": requestId,
      },
    });
  } catch (error) {
    if (error instanceof CatalogDiscoveryCursorError) {
      logger.warn("catalog.discover.cursor_rejected", {
        requestId,
        route: "/api/catalog/discover",
        queryLengthBucket: bucketCatalogQueryLength(
          parsedRequest.data.q.length,
        ),
        sort: parsedRequest.data.sort,
        limit: parsedRequest.data.limit,
        pageType: "cursor-page",
        cacheStrategy: "private-no-store",
        durationMs: Math.round(performance.now() - startedAt),
        errorCode: "CATALOG_CURSOR_INVALID",
      });
      return NextResponse.json(
        {
          error: {
            code: "CATALOG_INPUT_INVALID",
            message: "The catalog discovery cursor is invalid or expired.",
          },
          requestId,
        },
        {
          status: 400,
          headers: { "cache-control": "no-store", "x-request-id": requestId },
        },
      );
    }

    logger.error("catalog.discover.failed", {
      requestId,
      route: "/api/catalog/discover",
      queryLengthBucket: bucketCatalogQueryLength(parsedRequest.data.q.length),
      sort: parsedRequest.data.sort,
      durationMs: Math.round(performance.now() - startedAt),
      catalogSnapshotId:
        error instanceof CatalogDiscoveryUnavailableError
          ? error.snapshotId
          : undefined,
      pageType: parsedRequest.data.cursor ? "cursor-page" : "first-page",
      cacheStrategy: "immutable-snapshot",
      errorCode:
        error instanceof CatalogDiscoveryUnavailableError
          ? "CATALOG_DISCOVERY_UNAVAILABLE"
          : "CATALOG_DISCOVERY_FAILED",
    });
    return NextResponse.json(
      {
        error: {
          code:
            error instanceof CatalogDiscoveryUnavailableError
              ? "CATALOG_DISCOVERY_UNAVAILABLE"
              : "CATALOG_DISCOVERY_FAILED",
          message: "Game discovery is temporarily unavailable.",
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

function mergeDiscoveryDetails(
  items: CatalogDiscoveryResult["items"],
  details: CatalogGameDetail[],
) {
  const detailById = new Map(details.map((detail) => [detail.bggId, detail]));
  return items.map((item) => {
    const detail = detailById.get(item.bggId);
    if (!detail) return item;
    return {
      ...item,
      type: detail.type,
      primaryName: detail.primaryName,
      yearPublished: detail.yearPublished,
      thumbnailUrl: detail.thumbnailUrl,
      imageUrl: detail.imageUrl,
      minPlayers: detail.minPlayers,
      maxPlayers: detail.maxPlayers,
      minPlaytimeMinutes: detail.minPlaytimeMinutes,
      maxPlaytimeMinutes: detail.maxPlaytimeMinutes,
      bggRating: detail.bggRating,
      complexityWeight: detail.complexityWeight,
      categories: detail.categories,
      mechanics: detail.mechanics,
      detailAvailable: true,
    };
  });
}

function requestIdFrom(request: NextRequest) {
  const candidate = request.headers.get("x-request-id");
  return candidate && z.uuid().safeParse(candidate).success
    ? candidate
    : crypto.randomUUID();
}
