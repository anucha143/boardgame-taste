"use client";
import Link from "next/link";
import { EmptyShelfArt } from "@/components/empty-shelf-art";
import { useDemoStore } from "@/modules/demo/store";
import type { PublicProfileProjection } from "@/modules/profiles/privacy";
import { catalogText } from "@/modules/catalog/catalog-text";
import { localizedPath, type Locale } from "@/i18n";
export function ProfileEmptyShelf({
  locale,
  username,
}: {
  locale: Locale;
  username: string;
}) {
  const store = useDemoStore();
  const own =
    store.hydrated &&
    store.authenticated &&
    store.profile.username.toLowerCase() === username.toLowerCase();
  return (
    <div className="bg-surface-strong mt-4 rounded-2xl p-5 sm:grid sm:grid-cols-[11rem_minmax(0,1fr)] sm:items-center sm:gap-x-5">
      <div className="sm:row-span-3">
        <EmptyShelfArt />
      </div>
      <p className="font-bold">
        {own ? "Make this shelf yours" : "No games shared yet"}
      </p>
      <p className="text-muted mt-2 text-sm leading-6">
        {own
          ? "Pin up to six saved games to feature here. Favourite records games you like; pinning does not change your statuses or privacy settings."
          : "This player has not shared a game shelf. Their other public interests may still give you something to explore."}
      </p>
      {own && (
        <div className="mt-3 flex flex-wrap gap-3">
          <Link
            className="bg-brand min-h-11 content-center rounded-xl px-4 text-sm font-bold text-white"
            href={localizedPath(locale, "/library#pinned-games")}
          >
            Choose pinned games
          </Link>
          <Link
            className="text-brand min-h-11 content-center px-2 text-sm font-bold underline"
            href={localizedPath(locale, "/settings?section=privacy")}
          >
            Check visibility
          </Link>
        </div>
      )}
    </div>
  );
}
export function SharedTaste({ profile }: { profile: PublicProfileProjection }) {
  const store = useDemoStore();
  if (
    !store.hydrated ||
    !store.authenticated ||
    store.profile.username.toLowerCase() === profile.username.toLowerCase() ||
    store.profile.visibility === "private" ||
    !store.profile.showInterests ||
    profile.visibility === "private"
  )
    return null;
  const own = new Set(
    [
      ...store.profile.favoriteCategories,
      ...store.profile.favoriteMechanics,
    ].map(catalogText),
  );
  const shared = [
    ...new Set(
      [...profile.favoriteCategories, ...profile.favoriteMechanics].map(
        catalogText,
      ),
    ),
  ]
    .filter((value) => own.has(value))
    .slice(0, 6);
  if (!shared.length) return null;
  return (
    <section
      className="bg-brand-soft mt-5 rounded-2xl p-4"
      aria-label="Shared interests"
    >
      <h2 className="font-black">A little common ground</h2>
      <p className="text-muted mt-1 text-sm">
        Interests you both share on your profiles.
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {shared.map((value) => (
          <li
            key={value}
            className="bg-surface text-brand rounded-full px-3 py-2 text-sm font-bold"
          >
            {value}
          </li>
        ))}
      </ul>
    </section>
  );
}
