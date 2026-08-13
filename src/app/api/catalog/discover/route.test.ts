// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  class MockCatalogDiscoveryUnavailableError extends Error {}

  return {
    consumeRateLimit: vi.fn(),
    discover: vi.fn(),
    getCatalogDiscoveryRepository: vi.fn(),
    loggerInfo: vi.fn(),
    loggerWarn: vi.fn(),
    loggerError: vi.fn(),
    createAdminClient: vi.fn(),
    fulfillCatalogHydrationDemand: vi.fn(),
    getGames: vi.fn(),
    flags: {
      catalog_v2_search: true,
      catalog_demand_hydration: true,
    } as Record<string, boolean>,
    CatalogDiscoveryUnavailableError: MockCatalogDiscoveryUnavailableError,
  };
});

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return {
    ...actual,
    after: (callback: () => void | Promise<void>) => void callback(),
  };
});

vi.mock("@/lib/rate-limit.server", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
}));
vi.mock("@/modules/catalog/discovery-repository.server", () => ({
  CatalogDiscoveryUnavailableError: mocks.CatalogDiscoveryUnavailableError,
  getCatalogDiscoveryRepository: mocks.getCatalogDiscoveryRepository,
}));
vi.mock("@/lib/logger", () => ({
  logger: {
    info: mocks.loggerInfo,
    warn: mocks.loggerWarn,
    error: mocks.loggerError,
  },
}));
vi.mock("@/lib/supabase/admin.server", () => ({
  createAdminClient: mocks.createAdminClient,
}));
vi.mock("@/modules/catalog/hydration-queue.server", () => ({
  fulfillCatalogHydrationDemand: mocks.fulfillCatalogHydrationDemand,
}));
vi.mock("@/modules/catalog/runtime.server", () => ({
  getCatalogService: () => ({ getGames: mocks.getGames }),
}));
vi.mock("@/modules/catalog/rollout.server", () => ({
  isCatalogFeatureEnabled: (feature: string) => mocks.flags[feature] ?? false,
}));

import { GET } from "./route";

function request(
  query = "",
  requestId = "00000000-0000-4000-8000-000000000009",
) {
  return new NextRequest(
    `https://boardgame-taste.vercel.app/api/catalog/discover${query}`,
    {
      headers: { "x-request-id": requestId },
    },
  );
}

const payload = {
  items: [
    {
      bggId: 230802,
      type: "boardgame" as const,
      primaryName: "Azul",
      yearPublished: 2017,
      thumbnailUrl: null,
      imageUrl: null,
      minPlayers: 2,
      maxPlayers: 4,
      minPlaytimeMinutes: 30,
      maxPlaytimeMinutes: 45,
      bggRating: 7.7,
      complexityWeight: 1.76,
      categories: [],
      mechanics: [],
      bggUrl: "https://boardgamegeek.com/boardgame/230802",
      gameRank: 1,
      averageRating: 8.2,
      detailAvailable: true,
    },
  ],
  pageInfo: { nextCursor: null, hasNextPage: false },
  resultCount: 1,
  catalogSnapshotAt: "2026-08-04T00:00:00.000Z",
  detailFreshness: {
    newestAt: "2026-08-04T00:00:00.000Z",
    coverage: "full" as const,
  },
  coverage: "hydrated-subset" as const,
};

const repositoryResult = {
  payload,
  snapshotId: "00000000-0000-4000-8000-000000000002",
  pageType: "first-page" as const,
  cacheStrategy: "immutable-snapshot" as const,
};

