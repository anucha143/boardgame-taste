import { formatPlayerRange } from "@/lib/utils";

export interface RecommendationCandidate {
  id: number;
  players: readonly [number, number];
  playtime: readonly [number, number];
  complexity: number;
  mechanics: readonly string[];
  categories: readonly string[];
}

export interface RecommendationContext {
  preferredPlayers: readonly [number, number];
  preferredDuration: readonly [number, number];
  preferredComplexity: readonly [number, number];
  favoriteMechanics: readonly string[];
  favoriteCategories: readonly string[];
  implicitMechanicWeights?: ReadonlyMap<string, number>;
  implicitCategoryWeights?: ReadonlyMap<string, number>;
  excludedGameIds?: ReadonlySet<number>;
  dislikedGameIds?: ReadonlySet<number>;
  playedGameIds?: ReadonlySet<number>;
}

export interface TasteSignalSource {
  mechanics: readonly string[];
  categories: readonly string[];
  favorite?: boolean;
  personalRating?: number;
  playCount?: number;
}

export interface TasteSignalWeights {
  mechanics: ReadonlyMap<string, number>;
  categories: ReadonlyMap<string, number>;
}

export type RecommendationReason =
  | { type: "mechanic"; value: string }
  | { type: "category"; value: string }
  | { type: "players"; value: string }
  | { type: "duration"; value: string }
  | { type: "complexity"; value: string };

export interface RankedRecommendation {
  gameId: number;
  score: number;
  scoreComponents: {
    baseline: number;
    players: number;
    duration: number;
    complexity: number;
    mechanics: number;
    categories: number;
    familiarity: number;
  };
  reasons: RecommendationReason[];
}

const normalize = (value: string) => value.trim().toLocaleLowerCase("en-US");

function rangesOverlap(
  left: readonly [number, number],
  right: readonly [number, number],
) {
  return left[0] <= right[1] && right[0] <= left[1];
}

function overlapValues(
  source: readonly string[],
  preferred: readonly string[],
) {
  const wanted = new Set(preferred.map(normalize));
  return source.filter((item) => wanted.has(normalize(item)));
}

function weightedOverlap(
  source: readonly string[],
  weights: ReadonlyMap<string, number> | undefined,
) {
  if (!weights) return 0;
  return source.reduce(
    (total, value) => total + (weights.get(normalize(value)) ?? 0),
    0,
  );
}

export function deriveTasteSignalWeights(
  sources: readonly TasteSignalSource[],
): TasteSignalWeights {
  const mechanics = new Map<string, number>();
  const categories = new Map<string, number>();
  for (const source of sources) {
    const weight =
      (source.favorite ? 3 : 0) +
      Math.max(0, (source.personalRating ?? 0) - 6) * 1.25 +
      Math.min(Math.max(source.playCount ?? 0, 0), 5) * 0.75;
    if (weight <= 0) continue;
    for (const mechanic of source.mechanics) {
      const key = normalize(mechanic);
      mechanics.set(key, (mechanics.get(key) ?? 0) + weight);
    }
    for (const category of source.categories) {
      const key = normalize(category);
      categories.set(key, (categories.get(key) ?? 0) + weight);
    }
  }
  return { mechanics, categories };
}

export function rankRecommendations(
  candidates: readonly RecommendationCandidate[],
  context: RecommendationContext,
  limit = 12,
): RankedRecommendation[] {
  const disliked = context.dislikedGameIds ?? new Set<number>();
  const excluded = context.excludedGameIds ?? new Set<number>();
  const played = context.playedGameIds ?? new Set<number>();

  return candidates
    .filter(
      (candidate) =>
        !disliked.has(candidate.id) &&
        !excluded.has(candidate.id) &&
        // A game that cannot support any preferred group size is a hard miss.
        rangesOverlap(candidate.players, context.preferredPlayers),
    )
    .map((candidate): RankedRecommendation => {
      const playerMatch = rangesOverlap(
        candidate.players,
        context.preferredPlayers,
      );
      const durationMatch = rangesOverlap(
        candidate.playtime,
        context.preferredDuration,
      );
      const complexityMatch =
        candidate.complexity >= context.preferredComplexity[0] &&
        candidate.complexity <= context.preferredComplexity[1];
      const mechanics = overlapValues(
        candidate.mechanics,
        context.favoriteMechanics,
      );
      const categories = overlapValues(
        candidate.categories,
        context.favoriteCategories,
      );
      const implicitMechanicScore = weightedOverlap(
        candidate.mechanics,
        context.implicitMechanicWeights,
      );
      const implicitCategoryScore = weightedOverlap(
        candidate.categories,
        context.implicitCategoryWeights,
      );

      const components = {
        baseline: 10,
        players: playerMatch ? 25 : 0,
        duration: durationMatch ? 18 : -8,
        complexity: complexityMatch
          ? 18
          : Math.abs(
                candidate.complexity -
                  (context.preferredComplexity[0] +
                    context.preferredComplexity[1]) /
                    2,
              ) <= 0.75
            ? 6
            : -8,
        mechanics: Math.min(
          24,
          mechanics.length * 10 + Math.min(10, implicitMechanicScore),
        ),
        categories: Math.min(
          18,
          categories.length * 7 + Math.min(8, implicitCategoryScore),
        ),
        familiarity: played.has(candidate.id) ? -8 : 0,
      };
      const rawScore = Object.values(components).reduce(
        (total, value) => total + value,
        0,
      );
      const score = Math.max(0, Math.min(100, Math.round(rawScore)));
      const reasons: RecommendationReason[] = [];
      const mechanicReason =
        mechanics[0] ??
        candidate.mechanics.find(
          (item) =>
            (context.implicitMechanicWeights?.get(normalize(item)) ?? 0) > 0,
        );
      const categoryReason =
        categories[0] ??
        candidate.categories.find(
          (item) =>
            (context.implicitCategoryWeights?.get(normalize(item)) ?? 0) > 0,
        );
      if (mechanicReason) {
        reasons.push({ type: "mechanic", value: mechanicReason });
      }
      if (categoryReason) {
        reasons.push({ type: "category", value: categoryReason });
      }
      if (playerMatch) {
        reasons.push({
          type: "players",
          value: formatPlayerRange(context.preferredPlayers),
        });
      }
      if (durationMatch) {
        reasons.push({
          type: "duration",
          value: `${context.preferredDuration[0]}–${context.preferredDuration[1]} min`,
        });
      }
      if (complexityMatch) {
        reasons.push({ type: "complexity", value: "preferred range" });
      }

      return {
        gameId: candidate.id,
        score,
        scoreComponents: components,
        reasons: reasons.slice(0, 3),
      };
    })
    .sort(
      (left, right) => right.score - left.score || left.gameId - right.gameId,
    )
    .slice(0, Math.max(0, limit));
}
