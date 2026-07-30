import type {
  CatalogGameDetail,
  CatalogGameRequest,
  CatalogGameType,
  CatalogHotRequest,
  CatalogHotResult,
  CatalogSearchRequest,
  CatalogSearchResult,
} from "./dto";
import type {
  CatalogCacheEntry,
  CatalogCachePort,
  CatalogSourcePort,
} from "./ports";
import { createSearchCacheKey } from "./ports";
import { SingleFlight } from "./single-flight";

const SEARCH_FRESH_MS = 15 * 60 * 1_000;
const SEARCH_STALE_MS = 24 * 60 * 60 * 1_000;
const GAME_FRESH_MS = 7 * 24 * 60 * 60 * 1_000;
const GAME_STALE_MS = 30 * 24 * 60 * 60 * 1_000;
const HOT_FRESH_MS = 60 * 60 * 1_000;
const HOT_STALE_MS = 24 * 60 * 60 * 1_000;

export interface CatalogServiceResult<T> {
  data: T;
  cache: "miss" | "fresh" | "stale";
  fetchedAt: string;
}

export class CatalogService {
  private readonly singleFlight = new SingleFlight();

  constructor(
    private readonly source: CatalogSourcePort,
    private readonly cache: CatalogCachePort,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async search(
    request: CatalogSearchRequest,
  ): Promise<CatalogServiceResult<CatalogSearchResult>> {
    const key = createSearchCacheKey(request);
    return this.getWithCache(
      () => this.cache.getSearch(key),
      (entry) => this.cache.putSearch(key, entry),
      () => this.source.search(request),
      SEARCH_FRESH_MS,
      SEARCH_STALE_MS,
    );
  }

  async getGame(
    request: CatalogGameRequest,
  ): Promise<CatalogServiceResult<CatalogGameDetail>> {
    return this.singleFlight.run(`game:${request.bggId}`, () =>
      this.getWithCache(
        () => this.cache.getGame(request.bggId),
        (entry) => this.cache.putGame(request.bggId, entry),
        () => this.source.getGame(request),
        GAME_FRESH_MS,
        GAME_STALE_MS,
      ),
    );
  }

  async getGames(requests: CatalogGameRequest[]): Promise<CatalogGameDetail[]> {
    const uniqueIds = [
      ...new Set(
        requests
          .map((request) => request.bggId)
          .filter((bggId) => Number.isSafeInteger(bggId) && bggId > 0),
      ),
    ];
    if (uniqueIds.length === 0) return [];
    if (uniqueIds.length > 20) {
      throw new RangeError("Catalog detail batches are limited to 20 games.");
    }

    const now = this.now();
    const cached = await Promise.all(
      uniqueIds.map(async (bggId) => ({
        bggId,
        entry: await this.cache.getGame(bggId),
      })),
    );
    const resolved = new Map<number, CatalogGameDetail>();
    const pendingIds: number[] = [];

    for (const item of cached) {
      if (item.entry && item.entry.freshUntil > now) {
        resolved.set(item.bggId, item.entry.value);
      } else {
        pendingIds.push(item.bggId);
      }
    }

    let loadError: unknown;
    if (pendingIds.length > 0) {
      try {
        const loaded = await this.source.getGames(
          pendingIds.map((bggId) => ({ bggId })),
        );
        const fetchedAt = this.now();
        await Promise.all(
          loaded.map(async (game) => {
            resolved.set(game.bggId, game);
            await this.cache.putGame(game.bggId, {
              value: game,
              fetchedAt,
              freshUntil: new Date(fetchedAt.getTime() + GAME_FRESH_MS),
              staleUntil: new Date(fetchedAt.getTime() + GAME_STALE_MS),
            });
          }),
        );
      } catch (error) {
        loadError = error;
      }
    }

    for (const item of cached) {
      if (
        !resolved.has(item.bggId) &&
        item.entry &&
        item.entry.staleUntil > now
      ) {
        resolved.set(item.bggId, item.entry.value);
      }
    }

    const ordered = uniqueIds
      .map((bggId) => resolved.get(bggId))
      .filter((game): game is CatalogGameDetail => Boolean(game));
    if (ordered.length === 0 && loadError) throw loadError;
    return ordered;
  }

  async hot(
    request: CatalogHotRequest = { type: "boardgame" },
  ): Promise<CatalogServiceResult<CatalogHotResult>> {
    const type: CatalogGameType = request.type;
    return this.getWithCache(
      () => this.cache.getHot(type),
      (entry) => this.cache.putHot(type, entry),
      () => this.source.hot(request),
      HOT_FRESH_MS,
      HOT_STALE_MS,
    );
  }

  private async getWithCache<T>(
    read: () => Promise<CatalogCacheEntry<T> | null>,
    write: (entry: CatalogCacheEntry<T>) => Promise<void>,
    load: () => Promise<T>,
    freshMs: number,
    staleMs: number,
  ): Promise<CatalogServiceResult<T>> {
    const cached = await read();
    const now = this.now();
    if (cached && cached.freshUntil > now) {
      return {
        data: cached.value,
        cache: "fresh",
        fetchedAt: cached.fetchedAt.toISOString(),
      };
    }

    try {
      const data = await load();
      const fetchedAt = this.now();
      await write({
        value: data,
        fetchedAt,
        freshUntil: new Date(fetchedAt.getTime() + freshMs),
        staleUntil: new Date(fetchedAt.getTime() + staleMs),
      });
      return { data, cache: "miss", fetchedAt: fetchedAt.toISOString() };
    } catch (error) {
      if (cached && cached.staleUntil > now) {
        return {
          data: cached.value,
          cache: "stale",
          fetchedAt: cached.fetchedAt.toISOString(),
        };
      }
      throw error;
    }
  }
}
