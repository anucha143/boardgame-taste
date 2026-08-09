import { describe, expect, it } from "vitest";

import {
  bucketCatalogQueryLength,
  bucketCatalogResultCount,
  catalogSnapshotAgeSeconds,
} from "./telemetry";

describe("catalog telemetry allowlists", () => {
  it("buckets result counts without retaining result identities", () => {
    expect(
      [0, 1, 12, 13, 24, 25, 48, 49].map(bucketCatalogResultCount),
    ).toEqual(["0", "1-12", "1-12", "13-24", "13-24", "25-48", "25-48", "49+"]);
    expect(bucketCatalogResultCount(null)).toBe("unknown");
  });

  it("buckets query length without accepting raw query text", () => {
    expect([0, 2, 4, 11, 26, 51].map(bucketCatalogQueryLength)).toEqual([
      "0",
      "1-3",
      "4-10",
      "11-25",
      "26-50",
      "51-100",
    ]);
  });

  it("reports safe snapshot age in seconds", () => {
    expect(
      catalogSnapshotAgeSeconds(
        "2026-08-10T00:00:00.000Z",
        Date.parse("2026-08-10T02:00:00.000Z"),
      ),
    ).toBe(7_200);
    expect(catalogSnapshotAgeSeconds("invalid")).toBeUndefined();
  });
});
