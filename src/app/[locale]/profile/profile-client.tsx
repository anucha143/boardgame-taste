"use client";

import { Eye, Settings } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ProfileView } from "@/components/profile-view";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { useDemoStore } from "@/modules/demo/store";
import { projectPublicProfile } from "@/modules/profiles/privacy";

export function ProfileClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { authenticated, dataMode, hydrated, profile, library, plays } =
    useDemoStore();
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>();
  const projection = projectPublicProfile(
    profile.visibility === "private"
      ? { ...profile, visibility: "unlisted" }
      : profile,
    library,
    plays,
  );
  const catalogGames = useCatalogGames(
    projection
      ? [
          ...projection.games.map((game) => game.bggId),
          ...projection.ownedGames.map((game) => game.bggId),
        ]
      : [],
  );

  useEffect(() => {
    if (!hydrated || !authenticated || dataMode !== "supabase") return;
    let active = true;
    void fetch("/api/me/avatar", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("avatar load failed");
        return (await response.json()) as { avatarUrl: string | null };
      })
      .then((payload) => {
        if (active) setAvatarUrl(payload.avatarUrl ?? undefined);
      })
      .catch(() => {
        if (active) setAvatarUrl(undefined);
      });
    return () => {
      active = false;
    };
  }, [authenticated, dataMode, hydrated]);

  if (!projection) return null;
  const visibleProjection = {
    ...projection,
    ...(avatarUrl ? { avatarUrl } : {}),
    games: projection.games.map((game) => {
      const catalogGame = catalogGames.get(game.bggId);
      return {
        ...game,
        thumbnailUrl:
          catalogGame?.imageUrl ??
          catalogGame?.thumbnailUrl ??
          game.thumbnailUrl,
      };
    }),
    ownedGames: projection.ownedGames.map((game) => {
      const catalogGame = catalogGames.get(game.bggId);
      return {
        ...game,
        thumbnailUrl:
          catalogGame?.imageUrl ??
          catalogGame?.thumbnailUrl ??
          game.thumbnailUrl,
      };
    }),
  };
  return (
    <>
      <div className="border-line bg-surface border-b">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <p className="text-muted inline-flex items-center gap-2 text-sm font-bold">
            <Eye aria-hidden="true" className="text-brand size-4" />
            {m.profile.publicPreview}
          </p>
          <Link
            href={localizedPath(locale, "/settings")}
            className="text-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
          >
            <Settings aria-hidden="true" className="size-4" />
            {m.profile.edit}
          </Link>
        </div>
      </div>
      <ProfileView locale={locale} profile={visibleProjection} preview />
    </>
  );
}
