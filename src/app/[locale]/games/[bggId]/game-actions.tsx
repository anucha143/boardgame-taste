"use client";

import { Star } from "lucide-react";

import { StatusButton } from "@/components/status-button";
import { getMessages, type Locale } from "@/i18n";
import { useDemoStore } from "@/modules/demo/store";

export function GameActions({
  locale,
  gameId,
}: {
  locale: Locale;
  gameId: number;
}) {
  const m = getMessages(locale);
  const { library, updateLibraryEntry } = useDemoStore();
  const entry = library.find((item) => item.gameId === gameId);

  return (
    <aside className="rounded-3xl border border-line bg-surface p-5 shadow-xs">
      <h2 className="text-lg font-black">{m.game.statusTitle}</h2>
      <div className="mt-4 flex flex-wrap gap-2">
        <StatusButton locale={locale} gameId={gameId} status="wantToPlay" />
        <StatusButton locale={locale} gameId={gameId} status="favorite" />
        <StatusButton locale={locale} gameId={gameId} status="played" />
        <StatusButton locale={locale} gameId={gameId} status="owned" />
      </div>
      <fieldset className="mt-6 border-t border-line pt-5">
        <legend className="flex items-center gap-2 text-sm font-bold text-ink">
          <Star aria-hidden="true" className="size-4 text-accent" />
          {m.game.personalRating}
        </legend>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {[1, 2, 3, 4, 5].map((score) => {
            const value = score * 2;
            const active = (entry?.personalRating ?? 0) >= value;
            return (
              <button
                key={value}
                type="button"
                onClick={() => updateLibraryEntry(gameId, { personalRating: value })}
                className="grid size-11 place-items-center rounded-xl border border-line hover:border-accent hover:bg-accent-soft focus-visible:outline-3 focus-visible:outline-brand"
                aria-label={`${value} / 10`}
                aria-pressed={entry?.personalRating === value}
              >
                <Star
                  aria-hidden="true"
                  className={active ? "size-5 text-accent" : "size-5 text-subtle"}
                  fill={active ? "currentColor" : "none"}
                />
              </button>
            );
          })}
        </div>
        {entry?.personalRating && (
          <p className="mt-2 text-sm font-semibold text-muted" aria-live="polite">
            {entry.personalRating} / 10 · {m.common.states.saved}
          </p>
        )}
      </fieldset>
    </aside>
  );
}
