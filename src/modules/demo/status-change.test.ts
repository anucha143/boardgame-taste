import { expect, it } from "vitest";
import { changeLibraryStatus, undoLibraryStatus } from "./status-change";
import type { LibraryEntry } from "./types";
const entry: LibraryEntry = {
  gameId: 1,
  statuses: ["owned"],
  addedAt: "old",
  updatedAt: "old",
  note: "Keep this note",
};
it("undo restores a status without losing the note or original save date", () => {
  const change = changeLibraryStatus([entry], 1, "owned", "now");
  expect(change.library[0].statuses).toEqual([]);
  expect(undoLibraryStatus(change.library, change.change, "later")).toEqual([
    { ...entry, updatedAt: "later" },
  ]);
});
it("undo removes only the new entry and preserves other games", () => {
  const change = changeLibraryStatus([entry], 2, "favorite", "now");
  expect(undoLibraryStatus(change.library, change.change, "later")).toEqual([
    entry,
  ]);
});
it("does not overwrite an edit made after the change", () => {
  const change = changeLibraryStatus([entry], 1, "favorite", "now");
  const newer = change.library.map((game) => ({
    ...game,
    note: "A newer note",
  }));
  expect(undoLibraryStatus(newer, change.change, "later")).toBeNull();
});
