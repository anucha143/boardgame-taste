import { describe, expect, it } from "vitest";

import { getComplexityBand } from "./complexity";

describe("catalog complexity bands", () => {
  it.each([
    [1.2, "light"],
    [2, "easy"],
    [3, "medium"],
    [4, "heavy"],
    [4.8, "very-heavy"],
  ])("maps BGG weight %s to %s", (weight, level) => {
    expect(getComplexityBand(weight).level).toBe(level);
  });

  it("clamps values outside the BGG 0–5 scale", () => {
    expect(getComplexityBand(-1).level).toBe("light");
    expect(getComplexityBand(7).level).toBe("very-heavy");
  });
});
