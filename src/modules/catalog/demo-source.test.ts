import { describe, expect, it } from "vitest";

import { DemoCatalogSource } from "./demo-source";

describe("DemoCatalogSource", () => {
  it("keeps available fixture games when a batch includes unknown ids", async () => {
    const source = new DemoCatalogSource();

    const games = await source.getGames([
      { bggId: 13 },
      { bggId: 230802 },
      { bggId: 266192 },
    ]);

    expect(games.map((game) => game.bggId)).toEqual([230802, 266192]);
  });

  it("still rejects an unknown single-game lookup", async () => {
    const source = new DemoCatalogSource();

    await expect(source.getGame({ bggId: 13 })).rejects.toThrow(
      "BGG did not return the requested game.",
    );
  });
});
