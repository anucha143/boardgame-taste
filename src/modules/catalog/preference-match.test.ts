import { describe, expect, it } from "vitest";

import type { CatalogGamePreview } from "./dto";
import {
  rankGamesForPreferences,
  scorePreferenceMatch,
} from "./preference-match";

const baseGame: CatalogGamePreview = {
  bggId: 1,
  type: "boardgame",
  primaryName: "Good Fit",
  yearPublished: 2024,
  thumbnailUrl: "https://example.com/game.jpg",
  imageUrl: "https://example.com/game-large.jpg",
  bggUrl: "https://boardgamegeek.com/boardgame/1",
  minPlayers: 2,
  maxPlayers: 4,
  minPlaytimeMinutes: 30,
  maxPlaytimeMinutes: 60,
  bggRating: 8,
  complexityWeight: 2.4,
  categories: [{ bggId: 10, name: "Animals" }],
  mechanics: [{ bggId: 20, name: "Tile Placement" }],
};

const profile = {
  preferredPlayers: [2, 4] as const,
  preferredDuration: [30, 60] as const,
  preferredComplexity: [1.5, 3] as const,
  favoriteMechanics: ["Tile Placement"],
  favoriteCategories: ["Animals"],
};

describe("preference matching", () => {
  it("explains category, mechanic, and table-fit matches", () => {
    const match = scorePreferenceMatch(baseGame, profile);

    expect(match.reasons).toContain("Tile Placement");
    expect(match.reasons).toContain("Animals");
    expect(match.reasons).toContain("Fits 2–4 players");
  });

  it("ranks a complete preference match ahead of a poor fit", () => {
    const poorFit: CatalogGamePreview = {
      ...baseGame,
      bggId: 2,
      primaryName: "Poor Fit",
      minPlayers: 6,
      maxPlayers: 10,
      minPlaytimeMinutes: 180,
      maxPlaytimeMinutes: 300,
      complexityWeight: 4.7,
      categories: [],
      mechanics: [],
    };

    expect(
      rankGamesForPreferences([poorFit, baseGame], profile)[0]?.game.bggId,
    ).toBe(1);
  });

  it("formats the open-ended onboarding group as 9+ players", () => {
    const match = scorePreferenceMatch(
      { ...baseGame, minPlayers: 9, maxPlayers: 12 },
      { ...profile, preferredPlayers: [9, 99] },
    );

    expect(match.reasons).toContain("Fits 9+ players");
  });
});
