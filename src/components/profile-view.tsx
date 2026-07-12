import {
  Clock3,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  UsersRound,
} from "lucide-react";
import Link from "next/link";

import { BggAttribution } from "@/components/bgg-attribution";
import { GameCover } from "@/components/game-cover";
import { ShareProfile } from "@/components/share-profile";
import { formatDate } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { getDemoGame } from "@/modules/demo/data";
import type { PublicProfileProjection } from "@/modules/profiles/privacy";

export function ProfileView({
  locale,
  profile,
  preview = false,
}: {
  locale: Locale;
  profile: PublicProfileProjection;
  preview?: boolean;
}) {
  const m = getMessages(locale);
  const canonicalUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}${localizedPath(locale, `/u/${profile.username}`)}`;

  return (
    <div>
      {preview && (
        <div className="border-b border-brand/20 bg-brand-soft px-4 py-3 text-center text-sm font-bold text-brand-ink" role="status">
          {m.profile.previewBanner}
        </div>
      )}
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <header className="rounded-[2rem] border border-line bg-surface p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <span className="grid size-20 shrink-0 place-items-center rounded-full bg-accent-soft text-2xl font-black text-accent sm:size-24">
              {profile.displayName.slice(0, 2).toLocaleUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h1 className="text-balance text-4xl font-black tracking-[-0.055em] sm:text-5xl">
                    {profile.displayName}
                  </h1>
                  <p className="mt-1 font-semibold text-muted">@{profile.username}</p>
                </div>
                <ShareProfile locale={locale} url={canonicalUrl} title={`${profile.displayName} · MeepleMate`} />
              </div>
              <p className="mt-5 max-w-2xl text-pretty text-base leading-8 text-muted sm:text-lg">
                {profile.bio}
              </p>
              <div className="mt-5 flex flex-wrap gap-2 text-sm font-bold text-muted">
                {profile.area && (
                  <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-surface-strong px-3.5">
                    <MapPin aria-hidden="true" className="size-4" />
                    {profile.area}
                  </span>
                )}
                <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-surface-strong px-3.5">
                  <UsersRound aria-hidden="true" className="size-4" />
                  {profile.preferredPlayers[0]}–{profile.preferredPlayers[1]}
                </span>
                <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-surface-strong px-3.5">
                  <Clock3 aria-hidden="true" className="size-4" />
                  {profile.preferredDuration[0]}–{profile.preferredDuration[1]} {locale === "th" ? "นาที" : "min"}
                </span>
                {profile.openToInvites && (
                  <span className="inline-flex min-h-10 items-center gap-2 rounded-full bg-brand-soft px-3.5 text-brand-ink">
                    <HeartHandshake aria-hidden="true" className="size-4" />
                    {m.profile.openToInvites}
                  </span>
                )}
              </div>
            </div>
          </div>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_18rem]">
          <div>
            <section>
              <h2 className="text-2xl font-black tracking-[-0.035em]">{m.profile.pinnedGames}</h2>
              {profile.games.length > 0 ? (
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {profile.games.slice(0, 6).map((summary) => {
                    const game = getDemoGame(summary.bggId);
                    if (!game) return null;
                    return (
                      <article key={game.bggId} className="rounded-2xl border border-line bg-surface p-2.5 shadow-xs">
                        <Link href={localizedPath(locale, `/games/${game.bggId}`)} className="block rounded-[1.1rem] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
                          <GameCover game={game} />
                        </Link>
                        <h3 className="mt-3 truncate px-1 font-black">{game.title}</h3>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-4 rounded-2xl bg-surface-strong p-4 text-muted">{m.profile.noFavorites}</p>
              )}
            </section>

            {profile.recentPlays.length > 0 && (
              <section className="mt-10">
                <h2 className="text-2xl font-black tracking-[-0.035em]">{m.profile.recentPlays}</h2>
                <div className="mt-4 grid gap-2">
                  {profile.recentPlays.map((play) => (
                    <div key={play.id} className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-4 py-3">
                      <Link href={localizedPath(locale, `/games/${play.gameId}`)} className="min-h-11 content-center font-bold hover:text-brand focus-visible:outline-3 focus-visible:outline-brand">
                        {play.gameTitle}
                      </Link>
                      <time className="shrink-0 text-sm font-semibold text-muted" dateTime={play.playedOn}>
                        {formatDate(play.playedOn, locale)}
                      </time>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="grid content-start gap-5">
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-xs">
              <h2 className="font-black">{m.profile.preferredStyle}</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {[...profile.favoriteMechanics, ...profile.favoriteCategories].slice(0, 8).map((item) => (
                  <span key={item} className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand-ink">
                    {item}
                  </span>
                ))}
              </div>
            </section>
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-xs">
              <div className="flex items-start gap-3">
                <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" />
                <div>
                  <h2 className="font-black">{m.landing.privacyTitle}</h2>
                  <p className="mt-1 text-sm leading-6 text-muted">{m.legal.publicDataWarning}</p>
                </div>
              </div>
            </section>
            <BggAttribution locale={locale} compact />
          </aside>
        </div>
      </div>
    </div>
  );
}
