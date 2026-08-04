// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  CatalogDiscoveryCursorError,
  createDiscoveryQueryFingerprint,
  decodeDiscoveryCursor,
  encodeDiscoveryCursor,
} from "./discovery-cursor.server";
import { normalizeCatalogDiscoveryRequest } from "./discovery-contract";

const request = normalizeCatalogDiscoveryRequest({
  q: "Azul",
  sort: "rank",
  limit: 2,
});

const cursor = {
  v: 1 as const,
  snapshotId: "00000000-0000-4000-8000-000000000002",
  fingerprint: createDiscoveryQueryFingerprint(request),
  resultCount: 6,
  detailCount: 4,
  detailNewestAt: "2026-08-04T00:00:00.000Z",
  sort: "rank" as const,
  position: {
    bggId: 230802,
    sortScore: 0,
    rankKey: 2,
    ratingKey: 7.7,
    nameKey: "azul",
    yearKey: 2017,
    complexityKey: 1.76,
  },
};

describe("catalog discovery cursor", () => {
  it("round-trips a canonical opaque cursor", () => {
    const encoded = encodeDiscoveryCursor(cursor);
    expect(encoded).toMatch(/^[A-Za-z0-9_-]+$/u);
    expect(decodeDiscoveryCursor(encoded)).toEqual(cursor);
  });

  it("rejects tampering and non-canonical encodings", () => {
    const encoded = encodeDiscoveryCursor(cursor);
    const tampered = `${encoded.slice(0, -1)}${encoded.endsWith("A") ? "B" : "A"}`;

    expect(() => decodeDiscoveryCursor(tampered)).toThrow(
      CatalogDiscoveryCursorError,
    );
    expect(() => decodeDiscoveryCursor(`${encoded}=`)).toThrow(
      CatalogDiscoveryCursorError,
    );
  });

  it("changes the fingerprint when the bounded query changes", () => {
    const changed = normalizeCatalogDiscoveryRequest({
      ...request,
      players: 4,
    });

    expect(createDiscoveryQueryFingerprint(changed)).not.toBe(
      createDiscoveryQueryFingerprint(request),
    );
  });

  it("keeps room for the longest supported catalog title", () => {
    expect(() =>
      encodeDiscoveryCursor({
        ...cursor,
        position: { ...cursor.position, nameKey: "x".repeat(500) },
      }),
    ).not.toThrow();
  });
});
