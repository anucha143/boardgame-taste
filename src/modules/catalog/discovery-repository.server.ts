import { catalogText } from "@/modules/catalog/catalog-text";
import type { SupabaseClient } from "@supabase/supabase-js";

import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { DEMO_GAMES } from "@/modules/demo/data";
import type { Database } from "@/types/database.generated";

import {
  CatalogDiscoveryItemSchema,
  CatalogDiscoveryResultSchema,
  normalizeCatalogDiscoveryRequest,
  type CatalogDiscoveryComplexity,
  type CatalogDiscoveryItem,
  type CatalogDiscoveryRequest,
  type CatalogDiscoveryResult,
} from "./discovery-contract";
import { CatalogTaxonomySchema } from "./dto";
import {
  CatalogDiscoveryCursorError,
  CATALOG_DISCOVERY_CURSOR_TTL_SECONDS,
  createDiscoveryQueryFingerprint,
  decodeDiscoveryCursor,
  encodeDiscoveryCursor,
  type DiscoveryCursorPosition,
} from "./discovery-cursor.server";
import { DemoCatalogSource } from "./demo-source";
import { toPreview } from "./search-preview";
import { assertServerOnly } from "./server-only-guard";

assertServerOnly("catalog/discovery-repository.server");

const COMPLEXITY_BOUNDS: Record<
  CatalogDiscoveryComplexity,
  readonly [number, number]
> = {
  light: [0, 1.5],
  easy: [1.5, 2.5],
  medium: [2.5, 3.5],
  heavy: [3.5, 4.25],
  "very-heavy": [4.25, 5],
};

const DEMO_SNAPSHOT_ID = "00000000-0000-4000-8000-000000000002";
const DEMO_SNAPSHOT_AT = "2026-08-04T00:00:00.000Z";

export type CatalogDiscoveryPayload = Omit<CatalogDiscoveryResult, "requestId">;

export type CatalogDiscoveryRepositoryResult = {
  payload: CatalogDiscoveryPayload;
  snapshotId: string;
  pageType: "first-page" | "cursor-page";
  cacheStrategy: "immutable-snapshot";
};

export interface CatalogDiscoveryRepository {
  discover(
    request: CatalogDiscoveryRequest,
  ): Promise<CatalogDiscoveryRepositoryResult>;
}

export class CatalogDiscoveryUnavailableError extends Error {
  constructor(
    message = "Catalog discovery is unavailable.",
    readonly snapshotId?: string,
  ) {
    super(message);
    this.name = "CatalogDiscoveryUnavailableError";
  }
}

type SnapshotRow = {
  id: string;
  status: string;
  activated_at: string | null;
  source_fetched_at: string;
};

type DiscoveryRpcRow = {
  bgg_id: number;
  primary_name: string;
  year_published: number | null;
  game_rank: number | null;
  average_rating: number | null;
  game_type: string;
  thumbnail_url: string | null;
  image_url: string | null;
  min_players: number | null;
  max_players: number | null;
  min_playtime_minutes: number | null;
  max_playtime_minutes: number | null;
  bgg_rating: number | null;
  complexity_weight: number | null;
  categories: unknown;
  mechanics: unknown;
  detail_available: boolean;
  detail_source_fetched_at: string | null;
  result_count: number | null;
  detail_count: number | null;
  detail_newest_at: string | null;
  sort_score: number;
  rank_key: number;
  rating_key: number;
  name_key: string;
  year_key: number;
  complexity_key: number;
};

export class SupabaseCatalogDiscoveryRepository implements CatalogDiscoveryRepository {
  constructor(private readonly admin: SupabaseClient<Database>) {}

