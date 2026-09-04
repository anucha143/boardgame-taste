// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  after: vi.fn(),
  consumeRateLimit: vi.fn(),
  createAdminClient: vi.fn(),
  fulfillCatalogHydrationDemand: vi.fn(),
  getActiveCatalogIndexGame: vi.fn(),
  getCachedGame: vi.fn(),
  getGame: vi.fn(),
  loggerInfo: vi.fn(),
  loggerWarn: vi.fn(),
  loggerError: vi.fn(),
}));

vi.mock("next/server", async (importOriginal) => {
  const actual = await importOriginal<typeof import("next/server")>();
  return { ...actual, after: mocks.after };
});
vi.mock("@/lib/env", () => ({ env: { APP_DATA_MODE: "supabase" } }));
vi.mock("@/lib/rate-limit.server", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
}));
vi.mock("@/lib/supabase/admin.server", () => ({
  createAdminClient: mocks.createAdminClient,
}));
vi.mock("@/modules/catalog/hydration-queue.server", () => ({
  fulfillCatalogHydrationDemand: mocks.fulfillCatalogHydrationDemand,
}));
vi.mock("@/modules/catalog/index-item.server", () => ({
  getActiveCatalogIndexGame: mocks.getActiveCatalogIndexGame,
}));
vi.mock("@/modules/catalog/runtime.server", () => ({
  getCatalogService: () => ({
    getCachedGame: mocks.getCachedGame,
    getGame: mocks.getGame,
  }),
}));
vi.mock("@/lib/logger", () => ({
  logger: {
    info: mocks.loggerInfo,
    warn: mocks.loggerWarn,
    error: mocks.loggerError,
  },
}));

import { GET } from "./route";

function request() {
  return new NextRequest(
    "https://boardgametaste.example/api/catalog/games/910000001",
    { headers: { "x-request-id": "00000000-0000-4000-8000-000000000010" } },
  );
}

describe("GET /api/catalog/games/[bggId]", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.consumeRateLimit.mockResolvedValue(true);
    mocks.createAdminClient.mockReturnValue({});
    mocks.after.mockImplementation((callback: () => unknown) => {
      void callback();
    });
    mocks.fulfillCatalogHydrationDemand.mockResolvedValue({
      queued: 1,
      worker: null,
    });
    mocks.getCachedGame.mockResolvedValue(null);
    mocks.getActiveCatalogIndexGame.mockResolvedValue({
      bggId: 910000001,
      primaryName: "New catalog game",
      gameRank: 42,
      averageRating: 7.8,
      sourceFetchedAt: "2026-08-10T00:00:00.000Z",
    });
  });

  it("returns lightweight data immediately and schedules detail hydration", async () => {
    const response = await GET(request(), {
      params: Promise.resolve({ bggId: "910000001" }),
    });

    expect(response.status).toBe(202);
    expect(response.headers.get("retry-after")).toBe("2");
    await expect(response.json()).resolves.toMatchObject({
      status: "hydrating",
      data: { bggId: 910000001, primaryName: "New catalog game" },
    });
    await vi.waitFor(() =>
      expect(mocks.fulfillCatalogHydrationDemand).toHaveBeenCalledWith(
        expect.objectContaining({
          bggIds: [910000001],
          source: "detail_open",
        }),
      ),
    );
  });

  it("treats an epoch placeholder as pending detail instead of stale game data", async () => {
    mocks.getCachedGame.mockResolvedValue({
      data: { bggId: 910000001, primaryName: "New catalog game" },
      cache: "expired",
      fetchedAt: "1970-01-01T00:00:00.000Z",
    });

    const response = await GET(request(), {
      params: Promise.resolve({ bggId: "910000001" }),
    });

    expect(response.status).toBe(202);
    await expect(response.json()).resolves.toMatchObject({
      status: "hydrating",
      data: { bggId: 910000001 },
    });
    await vi.waitFor(() =>
      expect(mocks.fulfillCatalogHydrationDemand).toHaveBeenCalledWith(
        expect.objectContaining({ bggIds: [910000001] }),
      ),
    );
  });

  it("serves stale detail immediately while scheduling revalidation", async () => {
    mocks.getCachedGame.mockResolvedValue({
      data: { bggId: 910000001, primaryName: "Cached game" },
      cache: "stale",
      fetchedAt: "2026-08-01T00:00:00.000Z",
    });

    const response = await GET(request(), {
      params: Promise.resolve({ bggId: "910000001" }),
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ cache: "stale" });
    await vi.waitFor(() =>
      expect(mocks.fulfillCatalogHydrationDemand).toHaveBeenCalled(),
    );
  });

  it("does not call BGG for an ID outside the active title snapshot", async () => {
    mocks.getActiveCatalogIndexGame.mockResolvedValue(null);

    const response = await GET(request(), {
      params: Promise.resolve({ bggId: "910000001" }),
    });

    expect(response.status).toBe(404);
    expect(mocks.getGame).not.toHaveBeenCalled();
    expect(mocks.fulfillCatalogHydrationDemand).not.toHaveBeenCalled();
  });
});
