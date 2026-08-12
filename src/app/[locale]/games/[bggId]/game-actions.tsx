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
  const { dataMode, hydrated, library, setPinPosition, updateLibraryEntry } =
    useDemoStore();
  const entry = library.find((item) => item.gameId === gameId);
  const pinnedCount = library.filter((item) => item.pinned).length;
  const pinLimitReached = !entry?.pinned && pinnedCount >= 6;

  if (dataMode === "supabase" && !hydrated) {
    return (
      <aside
        className="border-line bg-surface rounded-3xl border p-5 shadow-xs"
        aria-busy="true"
      >
        <h2 className="text-lg font-black">{m.game.statusTitle}</h2>
        <div className="mt-4 grid gap-3" role="status">
          <span className="sr-only">{m.common.states.loading}</span>
          <div className="bg-line/60 h-11 animate-pulse rounded-xl motion-reduce:animate-none" />
          <div className="bg-line/45 h-11 animate-pulse rounded-xl motion-reduce:animate-none" />
          <div className="bg-line/30 h-24 animate-pulse rounded-xl motion-reduce:animate-none" />
        </div>
      </aside>
    );
  }

  return (
    <aside className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
      <h2 className="text-lg font-black">{m.game.statusTitle}</h2>
      <p className="text-muted mt-1 text-sm leading-6">
        {m.library.guideOrganizeDescription}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <StatusButton locale={locale} gameId={gameId} status="wantToPlay" />
        <StatusButton locale={locale} gameId={gameId} status="favorite" />
        <StatusButton locale={locale} gameId={gameId} status="played" />
        <StatusButton locale={locale} gameId={gameId} status="owned" />
      </div>
      <details className="border-line bg-canvas mt-3 rounded-2xl border px-3 py-2">
        <summary className="text-muted focus-visible:outline-brand min-h-11 cursor-pointer content-center text-sm font-bold focus-visible:outline-3">
          {m.game.moreStatuses}
        </summary>
        <div className="flex flex-wrap gap-2 pt-1 pb-2">
          <StatusButton locale={locale} gameId={gameId} status="wantToBuy" />
          <StatusButton locale={locale} gameId={gameId} status="learning" />
          <StatusButton locale={locale} gameId={gameId} status="disliked" />
        </div>
      </details>
      <fieldset className="border-line mt-6 border-t pt-5">
        <legend className="text-ink flex items-center gap-2 text-sm font-bold">
          <Star aria-hidden="true" className="text-accent size-4" />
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
                onClick={() =>
                  updateLibraryEntry(gameId, { personalRating: value })
                }
                className="border-line hover:border-accent hover:bg-accent-soft focus-visible:outline-brand grid size-11 place-items-center rounded-xl border focus-visible:outline-3"
                aria-label={
                  score === 1
                    ? m.game.ratingStarOne
                    : m.game.ratingStarOther.replace("{count}", String(score))
                }
                aria-pressed={entry?.personalRating === value}
              >
                <Star
                  aria-hidden="true"
                  className={
                    active ? "text-accent size-5" : "text-subtle size-5"
                  }
                  fill={active ? "currentColor" : "none"}
                />
              </button>
            );
          })}
        </div>
        {entry?.personalRating && (
          <span className="sr-only" aria-live="polite">
            {m.game.ratingSaved.replace(
              "{count}",
              String(entry.personalRating / 2),
            )}
          </span>
        )}
      </fieldset>
      <label className="border-line mt-6 grid gap-2 border-t pt-5 text-sm font-bold">
        {m.game.personalNote}
        <textarea
          rows={3}
          maxLength={2000}
          value={entry?.note ?? ""}
          onChange={(event) =>
            updateLibraryEntry(gameId, {
              note: event.target.value || undefined,
            })
          }
          placeholder={m.game.personalNoteHint}
          className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 resize-y rounded-xl border p-3 leading-6 font-normal outline-none focus:ring-3"
        />
      </label>
      <fieldset className="border-line mt-6 border-t pt-5">
        <legend className="font-black">{m.profile.featuredGames}</legend>
        <p className="text-muted mt-1 text-sm leading-6">
          {m.game.statusPinnedDescription}
        </p>
        <label className="bg-canvas mt-3 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 text-sm font-bold has-disabled:cursor-not-allowed has-disabled:opacity-60">
          <input
            type="checkbox"
            checked={entry?.pinned ?? false}
            disabled={pinLimitReached}
            onChange={(event) =>
              updateLibraryEntry(gameId, { pinned: event.target.checked })
            }
            className="accent-brand size-4"
          />
          {m.game.statusPinned}
        </label>
        {entry?.pinned && (
          <label className="mt-3 grid gap-2 text-sm font-bold">
            {m.game.pinPosition}
            <select
              value={entry.pinPosition ?? 1}
              onChange={(event) =>
                setPinPosition(gameId, Number(event.target.value))
              }
              className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-11 rounded-xl border px-3 outline-none focus:ring-3"
            >
              {Array.from({ length: pinnedCount }, (_, index) => index + 1).map(
                (position) => (
                  <option key={position} value={position}>
                    {position}
                  </option>
                ),
              )}
            </select>
          </label>
        )}
        {pinLimitReached && (
          <p className="text-muted mt-2 text-xs leading-5">
            {m.profile.pinLimit.replace("{count}", "6")}
          </p>
        )}
      </fieldset>
    </aside>
  );
}
