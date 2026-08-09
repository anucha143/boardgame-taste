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
    flags: {
      catalog_v2_search: true,
      catalog_demand_hydration: true,
    } as Record<string, boolean>,
    CatalogDiscoveryUnavailableError: MockCatalogDiscoveryUnavailableError,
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
