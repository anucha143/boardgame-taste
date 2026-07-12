import {
  CatalogGameDetailSchema,
  CatalogHotRequestSchema,
  CatalogHotResultSchema,
  CatalogSearchRequestSchema,
  CatalogSearchResultSchema,
  type CatalogGameDetail,
  type CatalogGameRequest,
  type CatalogHotRequest,
  type CatalogHotResult,
  type CatalogSearchRequest,
  type CatalogSearchResult,
} from "./dto";
import { BggGameNotFoundError } from "./errors";
import type { CatalogSourcePort } from "./ports";
import { DEMO_GAMES } from "@/modules/demo/data";

export class DemoCatalogSource implements CatalogSourcePort {
  async search(request: CatalogSearchRequest): Promise<CatalogSearchResult> {
    const input = CatalogSearchRequestSchema.parse(request);
    const needle = input.query.toLocaleLowerCase();
    return CatalogSearchResultSchema.parse({
      games: DEMO_GAMES.filter((game) =>
        input.exact
          ? game.title.toLocaleLowerCase() === needle
          : game.title.toLocaleLowerCase().includes(needle),
      ).map(toSummary),
    });
  }

  async getGame(request: CatalogGameRequest): Promise<CatalogGameDetail> {
    const game = DEMO_GAMES.find((item) => item.bggId === request.bggId);
    if (!game) throw new BggGameNotFoundError();
    return CatalogGameDetailSchema.parse({
      ...toSummary(game),
      alternateNames: [],
      description: game.description,
      imageUrl: null,
      minPlayers: game.players[0],
      maxPlayers: game.players[1],
      minPlaytimeMinutes: game.playtime[0],
      maxPlaytimeMinutes: game.playtime[1],
      minAge: null,
      bggRating: game.bggRating,
      bayesRating: null,
      complexityWeight: game.complexity,
      categories: game.categories.map((name, index) => ({
        bggId: 900_000 + index,
        name,
      })),
      mechanics: game.mechanics.map((name, index) => ({
        bggId: 800_000 + index,
        name,
      })),
    });
  }

  async hot(request: CatalogHotRequest = { type: "boardgame" }): Promise<CatalogHotResult> {
    const input = CatalogHotRequestSchema.parse(request);
    return CatalogHotResultSchema.parse({
      games: DEMO_GAMES.filter((game) => game.type === input.type)
        .slice(0, 6)
        .map((game, index) => ({ ...toSummary(game), rank: index + 1 })),
    });
  }
}

function toSummary(game: (typeof DEMO_GAMES)[number]) {
  return {
    bggId: game.bggId,
    type: game.type,
    primaryName: game.title,
    yearPublished: game.year,
    thumbnailUrl: null,
    bggUrl: `https://boardgamegeek.com/boardgame/${game.bggId}`,
  };
}
