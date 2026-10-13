import { publicPageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProfileView } from "@/components/profile-view";
import { SiteHeader } from "@/components/site-header";
import { isLocale } from "@/i18n";
import { loadPublicProfile } from "@/modules/profiles/public-profile.server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}): Promise<Metadata> {
  const { locale, username } = await params;
  if (!isLocale(locale)) return {};
  const projection = await loadPublicProfile(username);
  if (!projection) return {};
  const metadata = publicPageMetadata({
    locale,
    path: `/u/${encodeURIComponent(projection.username)}`,
    title: `${projection.displayName} (@${projection.username})`,
    description: projection.bio,
  });
  return {
    ...metadata,
    title: `${projection.displayName} (@${projection.username})`,
    description: projection.bio,
    robots: {
      index: projection.visibility === "public",
      follow: projection.visibility === "public",
    },
    openGraph: {
      ...metadata.openGraph,
      title: `${projection.displayName} · BoardgameTaste`,
      description: projection.bio,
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
      <SiteHeader locale={locale} />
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