  async discover(
    input: CatalogDiscoveryRequest,
  ): Promise<CatalogDiscoveryRepositoryResult> {
    const request = normalizeRequest(input);
    const cursor = request.cursor
      ? decodeDiscoveryCursor(request.cursor)
      : null;
    const fingerprint = createDiscoveryQueryFingerprint(request);
    if (cursor && cursor.fingerprint !== fingerprint) {
      throw new CatalogDiscoveryCursorError();
    }

    const snapshot = await this.loadSnapshot(cursor?.snapshotId);
    const args: Database["public"]["Functions"]["discover_bgg_catalog"]["Args"] =
      {
        p_snapshot_id: snapshot.id,
        p_query: request.q,
        p_sort: request.sort,
        p_limit: request.limit + 1,
        p_include_metadata: !cursor,
      };
    if (cursor) {
      args.p_after_bgg_id = cursor.position.bggId;
      args.p_after_score = cursor.position.sortScore;
      args.p_after_rank = cursor.position.rankKey;
      args.p_after_rating = cursor.position.ratingKey;
      args.p_after_name = cursor.position.nameKey;
      args.p_after_year = cursor.position.yearKey;
      args.p_after_complexity = cursor.position.complexityKey;
    }
    if (request.players !== undefined) args.p_players = request.players;
    if (request.maxMinutes !== undefined) {
      args.p_max_minutes = request.maxMinutes;
    }
    if (request.complexity) {
      const [minimum, maximum] = COMPLEXITY_BOUNDS[request.complexity];
      args.p_complexity_min = minimum;
      args.p_complexity_max = maximum;
    }
    if (request.type) args.p_game_type = request.type;
    if (request.category) args.p_category = request.category;
    if (request.mechanic) args.p_mechanic = request.mechanic;

    const result = await this.admin.rpc("discover_bgg_catalog", args);
    if (result.error) {
      throw new CatalogDiscoveryUnavailableError(
        `discovery query failed: ${result.error.message}`,
        snapshot.id,
      );
    }

    const rows = (result.data ?? []) as unknown as DiscoveryRpcRow[];
    const hasNextPage = rows.length > request.limit;
    const visibleRows = hasNextPage ? rows.slice(0, request.limit) : rows;
    const firstRow = rows[0];
    const resultCount =
      numberOrNull(firstRow?.result_count) ?? cursor?.resultCount ?? 0;
    const detailCount =
      nonNegativeInteger(firstRow?.detail_count) ?? cursor?.detailCount ?? 0;
    const detailNewestAt =
      validDateOrNull(firstRow?.detail_newest_at) ??
      cursor?.detailNewestAt ??
      null;
    const catalogSnapshotAt =
      validDateOrNull(snapshot.activated_at) ??
      validDateOrNull(snapshot.source_fetched_at);
    if (!catalogSnapshotAt) {
      throw new CatalogDiscoveryUnavailableError(
        "Catalog snapshot freshness metadata is invalid.",
        snapshot.id,
      );
    }
    const items = visibleRows.map(mapDiscoveryRow);
    const nextCursor = hasNextPage
      ? encodeDiscoveryCursor({
          v: 2,
          snapshotId: snapshot.id,
          fingerprint,
          resultCount,
          detailCount,
          detailNewestAt,
          ...cursorLifetime(),
          sort: request.sort,
          position: positionFromRow(visibleRows[visibleRows.length - 1]),
        })
      : null;

    return {
      payload: CatalogDiscoveryResultSchema.omit({ requestId: true }).parse({
        items,
        pageInfo: { nextCursor, hasNextPage },
        resultCount,
        catalogSnapshotAt,
        detailFreshness: {
          newestAt: detailNewestAt,
          coverage:
            detailCount === 0
              ? "none"
              : resultCount !== null && detailCount >= resultCount
                ? "full"
                : "partial",
        },
        coverage: hasHydratedFilters(request)
          ? "hydrated-subset"
          : "full-title-index",
      }),
      snapshotId: snapshot.id,
      pageType: cursor ? "cursor-page" : "first-page",
      cacheStrategy: "immutable-snapshot",
    };
  }

  private async loadSnapshot(snapshotId?: string): Promise<SnapshotRow> {
    const query = this.admin
      .from("bgg_catalog_snapshots")
      .select("id,status,activated_at,source_fetched_at");
    const result = snapshotId
      ? await query
          .eq("id", snapshotId)
          .in("status", ["active", "retired"])
          .maybeSingle()
      : await query
          .eq("status", "active")
          .order("activated_at", { ascending: false })
          .limit(1)
          .maybeSingle();
    if (result.error) {
      throw new CatalogDiscoveryUnavailableError(
        `load catalog snapshot: ${result.error.message}`,
      );
    }
    if (!result.data) {
      throw new CatalogDiscoveryUnavailableError(
        "No usable catalog snapshot is available.",
      );
    }
    return result.data as SnapshotRow;
  }
}

export class DemoCatalogDiscoveryRepository implements CatalogDiscoveryRepository {
  private readonly source = new DemoCatalogSource();
  private readonly now: () => Date;

  constructor(now: () => Date = () => new Date()) {
    this.now = now;
  }

