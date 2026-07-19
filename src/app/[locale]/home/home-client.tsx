"use client";

import {
  BookOpen,
  CalendarDays,
  Clock3,
  Dices,
  Plus,
  Share2,
} from "lucide-react";
import Link from "next/link";

import { GameCard } from "@/components/game-card";
import { PageHeader } from "@/components/page-header";
import { PlayRow } from "@/components/play-row";
import { RecommendationCard } from "@/components/recommendation-card";
import { SectionHeading } from "@/components/section-heading";
import { StatCard } from "@/components/stat-card";
import { formatDuration, formatNumber } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { useDemoStore } from "@/modules/demo/store";
import { usePersonalizedRecommendations } from "@/modules/recommendations/use-personalized-recommendations";

export function HomeClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { library, plays, profile } = useDemoStore();
  const catalog = useCatalogGames([
    ...library.map((entry) => entry.gameId),
    ...plays.map((play) => play.gameId),
  ]);
  const uniqueGames = new Set(plays.map((play) => play.gameId)).size;
  const totalMinutes = plays.reduce(
    (total, play) => total + (play.durationMinutes ?? 0),
    0,
  );
  const monthParts = new Intl.DateTimeFormat("en", {
    timeZone: profile.timeZone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const currentMonth = `${monthParts.find((part) => part.type === "year")?.value}-${monthParts.find((part) => part.type === "month")?.value}`;
  const thisMonth = plays.filter((play) => play.playedOn.startsWith(currentMonth)).length;
  const recommendations = usePersonalizedRecommendations(2);
  const wantToPlay = library
    .filter((entry) => entry.statuses.includes("wantToPlay"))
    .map((entry) => catalog.get(entry.gameId))
    .filter((game) => game !== undefined)
    .slice(0, 3);

  return (
    <main id="main-content" className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
      <PageHeader
        eyebrow={m.dashboard.greeting.replace("{name}", profile.displayName)}
        title={m.dashboard.heading}
        action={
          <div className="flex gap-2">
            <Link
              href={localizedPath(locale, "/profile")}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-bold hover:border-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand"
            >
              <Share2 aria-hidden="true" className="size-4" />
              {m.dashboard.viewProfile}
            </Link>
            <Link
              href={localizedPath(locale, "/plays/new")}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <Plus aria-hidden="true" className="size-4" />
              {m.dashboard.logPlay}
            </Link>
          </div>
        }
      />

      <section aria-label={m.profile.stats} className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label={m.dashboard.totalPlays} value={formatNumber(plays.length, locale)} icon={Dices} />
        <StatCard label={m.dashboard.uniqueGames} value={formatNumber(uniqueGames, locale)} icon={BookOpen} />
        <StatCard label={m.dashboard.thisMonth} value={formatNumber(thisMonth, locale)} icon={CalendarDays} />
        <StatCard label={m.dashboard.totalTime} value={formatDuration(totalMinutes, locale)} icon={Clock3} hint={m.dashboard.durationCaveat} />
      </section>

      <div className="mt-12 grid gap-12 2xl:grid-cols-[1.15fr_.85fr]">
        <section>
          <SectionHeading
            title={m.dashboard.recommendationsTitle}
            href={localizedPath(locale, "/recommendations")}
            linkLabel={m.dashboard.recommendationsAll}
          />
          <div className="mt-5 grid gap-4">
            {recommendations.map((recommendation) => (
              <RecommendationCard
                key={recommendation.gameId}
                locale={locale}
                recommendation={recommendation}
              />
            ))}
          </div>
        </section>

        <section>
          <SectionHeading
            title={m.dashboard.recentPlaysTitle}
            href={localizedPath(locale, "/plays")}
            linkLabel={m.dashboard.recentPlaysAll}
          />
          <div className="mt-5 grid gap-3">
            {plays.slice(0, 3).map((play) => (
              <PlayRow key={play.id} locale={locale} play={play} />
            ))}
          </div>
        </section>
      </div>

      {wantToPlay.length > 0 && (
        <section className="mt-12">
          <SectionHeading
            title={m.dashboard.wantToPlayTitle}
            href={localizedPath(locale, "/library")}
            linkLabel={m.dashboard.libraryCta}
          />
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wantToPlay.map((game) => (
              <GameCard key={game.bggId} locale={locale} game={game} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
