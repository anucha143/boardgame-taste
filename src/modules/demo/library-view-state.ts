"use client";
import { useSyncExternalStore } from "react";
import { librarySorts, type LibrarySort } from "./library-sort";
import type { GameStatus } from "./types";
const filters = [
  "all",
  "favorite",
  "owned",
  "played",
  "wantToPlay",
  "wantToBuy",
  "learning",
  "disliked",
] as const;
export type LibraryView = {
  filter: "all" | GameStatus;
  sort: LibrarySort;
  query: string;
  view: "grid" | "list";
};
const eventName = "boardgametaste-library-view";
const memory = new Map<string, string>();
const subscribe = (listener: () => void) => {
  window.addEventListener("popstate", listener);
  window.addEventListener(eventName, listener);
  window.addEventListener("storage", listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(eventName, listener);
    window.removeEventListener("storage", listener);
  };
};
function read(key: string) {
  if (memory.has(key)) return memory.get(key)!;
  try {
    return window.localStorage.getItem(key) ?? "";
  } catch {
    return memory.get(key) ?? "";
  }
}
function write(key: string, value: string) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    /* Memory works when storage is unavailable. */
  }
  window.dispatchEvent(new Event(eventName));
}
export function parseLibraryView(
  search: string,
  preferences = "",
): LibraryView {
  const params = new URLSearchParams(search);
  let pref: Record<string, unknown> = {};
  try {
    pref = JSON.parse(preferences) ?? {};
  } catch {
    /* Ignore invalid preferences. */
  }
  const sort = params.get("sort") ?? pref.sort;
  const view = params.get("layout") ?? pref.view;
  const filter = params.get("status");
  return {
    filter: filters.includes(filter as never)
      ? (filter as LibraryView["filter"])
      : "all",
    sort: librarySorts.some(([key]) => key === sort)
      ? (sort as LibrarySort)
      : "recent",
    view: view === "list" ? "list" : "grid",
    query: (params.get("q") ?? "").slice(0, 200),
  };
}
export function useLibraryView(accountId: string | null) {
  const key = `boardgametaste-library-view:${accountId ?? "guest"}`;
  const snapshot = useSyncExternalStore(
    subscribe,
    () => JSON.stringify([window.location.search, read(key)]),
    () => '["",""]',
  );
  const [search, preferences] = JSON.parse(snapshot) as [string, string];
  const value = parseLibraryView(search, preferences);
  function update(patch: Partial<LibraryView>) {
    const next = {
      ...parseLibraryView(window.location.search, read(key)),
      ...patch,
    };
    const url = new URL(window.location.href);
    for (const [name, text] of Object.entries({
      status: next.filter === "all" ? "" : next.filter,
      sort: next.sort,
      layout: next.view,
      q: next.query,
    })) {
      if (text) url.searchParams.set(name, text);
      else url.searchParams.delete(name);
    }
    window.history.replaceState(window.history.state, "", url);
    write(key, JSON.stringify({ sort: next.sort, view: next.view }));
  }
  return [value, update] as const;
}
export function useGameShortlist(accountId: string | null) {
  const key = `boardgametaste-tonight:${accountId ?? "guest"}`;
  const raw = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => "",
  );
  let ids: number[] = [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed))
      ids = [
        ...new Set(
          parsed.filter(
            (id): id is number => Number.isSafeInteger(id) && id > 0,
          ),
        ),
      ].slice(0, 12);
  } catch {
    /* Start empty. */
  }
  return [
    ids,
    (next: number[]) => {
      if (accountId)
        write(key, JSON.stringify([...new Set(next)].slice(0, 12)));
    },
  ] as const;
}
