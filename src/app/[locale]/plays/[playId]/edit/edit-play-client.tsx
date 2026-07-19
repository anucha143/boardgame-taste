"use client";

import Link from "next/link";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { useDemoStore } from "@/modules/demo/store";

import { PlayForm } from "../../new/play-form";

export function EditPlayClient({
  locale,
  playId,
}: {
  locale: Locale;
  playId: string;
}) {
  const m = getMessages(locale);
  const { plays, hydrated } = useDemoStore();
  const play = plays.find((item) => item.id === playId);
  const game = useCatalogGames(play ? [play.gameId] : []).get(play?.gameId ?? -1);

  if (!hydrated) {
    return (
      <div
        className="mt-8 h-96 animate-pulse rounded-3xl bg-surface-strong motion-reduce:animate-none"
        role="status"
        aria-busy="true"
      />
    );
  }
  if (!play) {
    return (
      <div className="mt-8 rounded-3xl border border-line bg-surface p-8 text-center">
        <p className="font-semibold text-muted">{m.common.states.empty}</p>
        <Link
          href={localizedPath(locale, "/plays")}
          className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-brand px-4 font-bold text-white"
        >
          {m.play.viewPlay}
        </Link>
      </div>
    );
  }
  return (
    <PlayForm
      key={play.id}
      locale={locale}
      initialGameId={play.gameId}
      initialGame={
        game
          ? { bggId: game.bggId, title: game.title, year: game.year }
          : undefined
      }
      initialPlay={play}
    />
  );
}