  async discover(
    input: CatalogDiscoveryRequest,
  ): Promise<CatalogDiscoveryRepositoryResult> {
    const request = normalizeRequest(input);
    const cursor = request.cursor
      ? decodeDiscoveryCursor(request.cursor)
      : null;
    const fingerprint = createDiscoveryQueryFingerprint(request);
    if (
      cursor &&
      (cursor.fingerprint !== fingerprint ||
        cursor.snapshotId !== DEMO_SNAPSHOT_ID)
    ) {
      throw new CatalogDiscoveryCursorError();
    }

    const details = await this.source.getGames(
      DEMO_GAMES.map((game) => ({ bggId: game.bggId })),
    );
    const detailById = new Map(details.map((detail) => [detail.bggId, detail]));
    const rows = DEMO_GAMES.map((game, index) => {
      const detail = detailById.get(game.bggId);
      const summary = {
        bggId: game.bggId,
        type: game.type,
        primaryName: game.title,
        yearPublished: game.year,
        thumbnailUrl: null,
        bggUrl: `https://boardgamegeek.com/boardgame/${game.bggId}`,
      } as const;
      const preview = toPreview(summary, detail);
      return {
        item: CatalogDiscoveryItemSchema.parse({
          ...preview,
          gameRank: index + 1,
          averageRating: detail?.bggRating ?? null,
          detailAvailable: Boolean(detail),
        }),
        position: {
          bggId: game.bggId,
          sortScore: relevanceScore(game.title, request.q),
          rankKey: index + 1,
          ratingKey: detail?.bggRating ?? -1,
          nameKey: game.title.toLocaleLowerCase("en-US"),
          yearKey: game.year,
          complexityKey: detail?.complexityWeight ?? 999,
        },
      };
    }).filter((row) => matchesDemoFilters(row.item, request));

    rows.sort((left, right) => compareRows(left, right, request.sort));
    const visibleAfterCursor = cursor
      ? rows.filter((row) =>
          isAfter(row.position, cursor.position, request.sort),
        )
      : rows;
    const resultCount = rows.length;
    const hasNextPage = visibleAfterCursor.length > request.limit;
    const visibleRows = hasNextPage
      ? visibleAfterCursor.slice(0, request.limit)
      : visibleAfterCursor;
    const newestAt = this.now().toISOString();
    const nextCursor = hasNextPage
      ? encodeDiscoveryCursor({
          v: 2,
          snapshotId: DEMO_SNAPSHOT_ID,
          fingerprint,
          resultCount,
          detailCount: resultCount,
          detailNewestAt: newestAt,
          ...cursorLifetime(),
          sort: request.sort,
          position: visibleRows[visibleRows.length - 1].position,
        })
      : null;

    return {
      payload: {
        items: visibleRows.map((row) => row.item),
        pageInfo: { nextCursor, hasNextPage },
        resultCount,
        catalogSnapshotAt: DEMO_SNAPSHOT_AT,
        detailFreshness: {
          newestAt,
          coverage: resultCount > 0 ? "full" : "none",
        },
        coverage: hasHydratedFilters(request)
          ? "hydrated-subset"
          : "full-title-index",
      },
      snapshotId: DEMO_SNAPSHOT_ID,
      pageType: cursor ? "cursor-page" : "first-page",
      cacheStrategy: "immutable-snapshot",
    };
  }
}

let globalRepository: CatalogDiscoveryRepository | null = null;

export function getCatalogDiscoveryRepository(): CatalogDiscoveryRepository {
  if (globalRepository) return globalRepository;
  if (env.APP_DATA_MODE === "supabase") {
    const admin = createAdminClient();
    if (!admin) {
      throw new CatalogDiscoveryUnavailableError(
        "Supabase catalog discovery is not configured.",
      );
    }
    globalRepository = new SupabaseCatalogDiscoveryRepository(admin);
  } else {
    globalRepository = new DemoCatalogDiscoveryRepository();
  }
  return globalRepository;
}

export function resetCatalogDiscoveryRepositoryForTests() {
  globalRepository = null;
}

function normalizeRequest(
  input: CatalogDiscoveryRequest,
): CatalogDiscoveryRequest {
  return normalizeCatalogDiscoveryRequest(input);
}

function cursorLifetime() {
  const issuedAt = Math.floor(Date.now() / 1000);
  return {
    issuedAt,
    expiresAt: issuedAt + CATALOG_DISCOVERY_CURSOR_TTL_SECONDS,
  };
}

function positionFromRow(row: DiscoveryRpcRow): DiscoveryCursorPosition {
  return {
    bggId: row.bgg_id,
    sortScore: row.sort_score,
    rankKey: row.rank_key,
    ratingKey: row.rating_key,
    nameKey: row.name_key,
    yearKey: row.year_key,
    complexityKey: row.complexity_key,
  };
}

