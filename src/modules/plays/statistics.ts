import type { DemoPlay } from "@/modules/demo/types";

export interface PlayStatistics {
  totalPlays: number;
  uniqueGames: number;
  totalDurationMinutes: number;
  durationRecordedPlays: number;
  mostPlayedGameId: number | null;
  topCategory: string | null;
  topMechanic: string | null;
  monthly: Array<{ month: string; count: number }>;
}

export function calculatePlayStatistics(
  plays: readonly DemoPlay[],
  games: ReadonlyMap<
    number,
    { categories?: readonly string[]; mechanics?: readonly string[] }
  > = new Map(),
): PlayStatistics {
  const counts = new Map<number, number>();
  const monthly = new Map<string, number>();
  const categoryCounts = new Map<string, number>();
  const mechanicCounts = new Map<string, number>();
  let totalDurationMinutes = 0;
  let durationRecordedPlays = 0;

  for (const play of plays) {
    counts.set(play.gameId, (counts.get(play.gameId) ?? 0) + 1);
    const month = play.playedOn.slice(0, 7);
    monthly.set(month, (monthly.get(month) ?? 0) + 1);
    const game = games.get(play.gameId);
    for (const category of new Set(game?.categories ?? [])) {
      categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
    }
    for (const mechanic of new Set(game?.mechanics ?? [])) {
      mechanicCounts.set(mechanic, (mechanicCounts.get(mechanic) ?? 0) + 1);
    }
    if (play.durationMinutes !== undefined) {
      totalDurationMinutes += play.durationMinutes;
      durationRecordedPlays += 1;
    }
  }

  const mostPlayedGameId = [...counts.entries()].sort(
    ([leftId, leftCount], [rightId, rightCount]) =>
      rightCount - leftCount || leftId - rightId,
  )[0]?.[0] ?? null;
  const topValue = (values: Map<string, number>) =>
    [...values.entries()].sort(
      ([leftName, leftCount], [rightName, rightCount]) =>
        rightCount - leftCount || leftName.localeCompare(rightName),
    )[0]?.[0] ?? null;

  return {
    totalPlays: plays.length,
    uniqueGames: counts.size,
    totalDurationMinutes,
    durationRecordedPlays,
    mostPlayedGameId,
    topCategory: topValue(categoryCounts),
    topMechanic: topValue(mechanicCounts),
    monthly: [...monthly.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([month, count]) => ({ month, count })),
  };
}
