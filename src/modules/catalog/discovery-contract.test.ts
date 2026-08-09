import { describe, expect, it } from "vitest";

import {
  CatalogDiscoveryRequestSchema,
  CatalogDiscoveryResultSchema,
  normalizeCatalogDiscoveryRequest,
} from "./discovery-contract";

describe("catalog discovery contract", () => {
  it("defaults to a bounded relevance page", () => {
    expect(CatalogDiscoveryRequestSchema.parse({})).toEqual({
      q: "",
      sort: "relevance",
      limit: 24,
    });
  });

  it("rejects unbounded or oversized pages", () => {
    expect(() => CatalogDiscoveryRequestSchema.parse({ limit: 49 })).toThrow();
    expect(() =>
      CatalogDiscoveryRequestSchema.parse({ cursor: "   " }),
    ).toThrow();
  });

  it("canonicalizes query and hydrated filters for cursor stability", () => {
    expect(
      normalizeCatalogDiscoveryRequest({
        q: "  Azul   Mini ",
        category: "  Abstract   Strategy ",
        mechanic: " Tile Placement ",
        players: "3",
        limit: "12",
      }),
    ).toEqual({
      q: "azul mini",
      sort: "relevance",
      limit: 12,
      players: 3,
      category: "abstract strategy",
      mechanic: "tile placement",
    });
  });

  it("keeps snapshot and hydration freshness explicit", () => {
    const result = CatalogDiscoveryResultSchema.parse({
      items: [
        {
          bggId: 224517,
          type: "boardgame",
          primaryName: "Brass: Birmingham",
          yearPublished: 2018,
          thumbnailUrl: null,
          imageUrl: null,
          minPlayers: null,
          maxPlayers: null,
          minPlaytimeMinutes: null,
          maxPlaytimeMinutes: null,
          bggRating: null,
          complexityWeight: null,
          categories: [],
          mechanics: [],
          gameRank: 1,
          averageRating: 8.56067,
          bggUrl: "https://boardgamegeek.com/boardgame/224517",
          detailAvailable: false,
        },
      ],
      pageInfo: { nextCursor: null, hasNextPage: false },
      resultCount: 179619,
      catalogSnapshotAt: "2026-08-04T00:00:00.000Z",
      detailFreshness: { newestAt: null, coverage: "none" },
      coverage: "full-title-index",
      requestId: "00000000-0000-4000-8000-000000000001",
    });

    expect(result.items).toHaveLength(1);
    expect(result.detailFreshness.coverage).toBe("none");
  });
});
