import type {
  CatalogCacheEntry,
  CatalogCachePort,
} from "./ports";
import type {
  CatalogGameDetail,
  CatalogGameType,
  CatalogHotResult,
  CatalogSearchResult,
} from "./dto";

export class MemoryCatalogCache implements CatalogCachePort {
  private readonly searches = new Map<
    string,
    CatalogCacheEntry<CatalogSearchResult>
  >();
  private readonly games = new Map<
    number,
    CatalogCacheEntry<CatalogGameDetail>
  >();
  private readonly hotLists = new Map<
    CatalogGameType,
    CatalogCacheEntry<CatalogHotResult>
  >();

  async getSearch(queryKey: string) {
    return this.searches.get(queryKey) ?? null;
  }

  async putSearch(
    queryKey: string,
    entry: CatalogCacheEntry<CatalogSearchResult>,
  ) {
    this.searches.set(queryKey, entry);
  }

  async getGame(bggId: number) {
    return this.games.get(bggId) ?? null;
  }

  async putGame(
    bggId: number,
    entry: CatalogCacheEntry<CatalogGameDetail>,
  ) {
    this.games.set(bggId, entry);
  }

  async getHot(type: CatalogGameType) {
    return this.hotLists.get(type) ?? null;
  }

  async putHot(
    type: CatalogGameType,
    entry: CatalogCacheEntry<CatalogHotResult>,
  ) {
    this.hotLists.set(type, entry);
  }

  clear() {
    this.searches.clear();
    this.games.clear();
    this.hotLists.clear();
  }
}
