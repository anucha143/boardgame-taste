// @vitest-environment node

import { describe, expect, it } from "vitest";

import {
  CATALOG_DISCOVERY_CURSOR_TTL_SECONDS,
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

const now = Math.floor(Date.now() / 1000);
const cursor = {
  v: 2 as const,
  snapshotId: "00000000-0000-4000-8000-000000000002",
  fingerprint: createDiscoveryQueryFingerprint(request),
  resultCount: 6,
  detailCount: 4,
  detailNewestAt: "2026-08-04T00:00:00.000Z",
  issuedAt: now - 10,
  expiresAt: now + CATALOG_DISCOVERY_CURSOR_TTL_SECONDS - 10,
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

function decodeEnvelope(encoded: string) {
  return JSON.parse(
    Buffer.from(encoded, "base64url").toString("utf8"),
  ) as Record<string, unknown>;
}

function encodeEnvelope(envelope: Record<string, unknown>) {
  return Buffer.from(JSON.stringify(envelope), "utf8").toString("base64url");
}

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

  it("rejects a canonically re-encoded payload with the old signature", () => {
    const envelope = decodeEnvelope(encodeDiscoveryCursor(cursor));
    envelope.resultCount = 999999999;

    expect(() => decodeDiscoveryCursor(encodeEnvelope(envelope))).toThrow(
      CatalogDiscoveryCursorError,
    );
  });

  it("rejects legacy version one cursors", () => {
    const envelope = decodeEnvelope(encodeDiscoveryCursor(cursor));
    envelope.v = 1;

    expect(() => decodeDiscoveryCursor(encodeEnvelope(envelope))).toThrow(
      CatalogDiscoveryCursorError,
    );
  });

  it("rejects expired and snapshot-substituted cursors", () => {
    expect(() =>
      decodeDiscoveryCursor(
        encodeDiscoveryCursor({
          ...cursor,
          issuedAt: now - 120,
          expiresAt: now - 1,
        }),
      ),
    ).toThrow(CatalogDiscoveryCursorError);

    const envelope = decodeEnvelope(encodeDiscoveryCursor(cursor));
    envelope.snapshotId = "00000000-0000-4000-8000-000000000003";
    expect(() => decodeDiscoveryCursor(encodeEnvelope(envelope))).toThrow(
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
