import { describe, expect, it } from "vitest";
import { isCatalogPlaceholderFetchedAt } from "./catalog-placeholder";

describe("isCatalogPlaceholderFetchedAt", () => {
  it("recognizes indexed placeholders without treating real cache dates as pending", () => {
    expect(isCatalogPlaceholderFetchedAt("1970-01-01T00:00:00.000Z")).toBe(
      true,
    );
    expect(isCatalogPlaceholderFetchedAt("not-a-date")).toBe(true);
    expect(isCatalogPlaceholderFetchedAt("2026-09-04T00:00:00.000Z")).toBe(
      false,
    );
  });
});
