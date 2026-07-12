"use client";

import { EyeOff, Sparkles } from "lucide-react";
import Link from "next/link";

import { GameCover } from "@/components/game-cover";
import { StatusButton } from "@/components/status-button";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { getDemoGame } from "@/modules/demo/data";
import { useDemoStore } from "@/modules/demo/store";
import type { Recommendation } from "@/modules/demo/types";

export function RecommendationCard({
  locale,
  recommendation,
  onHidden,
}: {
  locale: Locale;
  recommendation: Recommendation;
  onHidden?: (gameId: number) => void;
}) {
  const game = getDemoGame(recommendation.gameId);
  const { hideRecommendation } = useDemoStore();
  const m = getMessages(locale);
  if (!game) return null;

  const reasonLabel = (reason: Recommendation["reasons"][number]) => {
    switch (reason.type) {
      case "mechanic":
        return m.recommendations.reasonMechanic.replace("{mechanic}", reason.value);
      case "category":
        return m.recommendations.reasonCategory.replace("{category}", reason.value);
      case "players":
        return m.recommendations.reasonPlayers.replace("{players}", reason.value);
      case "duration":
        return m.recommendations.reasonDuration.replace("{duration}", reason.value);
      case "complexity":
        return m.recommendations.reasonComplexity;
    }
  };

  function hide() {
    hideRecommendation(recommendation.gameId);
    onHidden?.(recommendation.gameId);
  }

  return (
    <article className="grid grid-cols-[6.5rem_1fr] gap-4 rounded-3xl border border-line bg-surface p-3 shadow-xs sm:grid-cols-[8rem_1fr] sm:gap-5 sm:p-4">
      <Link
        href={localizedPath(locale, `/games/${game.bggId}`)}
        className="rounded-[1.1rem] focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-brand"
      >
        <GameCover game={game} />
      </Link>
      <div className="flex min-w-0 flex-col py-1">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-black uppercase text-brand">
              <Sparkles aria-hidden="true" className="size-3.5" />
              {recommendation.score}% match
            </p>
            <h3 className="mt-1 truncate text-xl font-black tracking-[-0.03em] sm:text-2xl">
              <Link
                href={localizedPath(locale, `/games/${game.bggId}`)}
                className="rounded hover:text-brand focus-visible:outline-3 focus-visible:outline-brand"
              >
                {game.title}
              </Link>
            </h3>
          </div>
          <button
            type="button"
            onClick={hide}
            className="grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
            aria-label={`${m.recommendations.notInterested}: ${game.title}`}
          >
            <EyeOff aria-hidden="true" className="size-4" />
          </button>
        </div>
        <p className="mt-3 text-xs font-bold text-muted">{m.recommendations.whyRecommended}</p>
        <ul className="mt-1.5 grid gap-1 text-sm leading-5 text-muted">
          {recommendation.reasons.slice(0, 2).map((reason) => (
            <li key={`${reason.type}-${reason.value}`} className="flex gap-2">
              <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
              {reasonLabel(reason)}
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-4">
          <StatusButton locale={locale} gameId={game.bggId} />
        </div>
      </div>
    </article>
  );
}
