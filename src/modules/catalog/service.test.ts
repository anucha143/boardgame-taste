import { describe, expect, it, vi } from "vitest";

import { MemoryCatalogCache } from "./cache";
import type { CatalogSourcePort } from "./ports";
import { CatalogService } from "./service";

const result = {
  games: [
    {
      bggId: 230802,
      type: "boardgame" as const,
      primaryName: "Azul",
      yearPublished: 2017,
      thumbnailUrl: null,
      bggUrl: "https://boardgamegeek.com/boardgame/230802",
    },
  ],
};
const detail = {
  ...result.games[0],
  alternateNames: [],
  description: "A colorful tile-drafting game.",
  imageUrl: "https://cf.geekdo-images.com/azul.jpg",
  minPlayers: 2,
  maxPlayers: 4,
  minPlaytimeMinutes: 30,
  maxPlaytimeMinutes: 45,
  minAge: 8,
  bggRating: 7.7,
  bayesRating: 7.4,
  complexityWeight: 1.76,
  categories: [{ bggId: 1009, name: "Abstract Strategy" }],
  mechanics: [{ bggId: 2041, name: "Open Drafting" }],
};

function source(search: CatalogSourcePort["search"]): CatalogSourcePort {
  return {
    search,
    getGame: vi.fn(),
    getGames: vi.fn(),
    hot: vi.fn(),
  };
}

describe("CatalogService", () => {
  it("serves a fresh cache entry without another upstream call", async () => {
    const search = vi.fn().mockResolvedValue(result);
    const cache = new MemoryCatalogCache();
    const service = new CatalogService(source(search), cache);
    expect((await service.search({ query: "Azul", exact: false })).cache).toBe(
      "miss",
    );
    expect((await service.search({ query: "Azul", exact: false })).cache).toBe(
      "fresh",
    );
    expect(search).toHaveBeenCalledTimes(1);
  });

  it("falls back to stale data during an upstream outage", async () => {
    let now = new Date("2026-07-01T00:00:00.000Z");
    const search = vi
      .fn()
      .mockResolvedValueOnce(result)
      .mockRejectedValueOnce(new Error("upstream unavailable"));
    const service = new CatalogService(
      source(search),
      new MemoryCatalogCache(),
      () => now,
    );
    await service.search({ query: "Azul", exact: false });
    now = new Date("2026-07-01T00:16:00.000Z");
    const fallback = await service.search({ query: "Azul", exact: false });
    expect(fallback.cache).toBe("stale");
    expect(fallback.data).toEqual(result);
  });

  it("coalesces concurrent detail cache misses for the same game", async () => {
    let resolveDetail: ((value: typeof detail) => void) | undefined;
    const getGame = vi.fn(
      () =>
        new Promise<typeof detail>((resolve) => {
          resolveDetail = resolve;
        }),
    );
    const catalogSource = source(vi.fn());
    catalogSource.getGame = getGame;
    const service = new CatalogService(catalogSource, new MemoryCatalogCache());

    const first = service.getGame({ bggId: detail.bggId });
    const second = service.getGame({ bggId: detail.bggId });
    await vi.waitFor(() => expect(getGame).toHaveBeenCalledTimes(1));
    resolveDetail?.(detail);

    await expect(Promise.all([first, second])).resolves.toEqual([
      expect.objectContaining({ data: detail, cache: "miss" }),
      expect.objectContaining({ data: detail, cache: "miss" }),
    ]);
    expect(getGame).toHaveBeenCalledTimes(1);
  });

  it("batch-loads missing details once and preserves request order from cache", async () => {
    const getGames = vi
      .fn()
      .mockResolvedValue([
        detail,
        { ...detail, bggId: 266192, primaryName: "Wingspan" },
      ]);
    const catalogSource = source(vi.fn());
    catalogSource.getGames = getGames;
    const service = new CatalogService(catalogSource, new MemoryCatalogCache());

    await expect(
      service.getGames([{ bggId: 266192 }, { bggId: 230802 }]),
    ).resolves.toMatchObject([
      { bggId: 266192, primaryName: "Wingspan" },
      { bggId: 230802, primaryName: "Azul" },
    ]);
    await service.getGames([{ bggId: 230802 }, { bggId: 266192 }]);

    expect(getGames).toHaveBeenCalledTimes(1);
  });

  it("reports a failed batch revalidation while preserving stale fallback data", async () => {
    let now = new Date("2026-07-01T00:00:00.000Z");
    const upstreamError = new Error("upstream unavailable");
    const catalogSource = source(vi.fn());
    catalogSource.getGames = vi
      .fn()
      .mockResolvedValueOnce([detail])
      .mockRejectedValueOnce(upstreamError);
    const service = new CatalogService(
      catalogSource,
      new MemoryCatalogCache(),
      () => now,
    );

    await service.getGames([{ bggId: detail.bggId }]);
    now = new Date("2026-07-09T00:00:00.000Z");
    const hydration = await service.hydrateGames([{ bggId: detail.bggId }]);

    expect(hydration.games).toEqual([detail]);
    expect(hydration.staleFallbackIds).toEqual(new Set([detail.bggId]));
    expect(hydration.loadError).toBe(upstreamError);
    await expect(service.getGames([{ bggId: detail.bggId }])).resolves.toEqual([
      detail,
    ]);
  });

  it("reads fresh and stale detail entries without calling upstream", async () => {
    let now = new Date("2026-07-01T00:00:00.000Z");
    const catalogSource = source(vi.fn());
    catalogSource.getGame = vi.fn().mockResolvedValue(detail);
    const service = new CatalogService(
      catalogSource,
      new MemoryCatalogCache(),
      () => now,
    );

    await service.getGame({ bggId: detail.bggId });
    await expect(
      service.getCachedGame({ bggId: detail.bggId }),
    ).resolves.toMatchObject({
      cache: "fresh",
      data: detail,
    });
    now = new Date("2026-07-09T00:00:00.000Z");
    await expect(
      service.getCachedGame({ bggId: detail.bggId }),
    ).resolves.toMatchObject({
      cache: "stale",
      data: detail,
    });
    now = new Date("2026-08-01T00:00:00.000Z");
    await expect(
      service.getCachedGame({ bggId: detail.bggId }),
    ).resolves.toBeNull();
    expect(catalogSource.getGame).toHaveBeenCalledTimes(1);
  });
});
