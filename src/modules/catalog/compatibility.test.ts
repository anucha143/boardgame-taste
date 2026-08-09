import { describe, expect, it } from "vitest";

import { LEGACY_CATALOG_RESPONSE_HEADERS } from "./compatibility";

describe("legacy catalog compatibility", () => {
  it("announces deprecation and the bounded discovery successor without a removal date", () => {
    expect(LEGACY_CATALOG_RESPONSE_HEADERS).toEqual({
      deprecation: "true",
      link: '</api/catalog/discover>; rel="successor-version"',
      "x-catalog-compatibility": "legacy",
    });
    expect(LEGACY_CATALOG_RESPONSE_HEADERS).not.toHaveProperty("sunset");
  });
});
