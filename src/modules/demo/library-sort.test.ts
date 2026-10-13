import { expect, it } from "vitest";
import { libraryComparator, type LibraryItem } from "./library-sort";

const item = (id: number, minutes?: number): LibraryItem => ({
  entry: {
    gameId: id,
    statuses: ["owned"],
    addedAt: "2026-01-01",
    updatedAt: "2026-01-01",
  },
  game: {
    bggId: id,
    title: `Game ${id}`,
    year: null,
    ...(minutes ? { playtime: [10, minutes] as const } : {}),
  },
});
it("puts unknown duration last and sorts all entries without changing the source", () => {
  const source = [item(1), item(2, 90), item(3, 20)];
  expect(
    [...source].sort(libraryComparator("short", [])).map((x) => x.entry.gameId),
  ).toEqual([3, 2, 1]);
  expect(source.map((x) => x.entry.gameId)).toEqual([1, 2, 3]);
});
it("uses play logs rather than the played status for play count and recency", () => {
  const source = [item(1), item(2), item(3)];
  const plays = [
    { id: "a", gameId: 1, playedOn: "2026-02-01" },
    { id: "b", gameId: 1, playedOn: "2026-02-02" },
    { id: "c", gameId: 2, playedOn: "2026-03-01" },
  ];
  expect(
    [...source]
      .sort(libraryComparator("mostPlayed", plays))
      .map((x) => x.entry.gameId),
  ).toEqual([1, 2, 3]);
  expect(
    [...source]
      .sort(libraryComparator("played", plays))
      .map((x) => x.entry.gameId),
  ).toEqual([2, 1, 3]);
  expect(
    [...source].sort(libraryComparator("unplayed", plays))[0].entry.gameId,
  ).toBe(3);
});
it("keeps missing ratings last and breaks ties deterministically", () => {
  const source = [item(3), item(2), item(1)];
  source[1].entry.personalRating = 8;
  source[2].entry.personalRating = 8;
  expect(
    source.sort(libraryComparator("rating", [])).map((x) => x.entry.gameId),
  ).toEqual([1, 2, 3]);
});
