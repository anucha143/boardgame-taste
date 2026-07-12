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

function source(search: CatalogSourcePort["search"]): CatalogSourcePort {
  return {
    search,
    getGame: vi.fn(),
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
});
