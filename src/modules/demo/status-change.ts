import type { GameStatus, LibraryEntry } from "./types";
export interface StatusChange {
  gameId: number;
  previous?: LibraryEntry;
  expected?: LibraryEntry;
}
export function changeLibraryStatus(
  library: LibraryEntry[],
  gameId: number,
  status: GameStatus,
  now: string,
) {
  const previous = library.find((entry) => entry.gameId === gameId);
  const statuses = previous?.statuses.includes(status)
    ? previous.statuses.filter((value) => value !== status)
    : [...(previous?.statuses ?? []), status];
  const updated: LibraryEntry = {
    gameId,
    addedAt: now,
    ...previous,
    statuses,
    updatedAt: now,
  };
  const expected =
    statuses.length || updated.note || updated.personalRating || updated.pinned
      ? updated
      : undefined;
  const next = previous
    ? library.flatMap((entry) =>
        entry.gameId === gameId ? (expected ? [expected] : []) : [entry],
      )
    : expected
      ? [expected, ...library]
      : library;
  return {
    library: next,
    change: { gameId, previous, expected } as StatusChange,
  };
}
export function undoLibraryStatus(
  library: LibraryEntry[],
  change: StatusChange,
  now: string,
) {
  const current = library.find((entry) => entry.gameId === change.gameId);
  // A later edit or a conflict reload must never be overwritten by this undo.
  if (JSON.stringify(current) !== JSON.stringify(change.expected)) return null;
  const restored = change.previous
    ? { ...change.previous, updatedAt: now }
    : undefined;
  return current
    ? library.flatMap((entry) =>
        entry.gameId === change.gameId ? (restored ? [restored] : []) : [entry],
      )
    : restored
      ? [restored, ...library]
      : library;
}
