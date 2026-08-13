import {
  Clock3,
  ExternalLink,
  Gamepad2,
  HeartHandshake,
  LibraryBig,
  MapPin,
  Settings2,
  ShieldCheck,
  Sparkles,
  Trophy,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Avatar } from "@/components/avatar";
import { BggAttribution } from "@/components/bgg-attribution";
import { GameCover } from "@/components/game-cover";
import { ProfileSafetyActions } from "@/components/profile-safety-actions";
import { ShareProfile } from "@/components/share-profile";
import { formatDate, formatDuration, formatNumber } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { getDemoGame } from "@/modules/demo/data";
import type { PublicProfileProjection } from "@/modules/profiles/privacy";
import { buildProfileShareDescription } from "@/modules/profiles/share-copy";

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
  const playStyleLabel = profile.playStyle
    ? {
        casual: m.onboarding.playStyleCasual,
        competitive: m.onboarding.playStyleCompetitive,
        cooperative: m.onboarding.playStyleCooperative,
        mixed: m.onboarding.playStyleMixed,
        unspecified: m.onboarding.playStyleUnspecified,
      }[profile.playStyle]
    : undefined;
  const shareDescription = buildProfileShareDescription(profile);
  const headerGames =
    profile.games.length > 0 ? profile.games : profile.ownedGames;

  return (
    <div>
      {preview && (
        <div
          className="border-brand/20 bg-brand-soft text-brand-ink border-b px-4 py-3 text-center text-sm font-bold"
          role="status"
        >
          {profile.visibility === "private"
            ? m.profile.privateOwnerPreviewBanner
            : m.profile.previewBanner}
        </div>
      )}

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <header className="border-line bg-surface shadow-card overflow-hidden rounded-[2.25rem] border">
          <div className="bg-ink relative h-36 overflow-hidden sm:h-48">
            <span
              aria-hidden="true"
              className="bg-brand/45 absolute -top-28 left-[10%] size-80 rounded-full blur-3xl"
            />
            <span
              aria-hidden="true"
              className="bg-accent/35 absolute -right-16 -bottom-36 size-80 rounded-full blur-3xl"
            />
            <div className="text-canvas/75 absolute top-6 left-6 flex items-center gap-2 text-xs font-black tracking-[0.16em] uppercase sm:top-8 sm:left-8">
              <Sparkles
                aria-hidden="true"
                className="text-accent-soft size-4"
              />
              Board game taste profile
            </div>
            <div
              aria-hidden="true"
              className="absolute right-5 -bottom-16 hidden items-end gap-3 sm:flex"
            >
              {headerGames.slice(0, 3).map((game, index) => (
                <GameCover
                  key={game.bggId}
                  game={{
                    title: game.title,
                    year: game.year,
                    thumbnailUrl: game.thumbnailUrl,
                  }}
                  className={`w-28 border-white/20 shadow-2xl ${
                    index === 0 ? "-rotate-6" : index === 2 ? "rotate-6" : ""
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="relative px-5 pb-7 sm:px-8 sm:pb-8">
            <div className="-mt-12 flex flex-col gap-5 sm:-mt-14 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
                <Avatar
                  displayName={profile.displayName}
                  url={profile.avatarUrl}
                  className="border-surface size-24 border-4 text-3xl shadow-xl sm:size-28"
                />
                <div className="min-w-0 sm:pt-16">
                  <h1 className="text-4xl font-black tracking-[-0.055em] text-balance sm:text-5xl">
                    {profile.displayName}
                  </h1>
                  <p className="text-muted mt-1 font-semibold">
                    @{profile.username}
                  </p>
                </div>
              </div>
              <div className="sm:pt-16">
                {profile.visibility === "private" ? (
                  <Link
                    href={localizedPath(locale, "/settings?section=privacy")}
                    className="border-line bg-surface hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3"
                  >
                    <Settings2 aria-hidden="true" className="size-4" />
                    {m.settings.privacy}
                  </Link>
                ) : (
                  <ShareProfile
                    locale={locale}
                    url={canonicalUrl}
                    title={`${profile.displayName}’s board game taste`}
                    description={shareDescription}
                    username={profile.username}
                  />
                )}
              </div>
            </div>

            {profile.bio && (
              <p className="text-muted mt-5 max-w-3xl text-base leading-8 text-pretty sm:text-lg">
                {profile.bio}
              </p>
            )}
            <div className="text-muted mt-5 flex flex-wrap gap-2 text-sm font-bold">
              {profile.area && (
                <ProfilePill icon={MapPin}>{profile.area}</ProfilePill>
              )}
              {profile.preferredPlayers && (
                <ProfilePill icon={UsersRound}>
                  {profile.preferredPlayers[0]}–{profile.preferredPlayers[1]}{" "}
                  players
                </ProfilePill>
              )}
              {profile.preferredDuration && (
                <ProfilePill icon={Clock3}>
                  {profile.preferredDuration[0]}–{profile.preferredDuration[1]}{" "}
                  min
                </ProfilePill>
              )}
              {profile.openToInvites && (
                <ProfilePill icon={HeartHandshake} accent>
                  {m.profile.openToInvites}
                </ProfilePill>
              )}
              {playStyleLabel && <ProfilePill>{playStyleLabel}</ProfilePill>}
            </div>
          </div>
        </header>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_18rem]">
          <div>
            <section>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="bg-accent-soft text-accent grid size-10 place-items-center rounded-xl">
                    <Trophy aria-hidden="true" className="size-5" />
                  </span>
                  <div>
                    <p className="text-muted text-xs font-black tracking-[0.13em] uppercase">
                      Taste shelf
                    </p>
                    <h2 className="text-2xl font-black tracking-[-0.035em]">
                      {m.profile.featuredGames}
                    </h2>
                    <p className="text-muted mt-1 text-sm">
                      {m.profile.featuredGamesDescription}
                    </p>
                  </div>
                </div>
                {preview && (
                  <Link
                    href={localizedPath(locale, "/library")}
                    className="border-line hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center rounded-xl border px-3 text-sm font-bold focus-visible:outline-3"
                  >
                    {m.profile.manageFeaturedGames}
                  </Link>
                )}
              </div>

              {profile.games.length > 0 ? (
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {profile.games.slice(0, 6).map((summary, index) => {
                    const fallback = getDemoGame(summary.bggId);
                    return (
                      <article
                        key={summary.bggId}
                        className="group border-line bg-surface hover:shadow-card relative rounded-3xl border p-2.5 shadow-xs transition-[transform,box-shadow] hover:-translate-y-1 motion-reduce:transform-none"
                      >
                        <span className="bg-ink text-canvas absolute top-4 left-4 z-10 grid size-8 place-items-center rounded-full text-xs font-black shadow-md">
                          {index + 1}
                        </span>
                        <Link
                          href={localizedPath(
                            locale,
                            `/games/${summary.bggId}`,
                          )}
                          className="focus-visible:outline-brand block rounded-[1.1rem] focus-visible:outline-3 focus-visible:outline-offset-2"
                          aria-label={`${m.common.actions.view}: ${summary.title}`}
                        >
                          <GameCover
                            game={{
                              title: summary.title,
                              year: summary.year,
                              thumbnailUrl: summary.thumbnailUrl,
                              ...(fallback
                                ? {
                                    players: fallback.players,
                                    cover: fallback.cover,
                                  }
                                : {}),
                            }}
                          />
                        </Link>
                        <h3 className="mt-3 truncate px-1 text-lg font-black">
                          {summary.title}
                        </h3>
                        <p className="text-muted px-1 pb-1 text-xs font-semibold">
                          {summary.year ?? "BoardGameGeek"}
                        </p>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <p className="bg-surface-strong text-muted mt-4 rounded-2xl p-4">
                  {m.profile.noFeaturedGames}
                </p>
              )}
            </section>

            {(profile.ownedGames.length > 0 || preview) && (
              <section className="border-line bg-surface mt-10 rounded-3xl border p-5 shadow-xs sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span className="bg-brand-soft text-brand grid size-10 shrink-0 place-items-center rounded-xl">
                      <LibraryBig aria-hidden="true" className="size-5" />
                    </span>
                    <div>
                      <h2 className="text-2xl font-black tracking-[-0.035em]">
                        {m.profile.ownedCollection}
                      </h2>
                      <p className="text-muted mt-1 max-w-xl text-sm leading-6">
                        {m.profile.ownedCollectionDescription.replace(
                          "{name}",
                          profile.displayName,
                        )}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={localizedPath(
                      locale,
                      preview && !profile.ownedCollectionVisible
                        ? "/settings?section=privacy"
                        : `/u/${profile.username}/collection`,
                    )}
                    className={`focus-visible:outline-brand inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2 ${
                      preview && !profile.ownedCollectionVisible
                        ? "border-line hover:border-brand hover:bg-brand-soft border"
                        : "bg-brand hover:bg-brand-hover text-white"
                    }`}
                  >
                    {preview && !profile.ownedCollectionVisible
                      ? m.library.collectionPrivacy
                      : m.profile.viewOwnedCollection}
                  </Link>
                </div>
                {profile.ownedGames.length > 0 ? (
                  <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4">
                    {profile.ownedGames.slice(0, 4).map((summary) => {
                      const fallback = getDemoGame(summary.bggId);
                      return (
                        <Link
                          key={summary.bggId}
                          href={localizedPath(
                            locale,
                            `/games/${summary.bggId}`,
                          )}
                          className="focus-visible:outline-brand group rounded-2xl focus-visible:outline-3 focus-visible:outline-offset-2"
                          aria-label={`${m.common.actions.view}: ${summary.title}`}
                        >
                          <GameCover
                            game={{
                              title: summary.title,
                              year: summary.year,
                              thumbnailUrl: summary.thumbnailUrl,
                              ...(fallback
                                ? {
                                    players: fallback.players,
                                    cover: fallback.cover,
                                  }
                                : {}),
                            }}
                          />
                          <span className="group-hover:text-brand mt-2 block truncate text-sm font-black">
                            {summary.title}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <p className="bg-canvas text-muted mt-4 rounded-2xl p-4 text-sm leading-6">
                    {m.profile.collectionEmptyDescription}
                  </p>
                )}
              </section>
            )}

            {profile.recentPlays.length > 0 && (
              <section className="mt-10">
                <h2 className="text-2xl font-black tracking-[-0.035em]">
                  {m.profile.recentPlays}
                </h2>
                <div className="mt-4 grid gap-2">
                  {profile.recentPlays.map((play) => (
                    <div
                      key={play.id}
                      className="border-line bg-surface flex items-center justify-between gap-4 rounded-2xl border px-4 py-3"
                    >
                      <Link
                        href={localizedPath(locale, `/games/${play.gameId}`)}
                        className="hover:text-brand focus-visible:outline-brand min-h-11 content-center font-bold focus-visible:outline-3"
                      >
                        {play.gameTitle}
                      </Link>
                      <time
                        className="text-muted shrink-0 text-sm font-semibold"
                        dateTime={play.playedOn}
                      >
                        {formatDate(play.playedOn, locale)}
                      </time>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="grid content-start gap-5">
            {profile.publicStats && (
              <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
                <h2 className="font-black">{m.profile.stats}</h2>
                <dl className="mt-3 grid grid-cols-2 gap-3">
                  <Stat
                    label={m.dashboard.totalPlays}
                    value={formatNumber(
                      profile.publicStats.totalSessions,
                      locale,
                    )}
                  />
                  <Stat
                    label={m.dashboard.uniqueGames}
                    value={formatNumber(
                      profile.publicStats.uniqueGames,
                      locale,
                    )}
                  />
                </dl>
                {profile.publicStats.durationRecordedSessions > 0 && (
                  <p className="text-muted mt-3 text-sm leading-6">
                    {m.dashboard.totalTime}:{" "}
                    {formatDuration(
                      profile.publicStats.totalDurationMinutes,
                      locale,
                    )}
                    . {m.dashboard.durationCaveat}
                  </p>
                )}
              </section>
            )}

            {profile.contactLinks.length > 0 && (
              <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
                <h2 className="font-black">{m.profile.contact}</h2>
                <div className="mt-3 grid gap-2">
                  {profile.contactLinks.map((contact) => (
                    <a
                      key={`${contact.label}:${contact.url}`}
                      href={contact.url}
                      target="_blank"
                      rel="noreferrer"
                      className="bg-surface-strong text-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center justify-between gap-3 rounded-xl px-3 font-bold focus-visible:outline-3"
                    >
                      <span className="truncate">{contact.label}</span>
                      <ExternalLink
                        aria-hidden="true"
                        className="size-4 shrink-0"
                      />
                    </a>
                  ))}
                </div>
              </section>
            )}

            <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
              <div className="flex items-center gap-2">
                <Gamepad2 aria-hidden="true" className="text-brand size-5" />
                <h2 className="font-black">{m.profile.preferredStyle}</h2>
              </div>
              {profile.favoriteMechanics.length > 0 && (
                <div className="mt-4 grid gap-2">
                  {profile.favoriteMechanics.slice(0, 3).map((item, index) => (
                    <div
                      key={item}
                      className="border-brand/20 bg-brand-soft text-brand-ink flex min-h-11 items-center gap-3 rounded-2xl border px-3 py-2 text-sm font-black"
                    >
                      <span className="bg-brand text-canvas grid size-7 shrink-0 place-items-center rounded-full text-xs">
                        {index + 1}
                      </span>
                      <span className="min-w-0">{item}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                {[
                  ...profile.favoriteCategories,
                  ...profile.favoriteMechanics.slice(3),
                ]
                  .slice(0, 10)
                  .map((item) => (
                    <span
                      key={item}
                      className="bg-brand-soft text-brand-ink rounded-full px-3 py-1.5 text-xs font-bold"
                    >
                      {item}
                    </span>
                  ))}
              </div>
            </section>

            <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs">
              <div className="flex items-start gap-3">
                <ShieldCheck
                  aria-hidden="true"
                  className="text-brand mt-0.5 size-5 shrink-0"
                />
                <div>
                  <h2 className="font-black">{m.landing.privacyTitle}</h2>
                  <p className="text-muted mt-1 text-sm leading-6">
                    {m.legal.publicDataWarning}
                  </p>
                </div>
              </div>
            </section>

            <BggAttribution locale={locale} compact />
            {profile.visibility !== "private" && (
              <ProfileSafetyActions
                locale={locale}
                username={profile.username}
              />
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

function ProfilePill({
  icon: Icon,
  accent = false,
  children,
}: {
  icon?: typeof MapPin;
  accent?: boolean;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex min-h-10 items-center gap-2 rounded-full px-3.5 ${
        accent ? "bg-brand-soft text-brand-ink" : "bg-surface-strong"
      }`}
    >
      {Icon && <Icon aria-hidden="true" className="size-4" />}
      {children}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface-strong rounded-2xl p-3">
      <dt className="text-muted text-xs font-bold">{label}</dt>
      <dd className="mt-1 text-2xl font-black tabular-nums">{value}</dd>
    </div>
  );
}
