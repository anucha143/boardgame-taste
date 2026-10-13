import { act, renderHook } from "@testing-library/react";
import { beforeEach, afterEach, expect, it, vi } from "vitest";
import {
  parseLibraryView,
  useGameShortlist,
  useLibraryView,
} from "./library-view-state";
beforeEach(() => {
  localStorage.clear();
  window.history.replaceState(null, "", "/en/library");
});
afterEach(() => vi.restoreAllMocks());
it("ignores invalid controls and prefers explicit URL values", () => {
  expect(parseLibraryView("?sort=bad&status=bad&layout=bad")).toMatchObject({
    sort: "recent",
    filter: "all",
    view: "grid",
  });
  expect(
    parseLibraryView("?sort=name&q=Azul", '{"sort":"short","view":"list"}'),
  ).toMatchObject({ sort: "name", query: "Azul", view: "list" });
});
it("restores URL controls on remount and stores only sort/layout preferences", () => {
  const first = renderHook(() => useLibraryView("a"));
  act(() =>
    first.result.current[1]({
      filter: "owned",
      query: "Azul",
      sort: "short",
      view: "list",
    }),
  );
  first.unmount();
  const next = renderHook(() => useLibraryView("a"));
  expect(next.result.current[0]).toMatchObject({
    filter: "owned",
    query: "Azul",
    sort: "short",
    view: "list",
  });
  expect(localStorage.getItem("boardgametaste-library-view:a")).not.toContain(
    "Azul",
  );
});
it("isolates shortlists between accounts and ignores invalid saved IDs", () => {
  localStorage.setItem("boardgametaste-tonight:a", '[1,1,-2,"secret",null]');
  const { result, rerender } = renderHook(({ id }) => useGameShortlist(id), {
    initialProps: { id: "a" },
  });
  expect(result.current[0]).toEqual([1]);
  rerender({ id: "b" });
  expect(result.current[0]).toEqual([]);
  act(() => result.current[1]([2]));
  expect(result.current[0]).toEqual([2]);
  rerender({ id: "a" });
  expect(result.current[0]).toEqual([1]);
});
it("keeps controls usable when browser storage rejects writes", () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  const { result } = renderHook(() => useLibraryView("blocked"));
  act(() => result.current[1]({ view: "list", sort: "name" }));
  expect(result.current[0]).toMatchObject({ view: "list", sort: "name" });
});
