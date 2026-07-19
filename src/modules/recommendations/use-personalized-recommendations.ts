"use client";

import { useEffect, useMemo, useState } from "react";

import type { CatalogHotResult } from "@/modules/catalog/dto";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { DEMO_GAMES } from "@/modules/demo/data";
import { useDemoStore } from "@/modules/demo/store";

import { deriveTasteSignalWeights, rankRecommendations } from "./scoring";

export function usePersonalizedRecommendations(limit = 12) {
  const { library, plays, profile, hiddenRecommendations } = useDemoStore();
  const [candidateIds, setCandidateIds] = useState(
    DEMO_GAMES.map((game) => game.bggId),
  );

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/catalog/hot", {
      headers: { accept: "application/json" },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return (await response.json()) as { data: CatalogHotResult };
      })
      .then((payload) => {
        if (payload?.data.games.length) {
          setCandidateIds(payload.data.games.map((game) => game.bggId));
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const catalogIds = useMemo(
    () => [...new Set([...candidateIds, ...library.map((entry) => entry.gameId)])],
    [candidateIds, library],
  );
  const catalog = useCatalogGames(catalogIds);
  return useMemo(() => {
    const playCounts = new Map<number, number>();
    for (const play of plays) {
      playCounts.set(play.gameId, (playCounts.get(play.gameId) ?? 0) + 1);
    }
    const tasteSignals = deriveTasteSignalWeights(
      library.flatMap((entry) => {
        const game = catalog.get(entry.gameId);
        return game?.mechanics && game.categories
          ? [
              {
                mechanics: game.mechanics,
                categories: game.categories,
                favorite: entry.statuses.includes("favorite"),
                personalRating: entry.personalRating,
                playCount: playCounts.get(entry.gameId) ?? 0,
              },
            ]
          : [];
      }),
    );
    const candidates = candidateIds
      .map((id) => catalog.get(id))
      .filter(
        (game) =>
          game?.players &&
          game.playtime &&
          game.categories &&
          game.mechanics &&
          game.bggRating !== undefined,
      )
      .map((game) => ({
        id: game!.bggId,
        players: game!.players!,
        playtime: game!.playtime!,
        complexity:
          game!.complexity ??
          DEMO_GAMES.find((item) => item.bggId === game!.bggId)?.complexity ??
          (profile.preferredComplexity[0] + profile.preferredComplexity[1]) / 2,
        mechanics: game!.mechanics!,
        categories: game!.categories!,
      }));
    return rankRecommendations(
      candidates,
      {
        preferredPlayers: profile.preferredPlayers,
        preferredDuration: profile.preferredDuration,
        preferredComplexity: profile.preferredComplexity,
        favoriteMechanics: profile.favoriteMechanics,
        favoriteCategories: profile.favoriteCategories,
        implicitMechanicWeights: tasteSignals.mechanics,
        implicitCategoryWeights: tasteSignals.categories,
        excludedGameIds: new Set(library.map((entry) => entry.gameId)),
        dislikedGameIds: new Set(
          library
            .filter((entry) => entry.statuses.includes("disliked"))
            .map((entry) => entry.gameId),
        ),
        playedGameIds: new Set(plays.map((play) => play.gameId)),
      },
      limit,
    )
      .filter((item) => !hiddenRecommendations.includes(item.gameId))
      .map((item) => ({
        gameId: item.gameId,
        score: item.score,
        scoreComponents: item.scoreComponents,
        reasons: item.reasons,
      }));
  }, [
    candidateIds,
    catalog,
    hiddenRecommendations,
    library,
    limit,
    plays,
    profile,
  ]);
}
