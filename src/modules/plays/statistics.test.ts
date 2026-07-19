import { describe, expect, it } from "vitest";

import { calculatePlayStatistics } from "./statistics";

describe("calculatePlayStatistics", () => {
  it("counts plays, distinct games, known durations, and calendar months", () => {
    const result = calculatePlayStatistics(
      [
        { id: "1", gameId: 10, playedOn: "2026-06-30", durationMinutes: 30 },
        { id: "2", gameId: 10, playedOn: "2026-07-01" },
        { id: "3", gameId: 20, playedOn: "2026-07-31", durationMinutes: 45 },
      ],
      new Map([
        [10, { categories: ["Strategy"], mechanics: ["Drafting"] }],
        [20, { categories: ["Family"], mechanics: ["Pattern Building"] }],
      ]),
    );
    expect(result).toMatchObject({
      totalPlays: 3,
      uniqueGames: 2,
      totalDurationMinutes: 75,
      durationRecordedPlays: 2,
      mostPlayedGameId: 10,
      topCategory: "Strategy",
      topMechanic: "Drafting",
    });
    expect(result.monthly).toEqual([
      { month: "2026-06", count: 1 },
      { month: "2026-07", count: 2 },
    ]);
  });
});
