import type { CatalogGamePreview } from "./dto";
import { formatPlayerRange } from "@/lib/utils";

export interface GamePreferenceProfile {
  preferredPlayers: readonly [number, number];
  preferredDuration: readonly [number, number];
  preferredComplexity: readonly [number, number];
  favoriteMechanics: readonly string[];
  favoriteCategories: readonly string[];
}

export interface PreferenceMatch {
  game: CatalogGamePreview;
  score: number;
  reasons: string[];
}

const normalize = (value: string) => value.trim().toLocaleLowerCase("en-US");

function rangesOverlap(
  leftMin: number | null,
  leftMax: number | null,
  right: readonly [number, number],
) {
  return (
    leftMin != null &&
    leftMax != null &&
    leftMin <= right[1] &&
    right[0] <= leftMax
  );
}

function matchingNames(
  values: readonly { name: string }[],
  preferred: readonly string[],
) {
  const wanted = new Set(preferred.map(normalize));
  return values
    .map((item) => item.name)
    .filter((name) => wanted.has(normalize(name)));
}

export function scorePreferenceMatch(
  game: CatalogGamePreview,
  profile: GamePreferenceProfile,
): PreferenceMatch {
  const mechanicMatches = matchingNames(
    game.mechanics,
    profile.favoriteMechanics,
  );
  const categoryMatches = matchingNames(
    game.categories,
    profile.favoriteCategories,
  );
  const playerMatch = rangesOverlap(
    game.minPlayers,
    game.maxPlayers,
    profile.preferredPlayers,
  );
  const durationMatch = rangesOverlap(
    game.minPlaytimeMinutes,
    game.maxPlaytimeMinutes,
    profile.preferredDuration,
  );
  const complexityMatch =
    game.complexityWeight != null &&
    game.complexityWeight >= profile.preferredComplexity[0] &&
    game.complexityWeight <= profile.preferredComplexity[1];

  let score =
    (game.type === "boardgame" ? 8 : 0) +
    (game.imageUrl || game.thumbnailUrl ? 7 : 0) +
    Math.max(0, game.bggRating ?? 0);
  if (playerMatch) score += 24;
  if (durationMatch) score += 18;
  if (complexityMatch) score += 17;
  score += Math.min(28, mechanicMatches.length * 14);
  score += Math.min(22, categoryMatches.length * 11);

  const reasons: string[] = [];
  if (mechanicMatches[0]) reasons.push(mechanicMatches[0]);
  if (categoryMatches[0]) reasons.push(categoryMatches[0]);
  if (playerMatch) {
    reasons.push(`Fits ${formatPlayerRange(profile.preferredPlayers)} players`);
  }
  if (durationMatch) {
    reasons.push(
      `Fits ${profile.preferredDuration[0]}–${profile.preferredDuration[1]} min`,
    );
  }
  if (complexityMatch) reasons.push("Comfortable complexity");

  return { game, score: Math.round(score), reasons: reasons.slice(0, 3) };
}

export function rankGamesForPreferences(
  games: readonly CatalogGamePreview[],
  profile: GamePreferenceProfile,
): PreferenceMatch[] {
  return games
    .map((game) => scorePreferenceMatch(game, profile))
    .sort(
      (left, right) =>
        right.score - left.score ||
        (right.game.bggRating ?? -1) - (left.game.bggRating ?? -1) ||
        left.game.primaryName.localeCompare(right.game.primaryName, "en", {
          sensitivity: "base",
        }),
    );
}
