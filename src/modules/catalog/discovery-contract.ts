import { z } from "zod";

export const CatalogDiscoverySortSchema = z.enum([
  "relevance",
  "rank",
  "rating",
  "name",
]);

export const CatalogDiscoveryRequestSchema = z
  .object({
    q: z.string().trim().max(100).default(""),
    sort: CatalogDiscoverySortSchema.default("relevance"),
    limit: z.coerce.number().int().min(1).max(48).default(24),
    cursor: z.string().trim().min(1).max(512).optional(),
  })
  .strict();

export const CatalogDiscoveryCoverageSchema = z.enum([
  "full-title-index",
  "hydrated-subset",
]);

export const CatalogDiscoveryItemSchema = z
  .object({
    bggId: z.number().int().positive(),
    primaryName: z.string().trim().min(1).max(500),
    yearPublished: z.number().int().min(1).max(9999).nullable(),
    gameRank: z.number().int().positive().nullable(),
    averageRating: z.number().finite().min(0).max(10).nullable(),
    bggUrl: z.string().url(),
    detailAvailable: z.boolean(),
  })
  .strict();

export const CatalogDiscoveryResultSchema = z
  .object({
    items: z.array(CatalogDiscoveryItemSchema).max(49),
    pageInfo: z
      .object({
        nextCursor: z.string().min(1).max(512).nullable(),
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
    requestId: z.uuid(),
  })
  .strict();

export type CatalogDiscoverySort = z.infer<typeof CatalogDiscoverySortSchema>;
export type CatalogDiscoveryRequest = z.infer<
  typeof CatalogDiscoveryRequestSchema
>;
export type CatalogDiscoveryItem = z.infer<typeof CatalogDiscoveryItemSchema>;
export type CatalogDiscoveryResult = z.infer<
  typeof CatalogDiscoveryResultSchema
>;
