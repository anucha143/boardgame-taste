"use client";

import { RotateCcw, SlidersHorizontal } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { RecommendationCard } from "@/components/recommendation-card";
import { getMessages, type Locale } from "@/i18n";
import { edgeApiFetch } from "@/lib/edge-api.client";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { useDemoStore } from "@/modules/demo/store";
import { usePersonalizedRecommendations } from "@/modules/recommendations/use-personalized-recommendations";

export function RecommendationsClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { restoreRecommendation, profile, dataMode, authenticated } =
    useDemoStore();
  const [lastHidden, setLastHidden] = useState<number | null>(null);
  const visible = usePersonalizedRecommendations();
  const hiddenGame = useCatalogGames(lastHidden ? [lastHidden] : []).get(
    lastHidden ?? -1,
  );
  const lastSnapshot = useRef("");

  useEffect(() => {
    if (dataMode !== "supabase" || !authenticated || visible.length === 0)
      return;
    const fingerprint = visible
      .map((item) => `${item.gameId}:${item.score}`)
      .join("|");
    if (fingerprint === lastSnapshot.current) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      const body = JSON.stringify({
        items: visible.map((item) => ({
          gameId: item.gameId,
          score: item.score,
          scoreComponents: item.scoreComponents,
          reasonCodes: item.reasons.map(
            (reason) => `${reason.type}:${reason.value}`,
          ),
        })),
      });
      for (
        let attempt = 0;
        attempt < 3 && !controller.signal.aborted;
        attempt += 1
      ) {
        try {
          const response = await edgeApiFetch("/api/recommendations/snapshot", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body,
            signal: controller.signal,
          });
          if (response.ok) {
            lastSnapshot.current = fingerprint;
            return;
          }
        } catch {
          if (controller.signal.aborted) return;
        }
        if (attempt < 2) {
          await new Promise((resolve) =>
            window.setTimeout(resolve, 500 * (attempt + 1)),
          );
        }
      }
    }, 800);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [authenticated, dataMode, visible]);

  return (
    <>
      <div className="mt-8 flex flex-wrap gap-2">
        {profile.favoriteMechanics.slice(0, 3).map((item) => (
          <span
            key={item}
            className="border-brand/20 bg-brand-soft text-brand-ink inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm font-bold"
          >
            <SlidersHorizontal aria-hidden="true" className="size-3.5" />
            {item}
          </span>
        ))}
      </div>

      {hiddenGame && (
        <div
          role="status"
          className="border-line bg-surface mt-5 flex flex-col gap-3 rounded-2xl border px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-muted text-sm font-semibold">
            {m.recommendations.hidden}{" "}
            <strong className="text-ink">{hiddenGame.title}</strong>
          </p>
          <button
            type="button"
            onClick={() => {
              restoreRecommendation(hiddenGame.bggId);
              if (dataMode === "supabase" && authenticated) {
                void edgeApiFetch("/api/recommendations/feedback", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify({
                    gameId: hiddenGame.bggId,
                    feedback: "undo_not_interested",
                  }),
                });
              }
              setLastHidden(null);
            }}
            className="text-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            {m.common.actions.undo}
          </button>
        </div>
      )}

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        {visible.map((recommendation) => (
          <RecommendationCard
            key={recommendation.gameId}
            locale={locale}
            recommendation={recommendation}
            onHidden={setLastHidden}
          />
        ))}
      </div>

      <p className="bg-surface-strong text-muted mt-8 rounded-2xl px-4 py-3 text-sm leading-6">
        {m.recommendations.guaranteeDisclaimer}
      </p>
    </>
  );
}
