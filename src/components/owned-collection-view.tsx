import { ArrowLeft, LibraryBig } from "lucide-react";
import Link from "next/link";

import { Avatar } from "@/components/avatar";
import { BggAttribution } from "@/components/bgg-attribution";
import { GameCover } from "@/components/game-cover";
import { ShareCollection } from "@/components/share-collection";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { getDemoGame } from "@/modules/demo/data";
import type { PublicProfileProjection } from "@/modules/profiles/privacy";

export function OwnedCollectionView({
  locale,
  profile,
}: {
  locale: Locale;
  profile: PublicProfileProjection;
}) {
  const m = getMessages(locale);
  const title = m.profile.ownedCollectionTitle.replace(
    "{name}",
    profile.displayName,
  );
  const canonicalUrl = `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}${localizedPath(locale, `/u/${profile.username}/collection`)}`;
  const countLabel =
    profile.ownedGames.length === 1
      ? m.profile.ownedCollectionOne
      : m.profile.ownedCollectionCount.replace(
          "{count}",
          String(profile.ownedGames.length),
        );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <Link
        href={localizedPath(locale, `/u/${profile.username}`)}
        className="text-muted hover:text-brand focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl font-bold focus-visible:outline-3"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {m.profile.backToProfile}
      </Link>

      <header className="border-line bg-surface shadow-card mt-4 rounded-[2rem] border p-5 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar
              displayName={profile.displayName}
              url={profile.avatarUrl}
              className="size-20 shrink-0 text-2xl sm:size-24"
            />
            <div className="min-w-0">
              <p className="text-brand flex items-center gap-2 text-xs font-black tracking-[0.13em] uppercase">
                <LibraryBig aria-hidden="true" className="size-4" />
                {m.profile.ownedCollection}
              </p>
              <h1 className="mt-2 text-3xl font-black tracking-[-0.045em] text-balance sm:text-5xl">
                {title}
              </h1>
              <p className="text-muted mt-2 font-semibold">
                @{profile.username} · {countLabel}
              </p>
            </div>
          </div>
          {profile.visibility !== "private" &&
          profile.ownedCollectionVisible ? (
            <ShareCollection locale={locale} url={canonicalUrl} title={title} />
          ) : (
            <Link
              href={localizedPath(locale, "/settings?section=privacy")}
              className="border-line hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center rounded-xl border px-4 font-bold focus-visible:outline-3"
            >
              {m.library.collectionPrivacy}
            </Link>
          )}
        </div>
        <p className="text-muted mt-6 max-w-3xl leading-7">
          {m.profile.ownedCollectionDescription.replace(
            "{name}",
            profile.displayName,
          )}
        </p>
      </header>

      {profile.ownedGames.length > 0 ? (
        <section className="mt-8" aria-label={m.profile.ownedCollection}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {profile.ownedGames.map((summary) => {
              const fallback = getDemoGame(summary.bggId);
              return (
                <article
                  key={summary.bggId}
                  className="border-line bg-surface hover:shadow-card rounded-3xl border p-3 shadow-xs transition-[transform,box-shadow] hover:-translate-y-1 motion-reduce:transform-none"
                >
                  <Link
                    href={localizedPath(locale, `/games/${summary.bggId}`)}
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
                  <h2 className="mt-3 truncate px-1 text-lg font-black">
                    {summary.title}
                  </h2>
                  <p className="text-muted px-1 pb-1 text-xs font-semibold">
                    {summary.year ?? "BoardGameGeek"}
                  </p>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="border-line bg-surface mt-8 rounded-3xl border border-dashed px-5 py-14 text-center">
          <span className="bg-brand-soft text-brand mx-auto grid size-12 place-items-center rounded-2xl">
            <LibraryBig aria-hidden="true" className="size-6" />
          </span>
          <h2 className="mt-4 text-2xl font-black">
            {m.profile.collectionEmptyTitle}
          </h2>
          <p className="text-muted mx-auto mt-2 max-w-lg leading-7">
            {m.profile.collectionEmptyDescription}
          </p>
        </section>
      )}

      <div className="mt-10">
        <BggAttribution locale={locale} compact />
      </div>
    </div>
  );
}
