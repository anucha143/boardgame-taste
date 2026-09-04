import { describe, expect, it } from "vitest";

import { legacyPlayStyleFor, normalizeProfilePlayStyles } from "./play-styles";

describe("profile play styles", () => {
  it("keeps ordered selections unique and limited to three", () => {
    expect(
      normalizeProfilePlayStyles({
        playStyle: "mixed",
        playStyles: ["social", "strategic", "social", "thematic"],
      }),
    ).toEqual(["social", "strategic", "thematic"]);
  });

  it("maps the new selection to the legacy compatibility field", () => {
    expect(legacyPlayStyleFor(["cooperative"])).toBe("cooperative");
    expect(legacyPlayStyleFor(["solo"])).toBe("mixed");
    expect(legacyPlayStyleFor([])).toBe("unspecified");
  });
});
