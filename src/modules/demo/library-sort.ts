import type { DisplayGame } from "../catalog/use-catalog-games";
import type { DemoPlay, LibraryEntry } from "./types";

export const librarySorts = [
  ["recent", "Recently saved"],
  ["played", "Recently played"],
  ["name", "Name: A–Z"],
  ["nameDesc", "Name: Z–A"],
  ["rating", "Your rating: highest first"],
  ["bgg", "BGG rating: highest first"],
  ["mostPlayed", "Most plays logged"],
  ["unplayed", "No plays logged first"],
  ["short", "Play time: shortest first"],
  ["light", "Complexity: lightest first"],
  ["year", "Release year: newest first"],
] as const;
export type LibrarySort = (typeof librarySorts)[number][0];
export type LibraryItem = {
  entry: LibraryEntry;
  game: DisplayGame | undefined;
};

export function libraryComparator(sort: LibrarySort, plays: DemoPlay[]) {
  const counts = new Map<number, number>();
  const dates = new Map<number, string>();
  for (const play of plays) {
    counts.set(play.gameId, (counts.get(play.gameId) ?? 0) + 1);
    if (play.playedOn > (dates.get(play.gameId) ?? ""))
      dates.set(play.gameId, play.playedOn);
  }
  const numeric = (
    a: number | null | undefined,
    b: number | null | undefined,
    descending = false,
  ) => {
    const knownA = typeof a === "number" && Number.isFinite(a) && a > 0;
    const knownB = typeof b === "number" && Number.isFinite(b) && b > 0;
    if (!knownA || !knownB) return Number(knownB) - Number(knownA);
    return descending ? b - a : a - b;
  };
  return (a: LibraryItem, b: LibraryItem) => {
    let result = 0;
    switch (sort) {
      case "name":
        result = (a.game?.title ?? "").localeCompare(b.game?.title ?? "");
        break;
      case "nameDesc":
        result = (b.game?.title ?? "").localeCompare(a.game?.title ?? "");
        break;
      case "rating":
        result = numeric(a.entry.personalRating, b.entry.personalRating, true);
        break;
      case "bgg":
        result = numeric(a.game?.bggRating, b.game?.bggRating, true);
        break;
      case "short":
        result = numeric(a.game?.playtime?.[1], b.game?.playtime?.[1]);
        break;
      case "light":
        result = numeric(a.game?.complexity, b.game?.complexity);
        break;
      case "year":
        result = numeric(a.game?.year, b.game?.year, true);
        break;
      case "mostPlayed":
        result =
          (counts.get(b.entry.gameId) ?? 0) - (counts.get(a.entry.gameId) ?? 0);
        break;
      case "unplayed":
        result =
          Number(counts.has(a.entry.gameId)) -
          Number(counts.has(b.entry.gameId));
        break;
      case "played":
        result = (dates.get(b.entry.gameId) ?? "").localeCompare(
          dates.get(a.entry.gameId) ?? "",
        );
        break;
      default:
        result = b.entry.addedAt.localeCompare(a.entry.addedAt);
    }
    return (
      result ||
      (a.game?.title ?? "").localeCompare(b.game?.title ?? "") ||
      a.entry.gameId - b.entry.gameId
    );
  };
}
