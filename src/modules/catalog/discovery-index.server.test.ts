// @vitest-environment node

import { describe, expect, it } from "vitest";

import { selectDiscoveryBatches } from "./discovery-index.server";

describe("selectDiscoveryBatches", () => {
  it("skips cached and duplicate IDs while keeping detail responses bounded", () => {
    const candidates = [
      1,
      2,
      2,
      ...Array.from({ length: 43 }, (_, index) => index + 3),
    ];
    const batches = selectDiscoveryBatches(new Set([1, 4]), candidates, 2);

    expect(batches).toHaveLength(2);
    expect(batches[0]).toHaveLength(12);
    expect(batches[1]).toHaveLength(12);
    expect(batches.flat()).not.toContain(1);
    expect(batches.flat()).not.toContain(4);
    expect(new Set(batches.flat()).size).toBe(batches.flat().length);
  });

  it("honors a zero batch budget", () => {
    expect(selectDiscoveryBatches(new Set(), [1, 2, 3], 0)).toEqual([]);
  });
});
