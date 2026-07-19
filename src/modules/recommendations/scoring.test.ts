import { describe, expect, it } from "vitest";

import {
  deriveTasteSignalWeights,
  rankRecommendations,
  type RecommendationCandidate,
  type RecommendationContext,
} from "./scoring";

const context: RecommendationContext = {
  preferredPlayers: [2, 4],
  preferredDuration: [30, 60],
  preferredComplexity: [1.5, 2.8],
  favoriteMechanics: ["Tile Placement", "Cooperative Game"],
  favoriteCategories: ["Animals", "Puzzle"],
};

const candidates: RecommendationCandidate[] = [
  {
    id: 2,
    players: [2, 4],
    playtime: [30, 45],
    complexity: 2,
    mechanics: ["Tile Placement"],
    categories: ["Puzzle"],
  },
  {
    id: 1,
    players: [2, 4],
    playtime: [30, 45],
    complexity: 2,
    mechanics: ["Tile Placement"],
    categories: ["Puzzle"],
  },
  {
    id: 3,
    players: [6, 8],
    playtime: [30, 45],
    complexity: 2,
    mechanics: ["Tile Placement"],
    categories: ["Puzzle"],
  },
];

describe("rankRecommendations", () => {
  it("scores matching explicit preferences and exposes components/reasons", () => {
    const [first] = rankRecommendations(candidates, context);
    expect(first?.score).toBeGreaterThan(80);
    expect(first?.scoreComponents.mechanics).toBe(10);
    expect(first?.reasons).toContainEqual({
      type: "mechanic",
      value: "Tile Placement",
    });
  });

  it("excludes disliked, already-selected, and player-incompatible games", () => {
    const result = rankRecommendations(candidates, {
      ...context,
      dislikedGameIds: new Set([1]),
      excludedGameIds: new Set([2]),
    });
    expect(result).toEqual([]);
  });

  it("uses the BGG id as a deterministic tie-breaker", () => {
    expect(rankRecommendations(candidates, context).map((item) => item.gameId)).toEqual([
      1,
      2,
    ]);
  });

  it("provides deterministic cold-start results without claiming taste matches", () => {
    const result = rankRecommendations(candidates, {
      ...context,
      favoriteMechanics: [],
      favoriteCategories: [],
    });
    expect(result).toHaveLength(2);
    expect(result[0]?.reasons.some((reason) => reason.type === "mechanic")).toBe(
      false,
    );
  });

  it("turns favorites, ratings, and play history into explainable taste signals", () => {
    const signals = deriveTasteSignalWeights([
      {
        mechanics: ["Deck Building"],
        categories: ["Fantasy"],
        favorite: true,
        personalRating: 9,
        playCount: 4,
      },
    ]);
    const result = rankRecommendations(
      [
        {
          id: 10,
          players: [2, 4],
          playtime: [30, 45],
          complexity: 2,
          mechanics: ["Deck Building"],
          categories: ["Fantasy"],
        },
        {
          id: 11,
          players: [2, 4],
          playtime: [30, 45],
          complexity: 2,
          mechanics: ["Auction"],
          categories: ["Economic"],
        },
      ],
      {
        ...context,
        favoriteMechanics: [],
        favoriteCategories: [],
        implicitMechanicWeights: signals.mechanics,
        implicitCategoryWeights: signals.categories,
      },
    );
    expect(result.map((item) => item.gameId)).toEqual([10, 11]);
    expect(result[0]?.scoreComponents.mechanics).toBeGreaterThan(0);
    expect(result[0]?.scoreComponents.categories).toBeGreaterThan(0);
    expect(result[0]?.reasons).toContainEqual({
      type: "mechanic",
      value: "Deck Building",
    });
  });
});
