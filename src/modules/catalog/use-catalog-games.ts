"use client";

import { catalogText } from "@/modules/catalog/catalog-text";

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
const retryable = new Set<number>();
const retryAttempts = new Map<number, number>();
const retryDelays = new Map<number, number>();
const MAX_RETRY_ATTEMPTS = 4;

function clearRetry(bggId: number) {
  retryable.delete(bggId);
  retryAttempts.delete(bggId);
  retryDelays.delete(bggId);
}

function scheduleRetry(bggId: number, retryAfter?: string | null) {
  const attempt = (retryAttempts.get(bggId) ?? 0) + 1;
  if (attempt >= MAX_RETRY_ATTEMPTS) {
    clearRetry(bggId);
    return;
  }
  const retryAfterSeconds = Number(retryAfter);
  const delay =
    Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0
      ? Math.min(retryAfterSeconds * 1_000, 60_000)
      : Math.min(500 * 2 ** (attempt - 1), 4_000);
  retryAttempts.set(bggId, attempt);
  retryDelays.set(bggId, delay);
  retryable.add(bggId);
}

function toDisplayGame(game: CatalogGameDetail): DisplayGame {
  return {
    bggId: game.bggId,
    title: catalogText(game.primaryName),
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
      if (
        response.status === 202 ||
        response.status === 429 ||
        response.status >= 500
      ) {
        scheduleRetry(bggId, response.headers.get("retry-after"));
        if (response.status === 202) {
          const payload = (await response.json().catch(() => null)) as {
            data?: { bggId?: number; primaryName?: string };
          } | null;
          if (
            payload?.data?.bggId === bggId &&
            typeof payload.data.primaryName === "string"
          ) {
            const game = {
              bggId,
              title: catalogText(payload.data.primaryName),
              year: null,
            };
            gameCache.set(bggId, game);
            return game;
          }
        }
        return null;
      }
      clearRetry(bggId);
      if (!response.ok) return null;
      const payload = (await response.json()) as { data: CatalogGameDetail };
      const game = toDisplayGame(payload.data);
      gameCache.set(bggId, game);
      serverLoaded.add(bggId);
      return game;
    })
    .catch(() => {
      scheduleRetry(bggId);
      return null;
    })
    .finally(() => requests.delete(bggId));
  requests.set(bggId, request);
  return request;
}

export function useCatalogGames(gameIds: number[], retryNonce = 0) {
  const key = [...new Set(gameIds)].sort((a, b) => a - b).join(",");
  const ids = useMemo(() => (key ? key.split(",").map(Number) : []), [key]);
  const [version, setVersion] = useState(0);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    // Demo entries are immediate visual fallbacks, not authoritative cache
    // records. Refresh each ID from the server once per browser runtime so a
    // live deployment never keeps fixture metadata merely because IDs overlap.
    const missing = ids.filter((id) => !serverLoaded.has(id));
    if (missing.length === 0) return;
    let active = true;
    let retryTimer: number | undefined;
    async function load() {
      for (let offset = 0; offset < missing.length; offset += 50) {
        const games = await Promise.all(
          missing.slice(offset, offset + 50).map(requestGame),
        );
        if (!active) return;
        if (games.some(Boolean)) setVersion((current) => current + 1);
      }
      const retryIds = missing.filter((id) => retryable.has(id));
      if (retryIds.length > 0) {
        retryTimer = window.setTimeout(
          () => setRetryTick((current) => current + 1),
          Math.max(...retryIds.map((id) => retryDelays.get(id) ?? 500)),
        );
      }
    }
    void load();
    return () => {
      active = false;
      if (retryTimer !== undefined) window.clearTimeout(retryTimer);
    };
  }, [ids, retryNonce, retryTick]);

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
