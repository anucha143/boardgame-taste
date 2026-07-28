import type {
  CatalogGameDetail,
  CatalogGameRequest,
  CatalogGameType,
  CatalogHotRequest,
  CatalogHotResult,
  CatalogSearchRequest,
  CatalogSearchResult,
} from "./dto";

export interface CatalogSourcePort {
  search(request: CatalogSearchRequest): Promise<CatalogSearchResult>;
  getGame(request: CatalogGameRequest): Promise<CatalogGameDetail>;
  getGames(requests: CatalogGameRequest[]): Promise<CatalogGameDetail[]>;
  hot(request?: CatalogHotRequest): Promise<CatalogHotResult>;
}

export interface CatalogCacheEntry<T> {
  value: T;
  fetchedAt: Date;
  freshUntil: Date;
  staleUntil: Date;
}

/**
 * Persistence boundary for BGG-derived data. Implementations must store only
 * mapped DTOs and source timestamps, never the application token or raw XML.
 */
export interface CatalogCachePort {
  getSearch(
    queryKey: string,
  ): Promise<CatalogCacheEntry<CatalogSearchResult> | null>;
  putSearch(
    queryKey: string,
    entry: CatalogCacheEntry<CatalogSearchResult>,
  ): Promise<void>;
  getGame(bggId: number): Promise<CatalogCacheEntry<CatalogGameDetail> | null>;
  putGame(
    bggId: number,
    entry: CatalogCacheEntry<CatalogGameDetail>,
  ): Promise<void>;
  getHot(
    type: CatalogGameType,
  ): Promise<CatalogCacheEntry<CatalogHotResult> | null>;
  putHot(
    type: CatalogGameType,
    entry: CatalogCacheEntry<CatalogHotResult>,
  ): Promise<void>;
}

export function createSearchCacheKey(request: CatalogSearchRequest): string {
  const normalizedQuery = request.query.trim().toLocaleLowerCase("en-US");
  return `${normalizedQuery}|exact=${request.exact ? "1" : "0"}`;
}
