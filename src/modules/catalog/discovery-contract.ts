import { z } from "zod";

import { CatalogGamePreviewSchema, CatalogGameTypeSchema } from "./dto";
import { normalizeCatalogName } from "./catalog-name";

export const CatalogDiscoverySortSchema = z.enum([
  "relevance",
  "rank",
  "rating",
  "rating-ranked",
  "name",
  "year",
  "complexity",
]);

export const CatalogDiscoveryComplexitySchema = z.enum([
  "light",
  "easy",
  "medium",
  "heavy",
  "very-heavy",
]);

export const CatalogDiscoveryRequestSchema = z
  .object({
    q: z.string().trim().max(100).default(""),
    sort: CatalogDiscoverySortSchema.default("relevance"),
    limit: z.coerce.number().int().min(1).max(48).default(24),
    cursor: z.string().trim().min(1).max(2048).optional(),
    players: z.coerce.number().int().min(1).max(20).optional(),
    maxMinutes: z.coerce.number().int().min(1).max(1440).optional(),
    complexity: CatalogDiscoveryComplexitySchema.optional(),
    type: CatalogGameTypeSchema.optional(),
    category: z.string().trim().min(1).max(300).optional(),
    mechanic: z.string().trim().min(1).max(300).optional(),
  })
  .strict();

export const CatalogDiscoveryCoverageSchema = z.enum([
  "full-title-index",
  "hydrated-subset",
]);

export const CatalogDiscoveryItemSchema = CatalogGamePreviewSchema.extend({
  gameRank: z.number().int().positive().nullable(),
  averageRating: z.number().finite().min(0).max(10).nullable(),
  detailAvailable: z.boolean(),
}).strict();

export const CatalogDiscoveryResultSchema = z
  .object({
    items: z.array(CatalogDiscoveryItemSchema).max(49),
    pageInfo: z
      .object({
        nextCursor: z.string().min(1).max(2048).nullable(),
        hasNextPage: z.boolean(),
      })
      .strict(),
    resultCount: z.number().int().nonnegative().nullable(),
    catalogSnapshotAt: z.iso.datetime(),
    detailFreshness: z
      .object({
        newestAt: z.iso.datetime().nullable(),
        coverage: z.enum(["none", "partial", "full"]),
      })
      .strict(),
    coverage: CatalogDiscoveryCoverageSchema,
    detailHydration: z
      .object({
        status: z.enum(["idle", "scheduled"]),
        candidateIds: z.array(z.number().int().positive().safe()).max(12),
      })
      .strict()
      .optional(),
    requestId: z.uuid(),
  })
  .strict();

export type CatalogDiscoverySort = z.infer<typeof CatalogDiscoverySortSchema>;
export type CatalogDiscoveryGameType = z.infer<typeof CatalogGameTypeSchema>;
export type CatalogDiscoveryComplexity = z.infer<
  typeof CatalogDiscoveryComplexitySchema
>;
export type CatalogDiscoveryRequest = z.infer<
  typeof CatalogDiscoveryRequestSchema
>;
export type CatalogDiscoveryItem = z.infer<typeof CatalogDiscoveryItemSchema>;
export type CatalogDiscoveryResult = z.infer<
  typeof CatalogDiscoveryResultSchema
>;

/**
 * Canonicalize query fields before they become SQL parameters or cursor
 * fingerprints. The cursor must represent the same logical query even when a
 * caller changes only casing or surrounding whitespace.
 */
export function normalizeCatalogDiscoveryRequest(
  input: unknown,
): CatalogDiscoveryRequest {
  const parsed = CatalogDiscoveryRequestSchema.parse(input);
  return {
    ...parsed,
    q: normalizeCatalogName(parsed.q),
    ...(parsed.category
      ? { category: normalizeCatalogName(parsed.category) }
      : {}),
    ...(parsed.mechanic
      ? { mechanic: normalizeCatalogName(parsed.mechanic) }
      : {}),
  };
}
