"use client";

import { useRef, useState } from "react";
import { useDemoStore } from "@/modules/demo/store";
import type { useCatalogGames } from "@/modules/catalog/use-catalog-games";

type Props = { catalog: ReturnType<typeof useCatalogGames> };

export function PinnedGamesManager({ catalog }: Props) {
  const { accountId } = useDemoStore();
  return <PinManager key={accountId ?? "guest"} catalog={catalog} />;
}

function PinManager({ catalog }: Props) {
  const { library, savePin, hydrated, authenticated } = useDemoStore();
  const [query, setQuery] = useState("");
  const [pending, setPending] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const busy = useRef(false);
  const count = library.filter((entry) => entry.pinned).length;
  const matches = library.filter((entry) =>
    (catalog.get(entry.gameId)?.title ?? `Game #${entry.gameId}`)
      .toLocaleLowerCase()
      .includes(query.trim().toLocaleLowerCase()),
  );
  async function toggle(gameId: number, pinned: boolean) {
    if (busy.current) return;
    busy.current = true;
    setPending(gameId);
    setError("");
    setMessage("");
    try {
      await savePin(gameId, pinned);
      setMessage(
        pinned
          ? "Game pinned to profile."
          : "Game unpinned. Your game statuses are unchanged.",
      );
    } catch {
      setError("Could not save your pin. Please try again.");
    } finally {
      busy.current = false;
      setPending(null);
    }
  }
  return (
    <section
      id="pinned-games"
      aria-labelledby="pin-title"
      className="border-line bg-surface mt-6 scroll-mt-24 rounded-2xl border p-4 sm:p-5"
    >
      <h2 id="pin-title" className="text-lg font-black">
        Pin to profile <span className="text-muted">{count}/6</span>
      </h2>
      <p className="text-muted mt-2 text-sm leading-6">
        Favourite records games you like. Pin up to six saved games to feature
        on your profile. Pinning does not change Favourite, Owned, or your
        privacy settings.
      </p>
      <label className="mt-3 block text-sm font-bold">
        Find a saved game to pin
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="border-line bg-canvas focus-visible:outline-brand mt-1 min-h-11 w-full rounded-xl border px-3 focus-visible:outline-3"
        />
      </label>
      {!library.length ? (
        <p className="text-muted mt-3 text-sm">
          Save a game to your library to choose your first pin.
        </p>
      ) : !matches.length ? (
        <p className="text-muted mt-3 text-sm">
          No saved games match your search.
        </p>
      ) : (
        <ul className="mt-3 max-h-80 overflow-y-auto">
          {matches.map((entry) => (
            <li
              key={entry.gameId}
              className="border-line flex items-center justify-between gap-3 border-b py-2"
            >
              <span className="min-w-0 text-sm font-bold break-words">
                {catalog.get(entry.gameId)?.title ?? `Game #${entry.gameId}`}
              </span>
              <button
                type="button"
                aria-pressed={Boolean(entry.pinned)}
                aria-label={`${entry.pinned ? "Unpin" : "Pin"} ${catalog.get(entry.gameId)?.title ?? `Game #${entry.gameId}`}`}
                disabled={
                  !hydrated ||
                  !authenticated ||
                  pending !== null ||
                  (!entry.pinned && count >= 6)
                }
                onClick={() => void toggle(entry.gameId, !entry.pinned)}
                className="text-brand focus-visible:outline-brand min-h-11 shrink-0 rounded-lg px-3 text-sm font-bold underline focus-visible:outline-3 disabled:opacity-50"
              >
                {pending === entry.gameId
                  ? "Saving�"
                  : entry.pinned
                    ? "Unpin"
                    : "Pin"}
              </button>
            </li>
          ))}
        </ul>
      )}
      {count >= 6 && (
        <p className="text-muted mt-2 text-sm">
          Unpin a game before adding another.
        </p>
      )}
      <p role="status" className="text-brand mt-2 text-sm">
        {message}
      </p>
      {error && (
        <p role="alert" className="text-danger mt-2 text-sm">
          {error}
        </p>
      )}
    </section>
  );
}
