import { describe, expect, it } from "vitest";

import { mergeMechanicRanking } from "./mechanics";

describe("mergeMechanicRanking", () => {
  it("restores available mechanics while preserving the user's order", () => {
    expect(
      mergeMechanicRanking(
        ["Worker Placement", "Drafting", "Unavailable"],
        ["Drafting", "Worker Placement", "Deck Building"],
      ),
    ).toEqual(["Worker Placement", "Drafting", "Deck Building"]);
  });

  it("builds a ranking when a resumed step has no local ranking", () => {
    expect(mergeMechanicRanking([], ["Drafting", "Set Collection"])).toEqual([
      "Drafting",
      "Set Collection",
    ]);
  });
});
