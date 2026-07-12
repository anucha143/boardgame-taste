import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ProfileView } from "@/components/profile-view";
import { isLocale } from "@/i18n";
import {
  INITIAL_LIBRARY,
  INITIAL_PLAYS,
  INITIAL_PROFILE,
} from "@/modules/demo/data";
import { projectPublicProfile } from "@/modules/profiles/privacy";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; username: string }>;
}): Promise<Metadata> {
  const { locale, username } = await params;
  if (!isLocale(locale) || username !== INITIAL_PROFILE.username) return {};
  const projection = projectPublicProfile(INITIAL_PROFILE, INITIAL_LIBRARY, INITIAL_PLAYS);
  if (!projection) return {};
  return {
    title: `${projection.displayName} (@${projection.username})`,
    description: projection.bio,
    robots: {
      index: projection.visibility === "public",
      follow: projection.visibility === "public",
    },
    openGraph: {
      title: `${projection.displayName} · MeepleMate`,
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
  if (!isLocale(locale) || username !== INITIAL_PROFILE.username) notFound();
  const projection = projectPublicProfile(INITIAL_PROFILE, INITIAL_LIBRARY, INITIAL_PLAYS);
  if (!projection) notFound();
  return (
    <>
      <header className="border-b border-line bg-canvas">
        <div className="mx-auto flex min-h-17 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Brand locale={locale} />
          <LanguageSwitcher locale={locale} />
        </div>
      </header>
      <main id="main-content">
        <ProfileView locale={locale} profile={projection} />
      </main>
    </>
  );
}