function mapDiscoveryRow(row: DiscoveryRpcRow): CatalogDiscoveryItem {
  return CatalogDiscoveryItemSchema.parse({
    bggId: row.bgg_id,
    type: row.game_type === "boardgameexpansion" ? row.game_type : "boardgame",
    primaryName: catalogText(row.primary_name),
    yearPublished: integerOrNull(row.year_published),
    thumbnailUrl: urlOrNull(row.thumbnail_url),
    imageUrl: urlOrNull(row.image_url),
    minPlayers: integerOrNull(row.min_players),
    maxPlayers: integerOrNull(row.max_players),
    minPlaytimeMinutes: integerOrNull(row.min_playtime_minutes),
    maxPlaytimeMinutes: integerOrNull(row.max_playtime_minutes),
    bggRating: numberOrNull(row.bgg_rating),
    complexityWeight: numberOrNull(row.complexity_weight),
    categories: parseTaxonomies(row.categories),
    mechanics: parseTaxonomies(row.mechanics),
    gameRank: integerOrNull(row.game_rank),
    averageRating: numberOrNull(row.average_rating),
    bggUrl: `https://boardgamegeek.com/boardgame/${row.bgg_id}`,
    detailAvailable: row.detail_available,
  });
}

function parseTaxonomies(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const parsed = CatalogTaxonomySchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

function urlOrNull(value: string | null | undefined): string | null {
  if (!value) return null;
  return /^https?:\/\//u.test(value) ? value : null;
}

function numberOrNull(value: number | null | undefined): number | null {
  return value !== null && value !== undefined && Number.isFinite(Number(value))
    ? Number(value)
    : null;
}

function integerOrNull(value: number | null | undefined): number | null {
  const parsed = numberOrNull(value);
  return parsed !== null && Number.isInteger(parsed) ? parsed : null;
}

function nonNegativeInteger(value: number | null | undefined): number | null {
  const parsed = integerOrNull(value);
  return parsed !== null && parsed >= 0 ? parsed : null;
}

function validDateOrNull(value: string | null | undefined): string | null {
  return value && !Number.isNaN(Date.parse(value))
    ? new Date(value).toISOString()
    : null;
}

function hasHydratedFilters(request: CatalogDiscoveryRequest) {
  return Boolean(
    request.players ??
    request.maxMinutes ??
    request.complexity ??
    request.type ??
    request.category ??
    request.mechanic,
  );
}

function relevanceScore(name: string, query: string) {
  if (!query) return 0;
  const normalizedName = name.toLocaleLowerCase("en-US");
  if (normalizedName === query) return 3;
  if (normalizedName.startsWith(query)) return 2;
  return normalizedName.includes(query) ? 1 : 0;
}

type DemoRow = {
  item: CatalogDiscoveryItem;
  position: DiscoveryCursorPosition;
};

function matchesDemoFilters(
  item: CatalogDiscoveryItem,
  request: CatalogDiscoveryRequest,
) {
  const bounds = request.complexity
    ? COMPLEXITY_BOUNDS[request.complexity]
    : null;
  return (
    (request.players === undefined ||
      (item.minPlayers !== null &&
        item.maxPlayers !== null &&
        item.minPlayers <= request.players &&
        item.maxPlayers >= request.players)) &&
    (request.maxMinutes === undefined ||
      (item.maxPlaytimeMinutes !== null &&
        item.maxPlaytimeMinutes <= request.maxMinutes)) &&
    (bounds === null ||
      (item.complexityWeight !== null &&
        item.complexityWeight >= bounds[0] &&
        item.complexityWeight <= bounds[1])) &&
    (request.type === undefined || item.type === request.type) &&
    (request.category === undefined ||
      item.categories.some(
        (taxonomy) =>
          taxonomy.name.toLocaleLowerCase("en-US") === request.category,
      )) &&
    (request.mechanic === undefined ||
      item.mechanics.some(
        (taxonomy) =>
          taxonomy.name.toLocaleLowerCase("en-US") === request.mechanic,
      )) &&
    (request.q === "" ||
      item.primaryName.toLocaleLowerCase("en-US").includes(request.q))
  );
}

function compareRows(
  left: DemoRow,
  right: DemoRow,
  sort: CatalogDiscoveryRequest["sort"],
) {
  const a = left.position;
  const b = right.position;
  if (sort === "relevance") {
    return (
      b.sortScore - a.sortScore ||
      a.rankKey - b.rankKey ||
      b.ratingKey - a.ratingKey ||
      a.nameKey.localeCompare(b.nameKey) ||
      a.bggId - b.bggId
    );
  }
  if (sort === "rank") {
    return (
      a.rankKey - b.rankKey ||
      b.ratingKey - a.ratingKey ||
      a.nameKey.localeCompare(b.nameKey) ||
      a.bggId - b.bggId
    );
  }
  if (sort === "rating" || sort === "rating-ranked") {
    return (
      b.ratingKey - a.ratingKey ||
      a.rankKey - b.rankKey ||
      a.nameKey.localeCompare(b.nameKey) ||
      a.bggId - b.bggId
    );
  }
  if (sort === "name") {
    return a.nameKey.localeCompare(b.nameKey) || a.bggId - b.bggId;
  }
  if (sort === "year") {
    return (
      b.yearKey - a.yearKey ||
      a.rankKey - b.rankKey ||
      b.ratingKey - a.ratingKey ||
      a.nameKey.localeCompare(b.nameKey) ||
      a.bggId - b.bggId
    );
  }
  return (
    a.complexityKey - b.complexityKey ||
    a.rankKey - b.rankKey ||
    b.ratingKey - a.ratingKey ||
    a.nameKey.localeCompare(b.nameKey) ||
    a.bggId - b.bggId
  );
}

function isAfter(
  candidate: DiscoveryCursorPosition,
  cursor: DiscoveryCursorPosition,
  sort: CatalogDiscoveryRequest["sort"],
) {
  if (sort === "relevance") {
    return comparePositions(
      candidate.sortScore,
      cursor.sortScore,
      candidate.rankKey,
      cursor.rankKey,
      candidate.ratingKey,
      cursor.ratingKey,
      candidate.nameKey,
      cursor.nameKey,
      candidate.bggId,
      cursor.bggId,
      true,
      false,
      true,
    );
  }
  if (sort === "rank") {
    return comparePositions(
      candidate.rankKey,
      cursor.rankKey,
      candidate.ratingKey,
      cursor.ratingKey,
      0,
      0,
      candidate.nameKey,
      cursor.nameKey,
      candidate.bggId,
      cursor.bggId,
      false,
      true,
      false,
    );
  }
  if (sort === "rating" || sort === "rating-ranked") {
    return comparePositions(
      candidate.ratingKey,
      cursor.ratingKey,
      candidate.rankKey,
      cursor.rankKey,
      0,
      0,
      candidate.nameKey,
      cursor.nameKey,
      candidate.bggId,
      cursor.bggId,
      true,
      false,
      false,
    );
  }
  if (sort === "name") {
    return (
      candidate.nameKey > cursor.nameKey ||
      (candidate.nameKey === cursor.nameKey && candidate.bggId > cursor.bggId)
    );
  }
  if (sort === "year") {
    return comparePositions(
      candidate.yearKey,
      cursor.yearKey,
      candidate.rankKey,
      cursor.rankKey,
      candidate.ratingKey,
      cursor.ratingKey,
      candidate.nameKey,
      cursor.nameKey,
      candidate.bggId,
      cursor.bggId,
      true,
      false,
      true,
    );
  }
  return comparePositions(
    candidate.complexityKey,
    cursor.complexityKey,
    candidate.rankKey,
    cursor.rankKey,
    candidate.ratingKey,
    cursor.ratingKey,
    candidate.nameKey,
    cursor.nameKey,
    candidate.bggId,
    cursor.bggId,
    false,
    false,
    true,
  );
}

function comparePositions(
  primary: number,
  cursorPrimary: number,
  secondary: number,
  cursorSecondary: number,
  tertiary: number,
  cursorTertiary: number,
  name: string,
  cursorName: string,
  bggId: number,
  cursorBggId: number,
  primaryDescending: boolean,
  secondaryDescending: boolean,
  tertiaryDescending: boolean,
) {
  if (primary !== cursorPrimary) {
    return primaryDescending
      ? primary < cursorPrimary
      : primary > cursorPrimary;
  }
  if (secondary !== cursorSecondary) {
    return secondaryDescending
      ? secondary < cursorSecondary
      : secondary > cursorSecondary;
  }
  if (tertiary !== cursorTertiary) {
    return tertiaryDescending
      ? tertiary < cursorTertiary
      : tertiary > cursorTertiary;
  }
  if (name !== cursorName) return name > cursorName;
  return bggId > cursorBggId;
}
