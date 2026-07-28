import {
  CatalogGameRequestSchema,
  CatalogHotRequestSchema,
  CatalogSearchRequestSchema,
  type CatalogGameDetail,
  type CatalogGameRequest,
  type CatalogGameType,
  type CatalogHotRequest,
  type CatalogHotResult,
  type CatalogSearchRequest,
  type CatalogSearchResult,
} from "./dto";
import { BggFixtureNotFoundError } from "./errors";
import { parseCatalogInput } from "./input-validation";
import type { CatalogSourcePort } from "./ports";
import { BggXmlMapper } from "./bgg-xml-mapper";

export interface BggFixtureSet {
  search?: Readonly<Record<string, string>>;
  thing?: Readonly<Record<number, string>>;
  hot?: Readonly<Partial<Record<CatalogGameType, string>>>;
}

/**
 * Deterministic adapter for development/tests. Callers provide sanitized XML;
 * this class performs no file access and can never issue a network request.
 */
export class BggFixtureAdapter implements CatalogSourcePort {
  constructor(
    private readonly fixtures: BggFixtureSet,
    private readonly xmlMapper = new BggXmlMapper(),
  ) {}

  async search(request: CatalogSearchRequest): Promise<CatalogSearchResult> {
    const input = parseCatalogInput(() =>
      CatalogSearchRequestSchema.parse(request),
    );
    const key = normalizeFixtureSearchKey(input.query);
    const xml = this.fixtures.search?.[key];
    if (xml === undefined) {
      throw new BggFixtureNotFoundError("search");
    }
    return this.xmlMapper.parseSearch(xml);
  }

  async getGame(request: CatalogGameRequest): Promise<CatalogGameDetail> {
    const input = parseCatalogInput(() =>
      CatalogGameRequestSchema.parse(request),
    );
    const xml = this.fixtures.thing?.[input.bggId];
    if (xml === undefined) {
      throw new BggFixtureNotFoundError("thing");
    }
    return this.xmlMapper.parseThing(xml);
  }

  async getGames(requests: CatalogGameRequest[]): Promise<CatalogGameDetail[]> {
    return Promise.all(requests.map((request) => this.getGame(request)));
  }

  async hot(
    request: CatalogHotRequest = { type: "boardgame" },
  ): Promise<CatalogHotResult> {
    const input = parseCatalogInput(() =>
      CatalogHotRequestSchema.parse(request),
    );
    const xml = this.fixtures.hot?.[input.type];
    if (xml === undefined) {
      throw new BggFixtureNotFoundError("hot");
    }
    return this.xmlMapper.parseHot(xml);
  }
}

export function normalizeFixtureSearchKey(query: string): string {
  return query.trim().toLocaleLowerCase("en-US");
}
