import { describe, expect, it } from "vitest";

import type { CatalogGameDetail, CatalogGameSummary } from "./dto";
import { buildPreviewResult, rankSearchResults } from "./search-preview";

const summaries: CatalogGameSummary[] = [
  {
    bggId: 271512,
    type: "boardgame",
    primaryName: "5211: Azul",
    yearPublished: 2019,
    thumbnailUrl: null,
    bggUrl: "https://boardgamegeek.com/boardgame/271512",
  },
  {
    bggId: 230802,
    type: "boardgame",
    primaryName: "Azul",
    yearPublished: 2017,
    thumbnailUrl: null,
    bggUrl: "https://boardgamegeek.com/boardgame/230802",
  },
];

describe("catalog search previews", () => {
  it("places an exact title match before incidental matches", () => {
    expect(rankSearchResults(summaries, "Azul")[0]?.bggId).toBe(230802);
  });

  it("adds images and BGG taxonomies while retaining safe fallbacks", () => {
    const detail: CatalogGameDetail = {
      ...summaries[1]!,
      thumbnailUrl: "https://cf.geekdo-images.com/azul-thumb.jpg",
      imageUrl: "https://cf.geekdo-images.com/azul.jpg",
      alternateNames: [],
      description: null,
      minPlayers: 2,
      maxPlayers: 4,
      minPlaytimeMinutes: 30,
      maxPlaytimeMinutes: 45,
      minAge: 8,
      bggRating: 7.7,
      bayesRating: 7.6,
      complexityWeight: 1.8,
      categories: [{ bggId: 1009, name: "Abstract Strategy" }],
      mechanics: [{ bggId: 2041, name: "Open Drafting" }],
    };

    const result = buildPreviewResult(summaries, [detail]);
    expect(result.games[1]).toMatchObject({
      imageUrl: "https://cf.geekdo-images.com/azul.jpg",
      minPlayers: 2,
      categories: [{ name: "Abstract Strategy" }],
    });
    expect(result.games[0]).toMatchObject({
      imageUrl: null,
      categories: [],
      mechanics: [],
    });
  });
});
