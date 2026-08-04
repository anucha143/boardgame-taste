import { createHash } from "node:crypto";

import { z } from "zod";

import type { CatalogDiscoveryRequest } from "./discovery-contract";
import { assertServerOnly } from "./server-only-guard";

assertServerOnly("catalog/discovery-cursor.server");

const DiscoveryCursorSchema = z
  .object({
    v: z.literal(1),
    snapshotId: z.uuid(),
    fingerprint: z.string().regex(/^[0-9a-f]{64}$/),
    resultCount: z.number().int().nonnegative().nullable(),
    detailCount: z.number().int().nonnegative(),
    detailNewestAt: z.iso.datetime().nullable(),
    position: z
      .object({
        bggId: z.number().int().positive(),
        sortScore: z.number().int(),
        rankKey: z.number().int(),
        ratingKey: z.number().finite(),
        nameKey: z.string().max(500),
        yearKey: z.number().int(),
        complexityKey: z.number().finite(),
      })
      .strict(),
    sort: z.enum(["relevance", "rank", "rating", "name", "year", "complexity"]),
  })
  .strict();

export type DiscoveryCursorPosition = z.infer<
  typeof DiscoveryCursorSchema
>["position"];

export type DiscoveryCursor = z.infer<typeof DiscoveryCursorSchema>;

export class CatalogDiscoveryCursorError extends Error {
  constructor() {
    super("Invalid catalog discovery cursor.");
    this.name = "CatalogDiscoveryCursorError";
  }
}

export function createDiscoveryQueryFingerprint(
  request: CatalogDiscoveryRequest,
): string {
  const canonical = JSON.stringify({
    q: request.q,
    sort: request.sort,
    limit: request.limit,
    players: request.players ?? null,
    maxMinutes: request.maxMinutes ?? null,
    complexity: request.complexity ?? null,
    type: request.type ?? null,
    category: request.category ?? null,
    mechanic: request.mechanic ?? null,
  });
  return createHash("sha256").update(canonical).digest("hex");
}

export function encodeDiscoveryCursor(cursor: DiscoveryCursor): string {
  const parsed = DiscoveryCursorSchema.parse(cursor);
  const encoded = Buffer.from(JSON.stringify(parsed), "utf8").toString(
    "base64url",
  );
  if (encoded.length > 2048) {
    throw new CatalogDiscoveryCursorError();
  }
  return encoded;
}

export function decodeDiscoveryCursor(value: string): DiscoveryCursor {
  try {
    if (value.length > 2048 || !/^[A-Za-z0-9_-]+$/u.test(value)) {
      throw new Error("cursor encoding is invalid");
    }
    const decoded = Buffer.from(value, "base64url");
    if (decoded.toString("base64url") !== value) {
      throw new Error("cursor encoding is not canonical");
    }
    return DiscoveryCursorSchema.parse(JSON.parse(decoded.toString("utf8")));
  } catch {
    throw new CatalogDiscoveryCursorError();
  }
}
