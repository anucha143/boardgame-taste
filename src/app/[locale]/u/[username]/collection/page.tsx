import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Brand } from "@/components/brand";
import { OwnedCollectionView } from "@/components/owned-collection-view";
import { getMessages, isLocale } from "@/i18n";
import { buildPublicMetadata, NO_INDEX_ROBOTS } from "@/lib/seo";
import { loadPublicProfile } from "@/modules/profiles/public-profile.server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}): Promise<Metadata> {
  const { locale, username } = await params;
  if (!isLocale(locale)) return {};
  const profile = await loadPublicProfile(username);
  if (!profile) return {};
  const m = getMessages(locale);
  const title = m.profile.ownedCollectionTitle.replace(
    "{name}",
    profile.displayName,
  );
  const description = m.profile.ownedCollectionDescription.replace(
    "{name}",
    profile.displayName,
  );
  if (profile.visibility !== "public") {
    return { title, description, robots: NO_INDEX_ROBOTS };
  }
  return buildPublicMetadata({
    title,
    description,
    path: `/${locale}/u/${encodeURIComponent(username)}/collection`,
    type: "profile",
  });
}

export default async function OwnedCollectionPage({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}) {
  const { locale, username } = await params;
  if (!isLocale(locale)) notFound();
  const profile = await loadPublicProfile(username);
  if (!profile) notFound();
  return (
    <>
      <header className="border-line bg-canvas border-b">
        <div className="mx-auto flex min-h-17 max-w-6xl items-center px-4 sm:px-6 lg:px-8">
          <Brand locale={locale} />
        </div>
      </header>
      <main id="main-content">
        <OwnedCollectionView locale={locale} profile={profile} />
      </main>
    </>
  );
}
