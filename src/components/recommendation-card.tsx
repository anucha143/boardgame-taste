"use client";

import { EyeOff, Sparkles } from "lucide-react";
import Link from "next/link";

import { GameCover } from "@/components/game-cover";
import { StatusButton } from "@/components/status-button";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { edgeApiFetch } from "@/lib/edge-api.client";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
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
  const game = useCatalogGames([recommendation.gameId]).get(
    recommendation.gameId,
  );
  const { hideRecommendation, dataMode, authenticated } = useDemoStore();
  const m = getMessages(locale);
  if (!game) return null;

  const reasonLabel = (reason: Recommendation["reasons"][number]) => {
    switch (reason.type) {
      case "mechanic":
        return m.recommendations.reasonMechanic.replace(
          "{mechanic}",
          reason.value,
        );
      case "category":
        return m.recommendations.reasonCategory.replace(
          "{category}",
          reason.value,
        );
      case "players":
        return m.recommendations.reasonPlayers.replace(
          "{players}",
          reason.value,
        );
      case "duration":
        return m.recommendations.reasonDuration.replace(
          "{duration}",
          reason.value,
        );
      case "complexity":
        return m.recommendations.reasonComplexity;
    }
  };

  function hide() {
    hideRecommendation(recommendation.gameId);
    if (dataMode === "supabase" && authenticated) {
      void edgeApiFetch("/api/recommendations/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          gameId: recommendation.gameId,
          feedback: "not_interested",
        }),
      });
    }
    onHidden?.(recommendation.gameId);
  }

  function saveForLater(active: boolean) {
    if (!active || dataMode !== "supabase" || !authenticated) return;
    void edgeApiFetch("/api/recommendations/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        gameId: recommendation.gameId,
        feedback: "save_for_later",
      }),
    });
  }

  return (
    <article className="border-line bg-surface relative grid grid-cols-[6rem_minmax(0,1fr)] gap-3 rounded-3xl border p-3 shadow-xs sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-5 sm:p-4">
      <Link
        href={localizedPath(locale, `/games/${game.bggId}`)}
        className="focus-visible:outline-brand rounded-[1.1rem] focus-visible:outline-3 focus-visible:outline-offset-3"
        aria-label={`${m.common.actions.view}: ${game.title}`}
      >
        <GameCover game={game} />
      </Link>
      <div className="flex min-w-0 flex-col py-1">
        <div className="min-w-0">
          <div className="min-w-0">
            <p className="text-brand flex items-center gap-1.5 pr-11 text-xs font-black uppercase">
              <Sparkles aria-hidden="true" className="size-3.5" />
              {recommendation.score}% match
            </p>
            <h3 className="mt-1 line-clamp-2 text-xl leading-tight font-black sm:text-2xl">
              <Link
                href={localizedPath(locale, `/games/${game.bggId}`)}
                className="hover:text-brand focus-visible:outline-brand rounded focus-visible:outline-3"
              >
                {game.title}
              </Link>
            </h3>
          </div>
          <button
            type="button"
            onClick={hide}
            className="text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-brand absolute top-3 right-3 grid size-11 place-items-center rounded-xl focus-visible:outline-3 sm:top-4 sm:right-4"
            aria-label={`${m.recommendations.notInterested}: ${game.title}`}
          >
            <EyeOff aria-hidden="true" className="size-4" />
          </button>
        </div>
        <p className="text-muted mt-3 text-xs font-bold">
          {m.recommendations.whyRecommended}
        </p>
        <ul className="text-muted mt-1.5 grid gap-1 text-sm leading-5">
          {recommendation.reasons.slice(0, 2).map((reason) => (
            <li key={`${reason.type}-${reason.value}`} className="flex gap-2">
              <span
                aria-hidden="true"
                className="bg-accent mt-1.5 size-1.5 shrink-0 rounded-full"
              />
              {reasonLabel(reason)}
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-4">
          <StatusButton
            locale={locale}
            gameId={game.bggId}
            onToggle={saveForLater}
          />
        </div>
      </div>
    </article>
  );
}
