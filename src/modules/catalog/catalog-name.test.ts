import { describe, expect, it } from "vitest";

import goldenNames from "../../../tests/fixtures/catalog-name.golden.json";

import { normalizeCatalogName } from "./catalog-name";

describe("normalizeCatalogName", () => {
  it("matches the shared catalog-name golden fixtures", () => {
    for (const { input, expected } of goldenNames) {
      expect(normalizeCatalogName(input)).toBe(expected);
    }
  });
});
