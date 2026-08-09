import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Brand } from "@/components/brand";
import { ProfileView } from "@/components/profile-view";
import { isLocale } from "@/i18n";
import { loadPublicProfile } from "@/modules/profiles/public-profile.server";
import { buildProfileShareDescription } from "@/modules/profiles/share-copy";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}): Promise<Metadata> {
  const { locale, username } = await params;
  if (!isLocale(locale)) return {};
  const projection = await loadPublicProfile(username);
  if (!projection) return {};
  const description = buildProfileShareDescription(projection);
  return {
    title: `${projection.displayName}’s board game taste`,
    description,
    robots: {
      index: projection.visibility === "public",
      follow: projection.visibility === "public",
    },
    openGraph: {
      title: `${projection.displayName}’s board game taste | BoardgameTaste`,
      description,
      type: "profile",
    },
  };
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}) {
  const { locale, username } = await params;
  if (!isLocale(locale)) notFound();
  const projection = await loadPublicProfile(username);
  if (!projection) notFound();
  return (
    <>
      <header className="border-line bg-canvas border-b">
        <div className="mx-auto flex min-h-17 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Brand locale={locale} />
        </div>
      </header>
      <main id="main-content">
        <ProfileView
          locale={locale}
          profile={projection}
          preview={projection.visibility === "private"}
        />
      </main>
    </>
  );
}