describe("GET /api/catalog/discover", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.consumeRateLimit.mockResolvedValue(true);
    mocks.flags.catalog_v2_search = true;
    mocks.flags.catalog_demand_hydration = true;
    mocks.createAdminClient.mockReturnValue(null);
    mocks.fulfillCatalogHydrationDemand.mockResolvedValue({
      queued: 0,
      worker: null,
    });
    mocks.getGames.mockResolvedValue([]);
    mocks.getCatalogDiscoveryRepository.mockReturnValue({
      discover: mocks.discover,
    });
    mocks.discover.mockResolvedValue(repositoryResult);
  });

  it("fails closed without touching the repository when v2 search is disabled", async () => {
    mocks.flags.catalog_v2_search = false;

    const response = await GET(request("?q=azul"));

    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      error: { code: "CATALOG_V2_DISABLED" },
    });
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled();
    expect(mocks.discover).not.toHaveBeenCalled();
  });

  it("returns a bounded discovery payload with a request ID", async () => {
    const response = await GET(request("?q=azul&limit=12"));

    expect(response.status).toBe(200);
    expect(response.headers.get("x-request-id")).toBe(
      "00000000-0000-4000-8000-000000000009",
    );
    expect(response.headers.get("cache-control")).toContain("s-maxage=60");
    const responseBody = await response.json();
    expect(responseBody).toMatchObject({
      requestId: "00000000-0000-4000-8000-000000000009",
      resultCount: 1,
    });
    expect(responseBody).not.toHaveProperty("catalogSnapshotId");
    expect(mocks.loggerInfo).toHaveBeenCalledWith(
      "catalog.discover.completed",
      expect.objectContaining({
        catalogSnapshotId: "00000000-0000-4000-8000-000000000002",
        pageType: "first-page",
        cacheStrategy: "immutable-snapshot",
        queryLengthBucket: "4-10",
      }),
    );
    expect(JSON.stringify(mocks.loggerInfo.mock.calls)).not.toContain("azul");
    expect(mocks.discover).toHaveBeenCalledWith({
      q: "azul",
      sort: "relevance",
      limit: 12,
    });
  });

  it("rejects invalid input before consuming the rate limit", async () => {
    const response = await GET(request("?limit=49"));

    expect(response.status).toBe(400);
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled();
    expect(mocks.discover).not.toHaveBeenCalled();
  });

  it("does not cache or expose schema-invalid cursor input", async () => {
    const oversizedCursor = "s".repeat(2049);
    const response = await GET(
      request(`?cursor=${oversizedCursor}&limit=12&q=azul`),
    );

    expect(response.status).toBe(400);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled();
    expect(mocks.loggerWarn).toHaveBeenCalledWith(
      "catalog.discover.cursor_rejected",
      expect.objectContaining({
        queryLengthBucket: "4-10",
        sort: "relevance",
        limit: 12,
        durationMs: expect.any(Number),
        errorCode: "CATALOG_CURSOR_INVALID",
      }),
    );
    expect(JSON.stringify(mocks.loggerWarn.mock.calls)).not.toContain(
      oversizedCursor,
    );
  });

  it("does not allow shared caching for cursor pages", async () => {
    mocks.discover.mockResolvedValue({
      ...repositoryResult,
      pageType: "cursor-page",
    });

    const response = await GET(request("?cursor=opaque-signed-cursor"));

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("schedules missing detail hydration for cursor pages", async () => {
    const admin = {};
    mocks.createAdminClient.mockReturnValue(admin);
    mocks.discover.mockResolvedValue({
      ...repositoryResult,
      pageType: "cursor-page",
      payload: {
        ...payload,
        items: [{ ...payload.items[0], detailAvailable: false }],
      },
    });

    const response = await GET(request("?q=azul&cursor=opaque-signed-cursor"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.detailHydration).toEqual({
      status: "scheduled",
      candidateIds: [230802],
    });
    await vi.waitFor(() =>
      expect(mocks.fulfillCatalogHydrationDemand).toHaveBeenCalledWith(
        expect.objectContaining({
          admin,
          bggIds: [230802],
          source: "discover_page",
        }),
      ),
    );
  });

  it("enriches missing covers synchronously when demand hydration is off", async () => {
    mocks.flags.catalog_demand_hydration = false;
    const missingItems = Array.from({ length: 21 }, (_, index) => ({
      ...payload.items[0],
      bggId: 230802 + index,
      detailAvailable: false,
    }));
    mocks.discover.mockResolvedValue({
      ...repositoryResult,
      payload: {
        ...payload,
        items: missingItems,
      },
    });
    mocks.getGames.mockResolvedValue([
      {
        bggId: 230802,
        type: "boardgame",
        primaryName: "Azul",
        yearPublished: 2017,
        thumbnailUrl: "https://cf.geekdo-images.com/azul-small.jpg",
        bggUrl: "https://boardgamegeek.com/boardgame/230802",
        alternateNames: [],
        description: null,
        imageUrl: "https://cf.geekdo-images.com/azul.jpg",
        minPlayers: 2,
        maxPlayers: 4,
        minPlaytimeMinutes: 30,
        maxPlaytimeMinutes: 45,
        minAge: 8,
        bggRating: 7.7,
        bayesRating: 7.4,
        complexityWeight: 1.76,
        categories: [],
        mechanics: [],
      },
    ]);

    const response = await GET(request("?q=azul"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.getGames).toHaveBeenNthCalledWith(
      1,
      missingItems.slice(0, 20).map((item) => ({ bggId: item.bggId })),
    );
    expect(mocks.getGames).toHaveBeenNthCalledWith(
      2,
      missingItems.slice(20).map((item) => ({ bggId: item.bggId })),
    );
    expect(body.items[0]).toMatchObject({
      imageUrl: "https://cf.geekdo-images.com/azul.jpg",
      thumbnailUrl: "https://cf.geekdo-images.com/azul-small.jpg",
      detailAvailable: true,
    });
    expect(body.detailHydration.status).toBe("idle");
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("continues enriching later batches when an earlier BGG batch fails", async () => {
    mocks.flags.catalog_demand_hydration = false;
    const missingItems = Array.from({ length: 21 }, (_, index) => ({
      ...payload.items[0],
      bggId: 230802 + index,
      detailAvailable: false,
    }));
    mocks.discover.mockResolvedValue({
      ...repositoryResult,
      payload: { ...payload, items: missingItems },
    });
    mocks.getGames
      .mockRejectedValueOnce(new Error("BGG batch failed"))
      .mockResolvedValueOnce([
        {
          bggId: missingItems[20].bggId,
          type: "boardgame",
          primaryName: "Recovered cover",
          yearPublished: 2026,
          thumbnailUrl: "https://cf.geekdo-images.com/recovered-small.jpg",
          bggUrl: `https://boardgamegeek.com/boardgame/${missingItems[20].bggId}`,
          alternateNames: [],
          description: null,
          imageUrl: "https://cf.geekdo-images.com/recovered.jpg",
          minPlayers: 2,
          maxPlayers: 4,
          minPlaytimeMinutes: 30,
          maxPlaytimeMinutes: 45,
          minAge: 8,
          bggRating: 7,
          bayesRating: 6,
          complexityWeight: 2,
          categories: [],
          mechanics: [],
        },
      ]);

    const response = await GET(request("?q=recovered"));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.getGames).toHaveBeenCalledTimes(2);
    expect(body.items[20]).toMatchObject({
      imageUrl: "https://cf.geekdo-images.com/recovered.jpg",
      detailAvailable: true,
    });
    expect(mocks.loggerWarn).toHaveBeenCalledWith(
      "catalog.discover.synchronous_enrichment_failed",
      expect.objectContaining({ batchNumber: 1, candidateCount: 20 }),
    );
  });

  it("returns 429 when the discovery bucket is exhausted", async () => {
    mocks.consumeRateLimit.mockResolvedValue(false);

    const response = await GET(request("?q=azul"));

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
    expect(mocks.discover).not.toHaveBeenCalled();
  });

  it("maps cursor errors to a safe client error", async () => {
    const { CatalogDiscoveryCursorError } =
      await import("@/modules/catalog/discovery-cursor.server");
    mocks.discover.mockRejectedValue(new CatalogDiscoveryCursorError());

    const response = await GET(request("?cursor=bad"));

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      error: { code: "CATALOG_INPUT_INVALID" },
    });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(mocks.loggerWarn).toHaveBeenCalledWith(
      "catalog.discover.cursor_rejected",
      expect.objectContaining({
        pageType: "cursor-page",
        errorCode: "CATALOG_CURSOR_INVALID",
      }),
    );
    expect(JSON.stringify(mocks.loggerWarn.mock.calls)).not.toContain("bad");
  });

  it("does not expose repository failure details", async () => {
    mocks.discover.mockRejectedValue(
      new Error("internal snapshot connection secret"),
    );

    const response = await GET(request("?q=azul"));

    expect(response.status).toBe(503);
    const body = await response.json();
    expect(body.error.message).not.toContain("snapshot connection secret");
    expect(JSON.stringify(mocks.loggerError.mock.calls)).not.toContain(
      "snapshot connection secret",
    );
  });
});
