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
    return this.getWithCache(
      () => this.cache.getGame(request.bggId),
      (entry) => this.cache.putGame(request.bggId, entry),
      () => this.source.getGame(request),
      GAME_FRESH_MS,
      GAME_STALE_MS,
    );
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
