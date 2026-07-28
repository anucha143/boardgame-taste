"use client";

import { useEffect, useMemo, useState } from "react";

import type { CatalogGameDetail } from "./dto";
import { DEMO_GAMES } from "@/modules/demo/data";

export interface DisplayGame {
  bggId: number;
  title: string;
  year: number | null;
  players?: readonly [number, number];
  playtime?: readonly [number, number];
  bggRating?: number | null;
  complexity?: number | null;
  description?: string | null;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  categories?: string[];
  mechanics?: string[];
  cover?: { background: string; foreground: string };
}

const gameCache = new Map<number, DisplayGame>(
  DEMO_GAMES.map((game) => [game.bggId, game]),
);
const serverLoaded = new Set<number>();
const requests = new Map<number, Promise<DisplayGame | null>>();

function toDisplayGame(game: CatalogGameDetail): DisplayGame {
  return {
    bggId: game.bggId,
    title: game.primaryName,
    year: game.yearPublished,
    ...(game.minPlayers != null && game.maxPlayers != null
      ? { players: [game.minPlayers, game.maxPlayers] as const }
      : {}),
    ...(game.minPlaytimeMinutes != null && game.maxPlaytimeMinutes != null
      ? {
          playtime: [game.minPlaytimeMinutes, game.maxPlaytimeMinutes] as const,
        }
      : {}),
    bggRating: game.bggRating,
    complexity: game.complexityWeight,
    description: game.description,
    imageUrl: game.imageUrl,
    thumbnailUrl: game.thumbnailUrl,
    categories: game.categories.map((item) => item.name),
    mechanics: game.mechanics.map((item) => item.name),
  };
}

function requestGame(bggId: number) {
  const existing = requests.get(bggId);
  if (existing) return existing;
  const request = fetch(`/api/catalog/games/${bggId}`, {
    headers: { accept: "application/json" },
  })
    .then(async (response) => {
      if (!response.ok) return null;
      const payload = (await response.json()) as { data: CatalogGameDetail };
      const game = toDisplayGame(payload.data);
      gameCache.set(bggId, game);
      serverLoaded.add(bggId);
      return game;
    })
    .catch(() => null)
    .finally(() => requests.delete(bggId));
  requests.set(bggId, request);
  return request;
}

export function useCatalogGames(gameIds: number[]) {
  const key = [...new Set(gameIds)].sort((a, b) => a - b).join(",");
  const ids = useMemo(() => (key ? key.split(",").map(Number) : []), [key]);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    // Demo entries are immediate visual fallbacks, not authoritative cache
    // records. Refresh each ID from the server once per browser runtime so a
    // live deployment never keeps fixture metadata merely because IDs overlap.
    const missing = ids.filter((id) => !serverLoaded.has(id));
    if (missing.length === 0) return;
    let active = true;
    void Promise.all(missing.slice(0, 50).map(requestGame)).then(() => {
      if (active) setVersion((current) => current + 1);
    });
    return () => {
      active = false;
    };
  }, [ids]);

  return useMemo(() => {
    void version;
    return new Map(
      ids
        .map((id) => [id, gameCache.get(id)] as const)
        .filter((entry): entry is readonly [number, DisplayGame] =>
          Boolean(entry[1]),
        ),
    );
  }, [ids, version]);
}
