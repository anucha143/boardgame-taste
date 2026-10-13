import { createHash, createHmac, timingSafeEqual } from "node:crypto";

import { z } from "zod";

import { env } from "@/lib/env";

import type { CatalogDiscoveryRequest } from "./discovery-contract";
import { assertServerOnly } from "./server-only-guard";

assertServerOnly("catalog/discovery-cursor.server");

export const CATALOG_DISCOVERY_CURSOR_TTL_SECONDS = 15 * 60;

const CURSOR_VERSION = 2 as const;
const CURSOR_DOMAIN = "boardgame-taste:catalog-discovery:v2";
const FIXTURE_CURSOR_SECRET =
  "boardgametaste-fixture-catalog-discovery-cursor-secret-v2";

const DiscoveryCursorSchema = z
  .object({
    v: z.literal(CURSOR_VERSION),
    snapshotId: z.uuid(),
    fingerprint: z.string().regex(/^[0-9a-f]{64}$/),
    resultCount: z.number().int().nonnegative().nullable(),
    detailCount: z.number().int().nonnegative(),
    detailNewestAt: z.iso.datetime().nullable(),
    issuedAt: z.number().int().nonnegative(),
    expiresAt: z.number().int().nonnegative(),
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
    sort: z.enum([
      "relevance",
      "rank",
      "rating",
      "rating-ranked",
      "name",
      "year",
      "complexity",
    ]),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.expiresAt <= value.issuedAt) {
      context.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Cursor expiry must be after issuance.",
      });
    }
    if (
      value.expiresAt - value.issuedAt >
      CATALOG_DISCOVERY_CURSOR_TTL_SECONDS
    ) {
      context.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Cursor lifetime is too long.",
      });
    }
  });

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

function cursorSecret(): Buffer {
  if (env.CATALOG_DISCOVERY_CURSOR_SECRET) {
    return Buffer.from(env.CATALOG_DISCOVERY_CURSOR_SECRET, "utf8");
  }
  if (env.APP_DATA_MODE === "fixture") {
    return Buffer.from(FIXTURE_CURSOR_SECRET, "utf8");
  }
  throw new CatalogDiscoveryCursorError();
}

function canonicalPayload(cursor: DiscoveryCursor): string {
  return JSON.stringify(DiscoveryCursorSchema.parse(cursor));
}

function signatureFor(payload: string): string {
  return createHmac("sha256", cursorSecret())
    .update(`${CURSOR_DOMAIN}:${payload}`, "utf8")
    .digest("base64url");
}

function assertLifetime(cursor: DiscoveryCursor) {
  const now = Math.floor(Date.now() / 1000);
  if (
    cursor.expiresAt <= now ||
    cursor.issuedAt > now + 60 ||
    cursor.expiresAt - cursor.issuedAt > CATALOG_DISCOVERY_CURSOR_TTL_SECONDS
  ) {
    throw new CatalogDiscoveryCursorError();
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
  try {
    const parsed = DiscoveryCursorSchema.parse(cursor);
    const payload = canonicalPayload(parsed);
    const envelope = {
      ...parsed,
      signature: signatureFor(payload),
    };
    const encoded = Buffer.from(JSON.stringify(envelope), "utf8").toString(
      "base64url",
    );
    if (encoded.length > 2048) {
      throw new CatalogDiscoveryCursorError();
    }
    return encoded;
  } catch (error) {
    if (error instanceof CatalogDiscoveryCursorError) throw error;
    throw new CatalogDiscoveryCursorError();
  }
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
    const envelope = z
      .object({
        ...DiscoveryCursorSchema.shape,
        signature: z.string().regex(/^[A-Za-z0-9_-]{43}$/u),
      })
      .strict()
      .parse(JSON.parse(decoded.toString("utf8")));
    const { signature, ...payload } = envelope;
    const parsed = DiscoveryCursorSchema.parse(payload);
    const canonicalEnvelope = Buffer.from(
      JSON.stringify({ ...parsed, signature }),
      "utf8",
    ).toString("base64url");
    if (canonicalEnvelope !== value) {
      throw new Error("cursor envelope is not canonical");
    }
    const expected = Buffer.from(
      signatureFor(canonicalPayload(parsed)),
      "utf8",
    );
    const actual = Buffer.from(signature, "utf8");
    if (
      expected.length !== actual.length ||
      !timingSafeEqual(expected, actual)
    ) {
      throw new Error("cursor signature is invalid");
    }
    assertLifetime(parsed);
    return parsed;
  } catch {
    throw new CatalogDiscoveryCursorError();
  }
}
