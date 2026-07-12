"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

import { RecommendationCard } from "@/components/recommendation-card";
import { getMessages, type Locale } from "@/i18n";
import { DEMO_RECOMMENDATIONS, getDemoGame } from "@/modules/demo/data";
import { useDemoStore } from "@/modules/demo/store";

export function RecommendationsClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { hiddenRecommendations, restoreRecommendation, profile } = useDemoStore();
  const [lastHidden, setLastHidden] = useState<number | null>(null);
  const visible = DEMO_RECOMMENDATIONS.filter(
    (item) => !hiddenRecommendations.includes(item.gameId),
  );
  const hiddenGame = lastHidden ? getDemoGame(lastHidden) : undefined;

  return (
    <>
      <div className="mt-8 flex flex-wrap gap-2">
        {profile.favoriteMechanics.slice(0, 3).map((item) => (
          <span key={item} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-3 text-sm font-bold text-brand-ink">
            <SlidersHorizontal aria-hidden="true" className="size-3.5" />
            {item}
          </span>
        ))}
      </div>

      {hiddenGame && (
        <div role="status" className="mt-5 flex flex-col gap-3 rounded-2xl border border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-semibold text-muted">
            {m.recommendations.hidden} <strong className="text-ink">{hiddenGame.title}</strong>
          </p>
          <button
            type="button"
            onClick={() => { restoreRecommendation(hiddenGame.bggId); setLastHidden(null); }}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold text-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            {m.common.actions.undo}
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {visible.map((recommendation) => (
          <RecommendationCard key={recommendation.gameId} locale={locale} recommendation={recommendation} onHidden={setLastHidden} />
        ))}
      </div>

      <p className="mt-8 rounded-2xl bg-surface-strong px-4 py-3 text-sm leading-6 text-muted">
        {m.recommendations.guaranteeDisclaimer}
      </p>
    </>
  );
}
