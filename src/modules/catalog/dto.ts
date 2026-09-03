import { catalogText } from "./catalog-text";
import { z } from "zod";

export const CatalogGameTypeSchema = z.enum([
  "boardgame",
  "boardgameexpansion",
]);

export const CatalogSearchRequestSchema = z
  .object({
    query: z.string().trim().min(1).max(100),
    exact: z.boolean().default(false),
  })
  .strict();

export const CatalogGameRequestSchema = z
  .object({
    bggId: z.number().int().positive(),
  })
  .strict();

export const CatalogHotRequestSchema = z
  .object({
    type: CatalogGameTypeSchema.default("boardgame"),
  })
  .strict();

const NullableYearSchema = z.number().int().min(1).max(9999).nullable();
const NullableNonNegativeIntegerSchema = z
  .number()
  .int()
  .nonnegative()
  .nullable();
const NullableNonNegativeNumberSchema = z
  .number()
  .finite()
  .nonnegative()
  .nullable();
const NullableUrlSchema = z.string().url().nullable();

export const CatalogTaxonomySchema = z
  .object({
    bggId: z.number().int().positive(),
    name: z.string().trim().min(1).max(300),
  })
  .strict();

export const CatalogGameSummarySchema = z
  .object({
    bggId: z.number().int().positive(),
    type: CatalogGameTypeSchema,
    primaryName: z.string().trim().min(1).max(500).transform(catalogText),
    yearPublished: NullableYearSchema,
    thumbnailUrl: NullableUrlSchema,
    bggUrl: z.string().url(),
  })
  .strict();

export const CatalogGameDetailSchema = CatalogGameSummarySchema.extend({
  alternateNames: z.array(z.string().trim().min(1).max(500)).max(100),
  description: z.string().max(200_000).nullable(),
  imageUrl: NullableUrlSchema,
  minPlayers: NullableNonNegativeIntegerSchema,
  maxPlayers: NullableNonNegativeIntegerSchema,
  minPlaytimeMinutes: NullableNonNegativeIntegerSchema,
  maxPlaytimeMinutes: NullableNonNegativeIntegerSchema,
  minAge: NullableNonNegativeIntegerSchema,
  bggRating: NullableNonNegativeNumberSchema,
  bayesRating: NullableNonNegativeNumberSchema,
  complexityWeight: NullableNonNegativeNumberSchema,
  categories: z.array(CatalogTaxonomySchema).max(200),
  mechanics: z.array(CatalogTaxonomySchema).max(200),
}).strict();

/**
 * Compact, image-led metadata used by discovery surfaces. BGG's search API
 * returns only names and years, so the server enriches the first result page
 * from the batched `thing` endpoint before this DTO reaches the browser.
 */
export const CatalogGamePreviewSchema = CatalogGameSummarySchema.extend({
  imageUrl: NullableUrlSchema,
  minPlayers: NullableNonNegativeIntegerSchema,
  maxPlayers: NullableNonNegativeIntegerSchema,
  minPlaytimeMinutes: NullableNonNegativeIntegerSchema,
  maxPlaytimeMinutes: NullableNonNegativeIntegerSchema,
  bggRating: NullableNonNegativeNumberSchema,
  complexityWeight: NullableNonNegativeNumberSchema,
  categories: z.array(CatalogTaxonomySchema).max(200),
  mechanics: z.array(CatalogTaxonomySchema).max(200),
}).strict();

export const CatalogSearchResultSchema = z
  .object({
    games: z.array(CatalogGameSummarySchema).max(1_000),
  })
  .strict();

export const CatalogPreviewResultSchema = z
  .object({
    games: z.array(CatalogGamePreviewSchema).max(1_000),
  })
  .strict();

export const CatalogHotItemSchema = CatalogGameSummarySchema.extend({
  rank: z.number().int().positive(),
}).strict();

export const CatalogHotPreviewSchema = CatalogGamePreviewSchema.extend({
  rank: z.number().int().positive(),
}).strict();

export const CatalogHotResultSchema = z
  .object({
    games: z.array(CatalogHotItemSchema).max(1_000),
  })
  .strict();

export type CatalogGameType = z.infer<typeof CatalogGameTypeSchema>;
export type CatalogSearchRequest = z.infer<typeof CatalogSearchRequestSchema>;
export type CatalogGameRequest = z.infer<typeof CatalogGameRequestSchema>;
export type CatalogHotRequest = z.infer<typeof CatalogHotRequestSchema>;
export type CatalogTaxonomy = z.infer<typeof CatalogTaxonomySchema>;
export type CatalogGameSummary = z.infer<typeof CatalogGameSummarySchema>;
export type CatalogGameDetail = z.infer<typeof CatalogGameDetailSchema>;
export type CatalogGamePreview = z.infer<typeof CatalogGamePreviewSchema>;
export type CatalogSearchResult = z.infer<typeof CatalogSearchResultSchema>;
export type CatalogPreviewResult = z.infer<typeof CatalogPreviewResultSchema>;
export type CatalogHotItem = z.infer<typeof CatalogHotItemSchema>;
export type CatalogHotPreview = z.infer<typeof CatalogHotPreviewSchema>;
export type CatalogHotResult = z.infer<typeof CatalogHotResultSchema>;
